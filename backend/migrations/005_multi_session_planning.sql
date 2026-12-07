ALTER TABLE planned_blocks
    DROP CONSTRAINT IF EXISTS planned_blocks_task_id_key;

CREATE INDEX IF NOT EXISTS planned_blocks_task_id_idx
    ON planned_blocks(task_id);
