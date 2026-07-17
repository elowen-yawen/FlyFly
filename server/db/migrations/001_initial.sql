CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE CHECK (length(username) BETWEEN 1 AND 64),
  password_hash TEXT NOT NULL,
  hy2_user_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE traffic_logs (
  id BIGSERIAL PRIMARY KEY,
  node_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  traffic_usage BIGINT NOT NULL CHECK (traffic_usage >= 0),
  recorded_at TIMESTAMPTZ NOT NULL,
  source_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sync_state (
  node_id TEXT NOT NULL,
  state_key TEXT NOT NULL,
  state_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (node_id, state_key)
);

CREATE INDEX idx_traffic_user_recorded_at ON traffic_logs (user_name, recorded_at DESC);
CREATE INDEX idx_traffic_node_recorded_at ON traffic_logs (node_id, recorded_at DESC);
