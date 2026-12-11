from __future__ import annotations
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, Mock
from koali_launcher import Launcher
from process_registry import ProcessInfo, atomic_write_json, read_json
from contextlib import contextmanager

class SessionSafety(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.launcher = Launcher.__new__(Launcher)
        self.launcher.repo_root = Path(self.tmp.name)
        self.launcher.session_file = self.launcher.repo_root / 'session.json'
        self.launcher.log = Mock()
        self.launcher.session_id = 'a' * 32
        self.launcher._stopping = False
        self.launcher._cancel_requested = False
        self.launcher.child = None
        self.launcher.log_file = self.launcher.repo_root / 'launcher.log'
        self.launcher._message_box = Mock()
        self.launcher.console = False
        self.launcher.config = {'reservedPorts':[21170,8501], 'koaliUrl':'http://127.0.0.1:21170/'}
        self.info = ProcessInfo(123, 'cmd.exe', '', '', creation_date='actual')

    def record(self, created, root=None):
        atomic_write_json(self.launcher.session_file, {'rootPid':123,'rootCreationDate':created,'repoRoot':str(root or self.launcher.repo_root)})

    @patch('koali_launcher.kill_tree')
    @patch('koali_launcher.get_process')
    def test_pid_reuse_is_not_ownership(self, get, kill):
        get.return_value = self.info
        self.record('previous')
        self.assertFalse(self.launcher._stop_previous_registered_session())
        kill.assert_not_called()

    @patch('koali_launcher.kill_tree')
    @patch('koali_launcher.get_process')
    def test_other_workspace_is_not_ownership(self, get, kill):
        get.return_value = self.info
        self.record('actual', self.launcher.repo_root / 'other')
        self.assertFalse(self.launcher._stop_previous_registered_session())
        kill.assert_not_called()

    @patch('koali_launcher.wait_until_gone',return_value=True)
    @patch('koali_launcher.kill_tree',return_value=True)
    @patch('koali_launcher.get_process')
    def test_explicit_stop_requires_identity(self,get,kill,wait):
        get.return_value = self.info
        self.record('actual')
        self.assertTrue(self.launcher._stop_previous_registered_session())
        kill.assert_called_once_with(123)

    def test_reuse_does_not_prepare(self):
        self.launcher._registered_root = Mock(return_value=self.info)
        self.launcher._wait_and_open_browser = Mock()
        self.launcher.prepare = Mock()
        self.assertEqual(self.launcher._reuse_session(),0)
        self.launcher.prepare.assert_not_called()
        self.launcher._wait_and_open_browser.assert_called_once()

    def record_new(self, token=None, pid=123, created='actual', status='running'):
        session = {'sessionId':token or self.launcher.session_id,'rootPid':pid,'rootCreationDate':created,
                   'repoRoot':str(self.launcher.repo_root),'status':status}
        atomic_write_json(self.launcher.session_file, session)
        return session

    @patch('koali_launcher.wait_until_gone',return_value=True)
    @patch('koali_launcher.kill_tree',return_value=True)
    @patch('koali_launcher.get_process')
    def test_stop_intent_is_bound_to_session_before_kill(self,get,kill,wait):
        get.return_value = self.info
        session = self.record_new()
        def verify_intent(pid):
            self.assertTrue(self.launcher._stop_requested(session))
            return True
        kill.side_effect = verify_intent
        self.assertTrue(self.launcher.stop_only() == 0)
        kill.assert_called_once_with(123)
        self.assertFalse(self.launcher._stop_requested(self.record_new(token='b'*32)))

    @patch('koali_launcher.kill_tree')
    @patch('koali_launcher.get_process')
    def test_changed_identity_before_stop_is_refused(self,get,kill):
        self.record_new()
        get.side_effect = [self.info, ProcessInfo(123,'cmd.exe','','',creation_date='new')]
        self.assertFalse(self.launcher._stop_previous_registered_session())
        kill.assert_not_called()

    @patch('koali_launcher.kill_tree')
    @patch('koali_launcher.get_process')
    def test_changed_session_record_before_stop_is_refused(self,get,kill):
        self.record_new()
        def change(pid):
            self.record_new(token='b'*32)
            return self.info
        get.side_effect = change
        self.assertFalse(self.launcher._stop_previous_registered_session())
        kill.assert_not_called()

    def test_secondary_signal_never_stops_other_session(self):
        self.launcher.stop_only = Mock()
        self.launcher._stop_previous_registered_session = Mock()
        self.launcher.stop_child()
        self.launcher.stop_only.assert_not_called()
        self.launcher._stop_previous_registered_session.assert_not_called()
        self.assertTrue(self.launcher._cancel_requested)

    @patch('koali_launcher.kill_tree')
    @patch('koali_launcher.get_process')
    def test_owned_signal_refuses_foreign_session(self,get,kill):
        self.record_new(token='b'*32)
        self.launcher.child = Mock(pid=123)
        self.launcher.child.poll.return_value = None
        self.launcher.stop_child()
        get.assert_not_called()
        kill.assert_not_called()

    def test_stop_intent_does_not_display_error_modal(self):
        self.launcher._report_exit(1,True)
        self.launcher._message_box.assert_not_called()
        self.launcher.log.assert_called_once_with('Koali session exited with code 1; stopRequested=True.')

    def test_unexpected_failure_still_displays_error(self):
        self.launcher._report_exit(1,False)
        self.launcher._message_box.assert_called_once()

    @patch('koali_launcher.kill_tree')
    @patch('koali_launcher.get_process')
    def test_stopped_session_is_not_owned(self,get,kill):
        self.record_new(status='stopped')
        self.assertFalse(self.launcher._stop_previous_registered_session())
        get.assert_not_called()
        kill.assert_not_called()

    def test_cancel_before_spawn(self):
        self.launcher.prepare = Mock(side_effect=self.launcher.stop_child)
        self.launcher._command = Mock()
        self.assertEqual(self.launcher._launch_locked(),130)
        self.launcher._command.assert_not_called()

    def test_invalid_stop_token_cannot_escape_state_root(self):
        self.assertIsNone(self.launcher._stop_request_path({'sessionId':'../../outside'}))

    def test_atomic_write_failure_preserves_old_record(self):
        self.record_new()
        old = read_json(self.launcher.session_file)
        with patch('process_registry.os.replace',side_effect=PermissionError('busy')):
            with self.assertRaises(PermissionError):
                atomic_write_json(self.launcher.session_file, {'bad':True})
        self.assertEqual(read_json(self.launcher.session_file),old)
        self.assertEqual(list(self.launcher.repo_root.glob('*.tmp')),[])

    def test_finalization_preserves_live_session(self):
        session = self.record_new()
        self.launcher.child = Mock(pid=123)
        self.launcher.child.poll.return_value = None
        self.assertFalse(self.launcher._finish_session(130))
        self.assertEqual(read_json(self.launcher.session_file),session)

    def test_finalization_preserves_different_session(self):
        session = self.record_new(token='b'*32)
        self.launcher.child = Mock(pid=123)
        self.launcher.child.poll.return_value = 1
        self.assertFalse(self.launcher._finish_session(1))
        self.assertEqual(read_json(self.launcher.session_file),session)

    def test_finalization_records_intent_and_raw_exit(self):
        session = self.record_new()
        atomic_write_json(self.launcher._stop_request_path(session),{'identity':self.launcher._stop_identity(session)})
        self.launcher.child = Mock(pid=123)
        self.launcher.child.poll.return_value = 1
        self.assertTrue(self.launcher._finish_session(1))
        final = read_json(self.launcher.session_file)
        self.assertEqual(final['status'],'stopped')
        self.assertEqual(final['exitCode'],1)
        self.assertTrue(final['stopRequested'])

    @patch('koali_launcher.kill_tree')
    @patch('koali_launcher.get_process')
    def test_confirmation_cannot_stop_replacement(self, get, kill):
        old = self.record_new()
        self.record_new(token='b'*32)
        self.assertFalse(self.launcher._stop_previous_registered_session(expected_identity=self.launcher._stop_identity(old)))
        get.assert_not_called()
        kill.assert_not_called()

    @patch('koali_launcher.listeners', return_value=[(21170,123)])
    def test_choice_reuse_cancel_restart(self, scan):
        self.launcher._ask_restart = Mock(side_effect=[False,None,True])
        session = self.record_new()
        for expected in ('reuse','cancel','restart'):
            self.assertEqual(self.launcher._choose_session(session),expected)

    @patch('koali_launcher.os.name','nt')
    @patch('koali_launcher.listeners', return_value=[(21170,999),(8501,888)])
    @patch('koali_launcher.kill_tree')
    def test_foreign_shell_port_blocks_without_kill(self, kill, scan):
        with self.assertRaisesRegex(RuntimeError, '21170'):
            self.launcher.prepare()
        kill.assert_not_called()

    @patch('koali_launcher.os.name','nt')
    @patch('koali_launcher.listeners', return_value=[(8501,999)])
    def test_external_owner_probe_requires_gui_consent(self, scan):
        self.launcher._confirm_external_ports = Mock(return_value=False)
        self.launcher._bootstrap_workspace = Mock()
        self.launcher.prepare()
        self.assertTrue(self.launcher._cancel_requested)
        self.launcher._bootstrap_workspace.assert_not_called()

    @patch('koali_launcher.listeners', side_effect=[[(21170,123)],[]])
    @patch('koali_launcher.time.sleep')
    def test_wait_ports(self, sleep, scan):
        self.launcher._wait_ports_released()
        self.assertEqual(scan.call_count,2)

    @patch('koali_launcher.listeners', return_value=[(8501,999)])
    @patch('koali_launcher.time.monotonic', side_effect=[0,16])
    @patch('koali_launcher.kill_tree')
    def test_residual_port_blocks_without_kill(self,kill,clock,scan):
        with self.assertRaisesRegex(RuntimeError,'8501'):
            self.launcher._wait_ports_released()
        kill.assert_not_called()

    @patch('koali_launcher.listeners', return_value=[])
    def test_replacement_session_blocks_restart(self,scan):
        old=self.record_new()
        self.record_new(token='b'*32)
        self.launcher._launch_locked=Mock()
        with self.assertRaisesRegex(RuntimeError,'session a changé'):
            self.launcher._restart_locked(self.launcher._stop_identity(old))
        self.launcher._launch_locked.assert_not_called()

    @patch('koali_launcher.listeners', return_value=[])
    def test_stopped_session_restarts_only_once(self,scan):
        old=self.record_new(status='stopped')
        self.launcher._launch_locked=Mock(return_value=0)
        self.assertEqual(self.launcher._restart_locked(self.launcher._stop_identity(old)),0)
        self.launcher._launch_locked.assert_called_once()

    @patch('koali_launcher.os.name','nt')
    def test_busy_lock_waits_for_owner_before_restart(self):
        @contextmanager
        def lock():
            yield next(available)
        available=iter([False,False,True])
        self.launcher._session_lock=lock
        self.launcher._registered_root=Mock(return_value=self.info)
        self.launcher._choose_session=Mock(return_value='restart')
        self.launcher._confirmed_restart=Mock(return_value={'sessionId':'a'*32})
        self.launcher._restart_locked=Mock(return_value=0)
        self.record_new()
        with patch('koali_launcher.time.sleep'):
            self.assertEqual(self.launcher.launch(),0)
        self.launcher._restart_locked.assert_called_once_with({'sessionId':'a'*32})

    @patch('process_registry.os.name','nt')
    @patch('process_registry._run_powershell',side_effect=RuntimeError('enumeration failed'))
    def test_port_enumeration_fails_closed(self,run):
        from process_registry import listeners
        with self.assertRaisesRegex(RuntimeError,'enumeration failed'):
            listeners([21170])

if __name__ == '__main__': unittest.main()
