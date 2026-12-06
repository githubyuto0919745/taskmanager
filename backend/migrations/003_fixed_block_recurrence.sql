ALTER TABLE fixed_blocks
    ADD COLUMN IF NOT EXISTS repeat_frequency VARCHAR(10) NOT NULL DEFAULT 'none';

ALTER TABLE fixed_blocks
    ADD COLUMN IF NOT EXISTS repeat_until DATE;

ALTER TABLE fixed_blocks
    ADD COLUMN IF NOT EXISTS repeat_days SMALLINT[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fixed_blocks_repeat_frequency_check'
          AND conrelid = 'fixed_blocks'::regclass
    ) THEN
        ALTER TABLE fixed_blocks
            ADD CONSTRAINT fixed_blocks_repeat_frequency_check
            CHECK (repeat_frequency IN ('none', 'daily', 'weekly'));
    END IF;
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fixed_blocks_repeat_days_values_check'
          AND conrelid = 'fixed_blocks'::regclass
    ) THEN
        ALTER TABLE fixed_blocks
            ADD CONSTRAINT fixed_blocks_repeat_days_values_check
            CHECK (repeat_days <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::SMALLINT[]);
    END IF;
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fixed_blocks_repeat_days_frequency_check'
          AND conrelid = 'fixed_blocks'::regclass
    ) THEN
        ALTER TABLE fixed_blocks
            ADD CONSTRAINT fixed_blocks_repeat_days_frequency_check
            CHECK (
                (repeat_frequency = 'weekly' AND cardinality(repeat_days) > 0)
                OR (repeat_frequency != 'weekly' AND cardinality(repeat_days) = 0)
            );
    END IF;
END
$$;
