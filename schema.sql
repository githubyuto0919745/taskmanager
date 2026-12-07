CREATE TABLE users (
    user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name  VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);

CREATE TABLE auth_sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE task_series (
    task_series_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(40) NOT NULL DEFAULT 'Other'
        CHECK (category IN ('School', 'Work', 'Personal', 'Health', 'Other')),
    priority SMALLINT NOT NULL CHECK (priority BETWEEN 1 AND 3),
    estimated_duration_minutes INTEGER NOT NULL
        CHECK (estimated_duration_minutes > 0),
    repeat_frequency VARCHAR(10) NOT NULL
        CHECK (repeat_frequency IN ('daily', 'weekly')),
    repeat_days SMALLINT[] NOT NULL DEFAULT '{}'
        CHECK (repeat_days <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::SMALLINT[]),
    starts_at TIMESTAMP NOT NULL,
    repeat_until DATE,
    generated_through DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CHECK (repeat_until IS NULL OR repeat_until >= starts_at::date),
    CHECK (
        (repeat_frequency = 'weekly' AND cardinality(repeat_days) > 0)
        OR (repeat_frequency = 'daily' AND cardinality(repeat_days) = 0)
    )
);

CREATE TABLE tasks (
    task_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(40) NOT NULL DEFAULT 'Other'
        CHECK (category IN ('School', 'Work', 'Personal', 'Health', 'Other')),
    priority SMALLINT NOT NULL CHECK (priority BETWEEN 1 AND 3),
    deadline TIMESTAMP NOT NULL,
    estimated_duration_minutes INTEGER NOT NULL
        CHECK (estimated_duration_minutes > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'todo'
        CHECK (status IN ('todo', 'in_progress', 'completed')),
    task_series_id BIGINT REFERENCES task_series(task_series_id) ON DELETE CASCADE,
    occurrence_date DATE
);

CREATE UNIQUE INDEX tasks_series_occurrence_unique
    ON tasks(task_series_id, occurrence_date)
    WHERE task_series_id IS NOT NULL;

CREATE TABLE task_series_skipped_occurrences (
    task_series_id BIGINT NOT NULL
        REFERENCES task_series(task_series_id) ON DELETE CASCADE,
    occurrence_date DATE NOT NULL,
    PRIMARY KEY (task_series_id, occurrence_date)
);

CREATE TABLE fixed_blocks (
    fixed_block_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(40) NOT NULL DEFAULT 'Other'
        CHECK (category IN ('School', 'Work', 'Personal', 'Health', 'Other')),
    start_datetime TIMESTAMP NOT NULL,
    end_datetime TIMESTAMP NOT NULL,
    repeat_frequency VARCHAR(10) NOT NULL DEFAULT 'none',
    repeat_days SMALLINT[] NOT NULL DEFAULT '{}',
    repeat_until DATE,
    CHECK (end_datetime > start_datetime),
    CONSTRAINT fixed_blocks_repeat_frequency_check
        CHECK (repeat_frequency IN ('none', 'daily', 'weekly')),
    CONSTRAINT fixed_blocks_repeat_days_values_check
        CHECK (repeat_days <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::SMALLINT[]),
    CONSTRAINT fixed_blocks_repeat_days_frequency_check
        CHECK (
            (repeat_frequency = 'weekly' AND cardinality(repeat_days) > 0)
            OR (repeat_frequency != 'weekly' AND cardinality(repeat_days) = 0)
        )
);

CREATE TABLE planned_blocks (
    planned_block_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    task_id BIGINT NOT NULL REFERENCES tasks(task_id) ON DELETE CASCADE,
    start_datetime TIMESTAMP NOT NULL,
    end_datetime TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'suggested'
        CHECK (status IN ('suggested', 'accepted')),
    CHECK (end_datetime > start_datetime)
);

CREATE INDEX planned_blocks_task_id_idx
    ON planned_blocks(task_id);