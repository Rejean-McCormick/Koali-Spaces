from __future__ import annotations

import argparse
import contextlib
import json
import os
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
from datetime import datetime, timezone
from pathlib import Path

from process_registry import (
    atomic_write_json,
    get_process,
    kill_tree,
    listeners,
    read_json,
    wait_until_gone,
)

CREATE_NEW_PROCESS_GROUP = 0x00000200 if os.name == "nt" else 0
CREATE_NO_WINDOW = 0x08000000 if os.name == "nt" else 0


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class Launcher:
    def __init__(self, *, console: bool, open_browser: bool = True) -> None:
        self.console = console
        self.open_browser = open_browser
        self.launcher_dir = Path(__file__).resolve().parent
        self.repo_root = self.launcher_dir.parent
        self.state_root = self.repo_root / ".koali-dev" / "launcher"
        self.state_root.mkdir(parents=True, exist_ok=True)
        self.session_file = self.state_root / "session.json"
        self.log_dir = self.state_root / "logs"
        self.log_dir.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        self.log_file = self.log_dir / f"launcher-{stamp}.log"
        self._log_handle = self.log_file.open("a", encoding="utf-8", buffering=1)
        self.config = self._load_config()
        self.child: subprocess.Popen | None = None
        self._stopping = False

    def close(self) -> None:
        try:
            self._log_handle.close()
        except Exception:
            pass

    def log(self, message: str) -> None:
        line = f"[{datetime.now().strftime('%H:%M:%S')}] {message}"
        self._log_handle.write(line + "\n")
        if self.console:
            print(line, flush=True)

    def _load_config(self) -> dict:
        path = self.launcher_dir / "launcher-config.json"
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            raise RuntimeError(f"Cannot read launcher config: {path}: {exc}") from exc
        if not isinstance(payload, dict):
            raise RuntimeError(f"Invalid launcher config: {path}")
        return payload

    @property
    def ports(self) -> list[int]:
        return [int(port) for port in self.config.get("reservedPorts", [])]

    @property
    def safe_markers(self) -> list[str]:
        markers = list(self.config.get("safeProcessMarkers", []))
        markers.append(str(self.repo_root) + os.sep)
        return [str(marker) for marker in markers]

    def _message_box(self, title: str, message: str, *, error: bool = False) -> None:
        if self.console:
            return
        try:
            import tkinter
            from tkinter import messagebox

            root = tkinter.Tk()
            root.withdraw()
            if error:
                messagebox.showerror(title, message, parent=root)
            else:
                messagebox.showwarning(title, message, parent=root)
            root.destroy()
        except Exception:
            pass

    def _registered_root(self):
        session = read_json(self.session_file)
        if os.path.normcase(str(session.get("repoRoot", ""))) != os.path.normcase(str(self.repo_root)):
            return None
        pid = int(session.get("rootPid") or 0)
        info = get_process(pid) if pid > 0 else None
        recorded = str(session.get("rootCreationDate") or "")
        if not info or not recorded or recorded != info.creation_date:
            return None
        return info

    def _stop_previous_registered_session(self) -> bool:
        info = self._registered_root()
        if not info:
            self.log("No verified session root to stop; no listener will be terminated.")
            return False
        self.log(f"Stopping verified Koali session tree PID {info.pid}.")
        return kill_tree(info.pid) and wait_until_gone(info.pid, timeout=5.0)

    @contextlib.contextmanager
    def _session_lock(self):
        # A Windows byte-range lock is released by the OS on process exit.
        import msvcrt
        with (self.state_root / "launch.lock").open("a+b") as handle:
            if handle.seek(0, os.SEEK_END) == 0:
                handle.write(b"0")
                handle.flush()
            handle.seek(0)
            try:
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            except OSError:
                yield False
                return
            try:
                yield True
            finally:
                handle.seek(0)
                msvcrt.locking(handle.fileno(), msvcrt.LK_UNLCK, 1)

    def _reuse_session(self) -> int:
        self.log("A Koali launch is already in progress or running; not starting another.")
        if self._registered_root():
            self._wait_and_open_browser()
        else:
            self._message_box("Koali", "Koali is already starting. See the original launcher for progress.")
        return 0

    def _clean_koali_next_trace(self) -> None:
        trace = self.repo_root / ".next" / "trace"
        if not trace.exists():
            return
        try:
            trace.unlink()
            self.log("Removed stale .next\\trace lock artifact.")
        except OSError as exc:
            self.log(f"Could not remove .next\\trace: {exc}")
            raise RuntimeError(
                "Koali's .next\\trace is still locked. A stale Node/Next process is probably still alive."
            ) from exc

    def _bootstrap_workspace(self) -> None:
        if os.environ.get('KOALI_SKIP_BOOTSTRAP', '').lower() in {'1', 'true', 'yes', 'on'}:
            self.log('Workspace bootstrap skipped by KOALI_SKIP_BOOTSTRAP.')
            return
        script = self.repo_root / 'scripts' / 'bootstrap-koali.ps1'
        if not script.is_file():
            raise RuntimeError(f'Koali bootstrap script is missing: {script}')
        powershell = shutil.which('powershell.exe') or shutil.which('powershell')
        if not powershell:
            raise RuntimeError('Windows PowerShell is required for Koali bootstrap.')
        self.log('Bootstrapping Koali workspace dependencies and managed Python runtimes.')
        kwargs = {
            'cwd': str(self.repo_root),
            'env': os.environ.copy(),
            'creationflags': CREATE_NO_WINDOW,
        }
        if self.console:
            kwargs.update(stdout=None, stderr=None, stdin=None)
        else:
            kwargs.update(stdout=self._log_handle, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)
        completed = subprocess.run([powershell, '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', str(script)], check=False, **kwargs)
        if completed.returncode != 0:
            raise RuntimeError(f'Koali workspace bootstrap failed with code {completed.returncode}. See {self.log_file}')
        self.log('Workspace bootstrap completed.')


    def _command(self) -> list[str]:
        # The bootstrap provisions pnpm inside Koali's writable state directory.
        # Prefer it over Corepack so a normal Windows user never needs to write
        # shims under C:\Program Files\nodejs.
        local_pnpm = (
            self.repo_root
            / ".koali-dev"
            / "bootstrap"
            / "tools"
            / "pnpm"
            / "node_modules"
            / ".bin"
            / ("pnpm.cmd" if os.name == "nt" else "pnpm")
        )
        if local_pnpm.is_file():
            if os.name == "nt":
                return ["cmd.exe", "/d", "/s", "/c", f'"{local_pnpm}" dev']
            return [str(local_pnpm), "dev"]
        if shutil.which("pnpm.cmd") or shutil.which("pnpm.exe") or shutil.which("pnpm"):
            return ["cmd.exe", "/d", "/s", "/c", "pnpm dev"] if os.name == "nt" else ["pnpm", "dev"]
        if shutil.which("corepack.cmd") or shutil.which("corepack.exe") or shutil.which("corepack"):
            return ["cmd.exe", "/d", "/s", "/c", "corepack pnpm dev"] if os.name == "nt" else ["corepack", "pnpm", "dev"]
        raise RuntimeError("Koali-local pnpm is missing and neither pnpm nor Corepack is available on PATH.")

    def _write_session(self, pid: int, command: list[str], status: str = "running") -> None:
        process_info = get_process(pid)
        atomic_write_json(
            self.session_file,
            {
                "schemaVersion": 1,
                "launcherPid": os.getpid(),
                "rootPid": pid,
                "rootCreationDate": process_info.creation_date if process_info else "",
                "repoRoot": str(self.repo_root),
                "command": command,
                "status": status,
                "startedAt": utc_now(),
                "logFile": str(self.log_file),
            },
        )

    def _wait_and_open_browser(self) -> None:
        if not self.open_browser:
            return
        url = str(self.config.get("koaliUrl") or "http://127.0.0.1:4173/")
        timeout = float(self.config.get("startupTimeoutSeconds") or 90)
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            if self.child and self.child.poll() is not None:
                return
            if self.child is None and not self._registered_root():
                return
            try:
                with urllib.request.urlopen(url.rstrip('/') + '/api/shell-state', timeout=2) as response:
                    if response.status == 200 and json.load(response).get("state") == "ready":
                        self.log(f"Koali presentation ready: {url}")
                        webbrowser.open(url, new=2)
                        return
            except (urllib.error.URLError, TimeoutError, OSError, ValueError, AttributeError):
                pass
            time.sleep(0.75)
        self.log(f"Koali presentation did not become reachable within {timeout:.0f}s; leaving runtime running.")

    def prepare(self) -> None:
        if os.name != "nt":
            raise RuntimeError("KS4.2 Launcher currently targets Windows development workspaces.")
        self.log(f"Koali root: {self.repo_root}")
        # Never kill a listener because its command line resembles an owner repo.
        # Product probes remain the existing runtime reuse mechanism.
        from urllib.parse import urlsplit
        port = urlsplit(str(self.config["koaliUrl"])).port
        if listeners([port]):
            raise RuntimeError(f"Koali shell port {port} is already occupied; no process was terminated.")
        self._clean_koali_next_trace()
        self._bootstrap_workspace()

    def launch(self) -> int:
        if os.name != "nt":
            raise RuntimeError("Koali Launcher targets Windows.")
        with self._session_lock() as acquired:
            if not acquired or self._registered_root():
                return self._reuse_session()
            return self._launch_locked()

    def _launch_locked(self) -> int:
        self.prepare()
        command = self._command()
        self.log("Launching: " + " ".join(command))

        kwargs: dict = {
            "cwd": str(self.repo_root),
            "env": os.environ.copy(),
            "creationflags": CREATE_NEW_PROCESS_GROUP,
        }
        if self.console:
            kwargs.update(stdout=None, stderr=None, stdin=None)
        else:
            kwargs.update(stdout=self._log_handle, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)

        self.child = subprocess.Popen(command, **kwargs)
        self._write_session(self.child.pid, command)

        browser_thread = threading.Thread(target=self._wait_and_open_browser, name="koali-browser", daemon=True)
        browser_thread.start()

        try:
            code = self.child.wait()
        except KeyboardInterrupt:
            self.log("Ctrl+C received; stopping Koali session.")
            self.stop_child()
            code = 130
        finally:
            session = read_json(self.session_file)
            session["status"] = "stopped"
            session["stoppedAt"] = utc_now()
            session["exitCode"] = code if "code" in locals() else None
            atomic_write_json(self.session_file, session)
        self.log(f"Koali session exited with code {code}.")
        if code != 0:
            self._message_box(
                "Koali stopped",
                f"Koali exited with code {code}.\n\nLauncher log:\n{self.log_file}",
                error=True,
            )
        return int(code)

    def stop_child(self) -> None:
        if self._stopping:
            return
        self._stopping = True
        try:
            if self.child and self.child.poll() is None:
                info = get_process(self.child.pid)
                if info and self._registered_root() == info:
                    kill_tree(self.child.pid)
            else:
                self.stop_only()
        finally:
            self._stopping = False

    def stop_only(self) -> int:
        return 0 if self._stop_previous_registered_session() else 2


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Koali safe Windows development launcher")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--console", action="store_true", help="inherit console output")
    group.add_argument("--gui", action="store_true", help="run silently and log to .koali-dev/launcher/logs")
    parser.add_argument("--stop", action="store_true", help="stop a previous Koali-owned development session and exit")
    parser.add_argument("--no-browser", action="store_true", help="do not open Koali in the default browser")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    console = bool(args.console or not args.gui)
    launcher = Launcher(console=console, open_browser=not args.no_browser)

    def _handle_signal(signum, _frame):
        launcher.log(f"Signal {signum} received; stopping Koali session.")
        launcher.stop_child()

    try:
        signal.signal(signal.SIGTERM, _handle_signal)
        if hasattr(signal, "SIGBREAK"):
            signal.signal(signal.SIGBREAK, _handle_signal)
        if args.stop:
            return launcher.stop_only()
        return launcher.launch()
    except Exception as exc:
        launcher.log(f"ERROR: {exc}")
        launcher._message_box("Koali Launcher", f"Koali could not start.\n\n{exc}\n\nLog:\n{launcher.log_file}", error=True)
        return 1
    finally:
        launcher.close()


if __name__ == "__main__":
    raise SystemExit(main())
