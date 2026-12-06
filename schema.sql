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
        CHECK (status IN ('todo', 'in_progress', 'completed'))
);

CREATE TABLE fixed_blocks (
    fixed_block_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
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
    task_id BIGINT NOT NULL UNIQUE REFERENCES tasks(task_id) ON DELETE CASCADE,
    start_datetime TIMESTAMP NOT NULL,
    end_datetime TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'suggested'
        CHECK (status IN ('suggested', 'accepted')),
    CHECK (end_datetime > start_datetime)
);