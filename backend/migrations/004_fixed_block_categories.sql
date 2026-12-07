ALTER TABLE fixed_blocks
    ADD COLUMN IF NOT EXISTS category VARCHAR(40) NOT NULL DEFAULT 'Other';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fixed_blocks_category_check'
          AND conrelid = 'fixed_blocks'::regclass
    ) THEN
        ALTER TABLE fixed_blocks
            ADD CONSTRAINT fixed_blocks_category_check
            CHECK (category IN ('School', 'Work', 'Personal', 'Health', 'Other'));
    END IF;
END
$$;
