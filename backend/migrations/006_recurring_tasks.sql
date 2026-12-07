CREATE TABLE IF NOT EXISTS task_series (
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

ALTER TABLE tasks
    ADD COLUMN IF NOT EXISTS task_series_id BIGINT
        REFERENCES task_series(task_series_id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS occurrence_date DATE;

CREATE UNIQUE INDEX IF NOT EXISTS tasks_series_occurrence_unique
    ON tasks(task_series_id, occurrence_date)
    WHERE task_series_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS task_series_skipped_occurrences (
    task_series_id BIGINT NOT NULL
        REFERENCES task_series(task_series_id) ON DELETE CASCADE,
    occurrence_date DATE NOT NULL,
    PRIMARY KEY (task_series_id, occurrence_date)
);
