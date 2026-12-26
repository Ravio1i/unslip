-- Erfundene Person für npm run lokal, Zugangscode TESTTESTTEST. Aufbau wie in src/worker.js
CREATE TABLE IF NOT EXISTS personen(id TEXT PRIMARY KEY, name TEXT NOT NULL, start TEXT NOT NULL, betreiber INTEGER NOT NULL DEFAULT 0, symptide INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO personen(id, name, start) VALUES('test', 'Test', 'emRet4WG1czX_FYFX4-hOWbNzUPrJIPHviCMH8W5P7c');
