-- 既有账号无需补填邮箱。删除账号时一并移除绑定。
CREATE TABLE IF NOT EXISTS user_emails (
  username TEXT PRIMARY KEY REFERENCES users(username) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  verified_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS registration_codes (
  recipient TEXT PRIMARY KEY,
  digest TEXT NOT NULL,
  sent_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_registration_sent ON registration_codes(sent_at);

CREATE TABLE IF NOT EXISTS registration_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_registration_expires ON registration_limits(expires_at);
