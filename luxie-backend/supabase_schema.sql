BEGIN;

CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL, 
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Running upgrade  -> 0001

CREATE TABLE users (
    id SERIAL NOT NULL, 
    email VARCHAR(255) NOT NULL, 
    full_name VARCHAR(255), 
    hashed_password VARCHAR(255) NOT NULL, 
    PRIMARY KEY (id)
);

CREATE INDEX ix_users_id ON users (id);

CREATE UNIQUE INDEX ix_users_email ON users (email);

CREATE TABLE saved_research (
    id SERIAL NOT NULL, 
    user_id INTEGER NOT NULL, 
    query VARCHAR(500) NOT NULL, 
    review_text TEXT NOT NULL, 
    papers_json TEXT NOT NULL, 
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE INDEX ix_saved_research_id ON saved_research (id);

CREATE INDEX ix_saved_research_user_id ON saved_research (user_id);

CREATE TABLE search_history (
    id SERIAL NOT NULL, 
    user_id INTEGER NOT NULL, 
    query VARCHAR(500) NOT NULL, 
    results_count INTEGER NOT NULL, 
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE INDEX ix_search_history_id ON search_history (id);

CREATE INDEX ix_search_history_user_id ON search_history (user_id);

CREATE INDEX ix_search_history_timestamp ON search_history (timestamp);

INSERT INTO alembic_version (version_num) VALUES ('0001') RETURNING alembic_version.version_num;

-- Running upgrade 0001 -> 0002

ALTER TABLE users ADD COLUMN token_version INTEGER DEFAULT '0' NOT NULL;

UPDATE alembic_version SET version_num='0002' WHERE alembic_version.version_num = '0001';

-- Running upgrade 0002 -> 0003

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

ALTER TABLE saved_research ENABLE ROW LEVEL SECURITY;

ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;

UPDATE alembic_version SET version_num='0003' WHERE alembic_version.version_num = '0002';

COMMIT;

