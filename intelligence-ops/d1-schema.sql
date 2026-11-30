-- Proposed private D1 schema; not yet provisioned or connected.
CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, scheduled_at TEXT, started_at TEXT, finished_at TEXT, delivery_receipt TEXT);
CREATE TABLE IF NOT EXISTS scans(run_id TEXT, group_id TEXT, started_at TEXT, ended_at TEXT, result_count INTEGER, error TEXT, PRIMARY KEY(run_id,group_id));
CREATE TABLE IF NOT EXISTS candidates(id TEXT PRIMARY KEY, title TEXT, url TEXT, reported_at TEXT, discovered_at TEXT, stage TEXT NOT NULL, lease TEXT, lease_expires INTEGER, attempts INTEGER DEFAULT 0, next_at INTEGER DEFAULT 0, error TEXT);
CREATE TABLE IF NOT EXISTS evidence(id TEXT PRIMARY KEY, candidate_id TEXT NOT NULL, payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS transitions(id INTEGER PRIMARY KEY AUTOINCREMENT, candidate_id TEXT, previous TEXT, current TEXT, at TEXT, evidence TEXT);
CREATE TABLE IF NOT EXISTS publications(slug TEXT, report_date TEXT, commit_sha TEXT, action_id TEXT, zh_verified INTEGER, en_verified INTEGER, public_verified INTEGER, PRIMARY KEY(slug,report_date));
CREATE INDEX IF NOT EXISTS candidate_queue ON candidates(stage,next_at);
