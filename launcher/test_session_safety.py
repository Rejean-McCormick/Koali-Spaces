from __future__ import annotations
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, Mock
from koali_launcher import Launcher
from process_registry import ProcessInfo, atomic_write_json

class SessionSafety(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.launcher = Launcher.__new__(Launcher)
        self.launcher.repo_root = Path(self.tmp.name)
        self.launcher.session_file = self.launcher.repo_root / 'session.json'
        self.launcher.log = Mock()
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

if __name__ == '__main__': unittest.main()
