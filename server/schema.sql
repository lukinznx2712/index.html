CREATE TABLE IF NOT EXISTS chicnelos_state (
  id text PRIMARY KEY CHECK (id = 'main'),
  document jsonb NOT NULL,
  version integer NOT NULL CHECK (version > 0)
);
CREATE TABLE IF NOT EXISTS chicnelos_sessions (
  token_hash text PRIMARY KEY,
  username text NOT NULL,
  expiry bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS chicnelos_session_user ON chicnelos_sessions (username);
CREATE TABLE IF NOT EXISTS chicnelos_limits (
  key text PRIMARY KEY,
  attempts integer NOT NULL,
  expires bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS chicnelos_images (
  id uuid PRIMARY KEY,
  mime text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  bytes bytea NOT NULL CHECK (octet_length(bytes) <= 1048576),
  created_at timestamptz NOT NULL DEFAULT now()
);
