const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', '..', 'openpoll.db');
const db = new Database(dbPath);

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS uniqueness_verifications (
    id TEXT PRIMARY KEY,
    user_address TEXT NOT NULL,
    device_fingerprint_hash TEXT,
    phone_hash TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS poll_passes (
    pass_id TEXT PRIMARY KEY,
    user_address TEXT NOT NULL,
    poll_id TEXT NOT NULL,
    presence_passed BOOLEAN NOT NULL,
    uniqueness_passed BOOLEAN NOT NULL,
    issued_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'ISSUED',
    used_at INTEGER,
    UNIQUE(user_address, poll_id)
  );

  CREATE TABLE IF NOT EXISTS presence_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_id TEXT NOT NULL,
    token_id TEXT NOT NULL,
    issued_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_poll_passes_status ON poll_passes(status);
  CREATE INDEX IF NOT EXISTS idx_poll_passes_poll_id ON poll_passes(poll_id);
  CREATE INDEX IF NOT EXISTS idx_uniqueness_device ON uniqueness_verifications(device_fingerprint_hash);
  CREATE INDEX IF NOT EXISTS idx_uniqueness_phone ON uniqueness_verifications(phone_hash);
`);

module.exports = db;

