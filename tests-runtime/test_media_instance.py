"""Integration with the installed owner package. All databases are temporary."""
from contextlib import closing
from pathlib import Path
import runpy
import sqlite3
import tempfile
import unittest

from koa_mediatheque.schema import SCHEMA_VERSION, REQUIRED_TABLES, LIBRARY_ROW_COLUMNS

ROOT = Path(__file__).resolve().parents[1]
check = runpy.run_path(str(ROOT / "scripts/check-media-instance.py"))["check"]


class InstanceTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = Path(tmp.name) / "synthetic.sqlite"

    def test_missing_database_stays_missing(self):
        with self.assertRaises(FileNotFoundError):
            check(self.db)
        self.assertFalse(self.db.exists())

    def test_incomplete_and_unrecognized_existing_databases_are_preserved(self):
        with closing(sqlite3.connect(self.db)) as conn, conn:
            conn.execute("CREATE TABLE schema_meta(key TEXT PRIMARY KEY, value TEXT)")
            conn.execute("INSERT INTO schema_meta VALUES('schema_version', ?)", (str(SCHEMA_VERSION),))
        before = self.db.read_bytes()
        with self.assertRaisesRegex(ValueError, "library_rows"):
            check(self.db)
        self.assertEqual(self.db.read_bytes(), before)
        with closing(sqlite3.connect(self.db)) as conn, conn:
            for table in set(REQUIRED_TABLES) - {"schema_meta", "library_rows"}:
                conn.execute(f'CREATE TABLE "{table}"(id INTEGER)')
            columns = ", ".join(f'"{name}" TEXT' for name in LIBRARY_ROW_COLUMNS)
            conn.execute(f"CREATE TABLE library_rows({columns})")
        check(self.db)
        with closing(sqlite3.connect(self.db)) as conn, conn:
            conn.execute("UPDATE schema_meta SET value = 'incompatible'")
        before = self.db.read_bytes()
        with self.assertRaisesRegex(ValueError, "schema version"):
            check(self.db)
        self.assertEqual(self.db.read_bytes(), before)
