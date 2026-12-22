-- the guestbook: one row per page. "hidden = 1" takes a page out of the book without deleting it.
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  place TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  created INTEGER NOT NULL,
  edited INTEGER,
  token_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL DEFAULT '',
  hidden INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS entries_created ON entries (created);
CREATE INDEX IF NOT EXISTS entries_ip ON entries (ip_hash, created);
