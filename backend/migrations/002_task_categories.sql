ALTER TABLE tasks
    ADD COLUMN IF NOT EXISTS category VARCHAR(40) NOT NULL DEFAULT 'Other';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'tasks_category_check'
          AND conrelid = 'tasks'::regclass
    ) THEN
        ALTER TABLE tasks
            ADD CONSTRAINT tasks_category_check
            CHECK (category IN ('School', 'Work', 'Personal', 'Health', 'Other'));
    END IF;
END
$$;
