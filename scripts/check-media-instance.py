"""Check an existing sibling instance with the installed owner schema, without repairs."""
from contextlib import closing
from pathlib import Path
import sqlite3
import sys

from koa_mediatheque.schema import LIBRARY_ROW_COLUMNS, REQUIRED_TABLES, SCHEMA_VERSION


def check(db: Path) -> None:
    with closing(sqlite3.connect(db.resolve(strict=True).as_uri() + "?mode=ro", uri=True)) as conn:
        conn.execute("BEGIN")
        actual = {row[0] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        missing = set(REQUIRED_TABLES) - actual
        if missing:
            raise ValueError("Missing required tables: " + ", ".join(sorted(missing)))
        versions = conn.execute("SELECT value FROM schema_meta WHERE key='schema_version'").fetchall()
        if versions != [(str(SCHEMA_VERSION),)]:
            raise ValueError(f"Expected schema version {SCHEMA_VERSION}")
        columns = {row[1] for row in conn.execute("PRAGMA table_info(library_rows)")}
        missing = set(LIBRARY_ROW_COLUMNS) - columns
        if missing:
            raise ValueError("Missing library_rows columns: " + ", ".join(sorted(missing)))
        conn.execute("SELECT id FROM library_rows LIMIT 1").fetchone()


if __name__ == "__main__":
    try:
        check(Path(sys.argv[1]))
    except (OSError, sqlite3.Error, ValueError) as exc:
        raise SystemExit(f"Mediatheque instance validation failed: {exc}") from exc
