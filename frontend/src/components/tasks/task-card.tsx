import { Pressable, Text, View } from 'react-native';

import { taskCardStyles as styles } from '@/components/tasks/task-card.styles';
import { type Task } from '@/lib/tasks';

const priorityLabels: Record<Task['priority'], string> = {
  1: 'High priority',
  2: 'Medium priority',
  3: 'Low priority',
};

type TaskCardProps = {
  task: Task;
  isActionPending: boolean;
  isUpdating: boolean;
  onMarkComplete: (taskId: number) => Promise<void>;
};

function formatDeadline(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function TaskCard({
  task,
  isActionPending,
  isUpdating,
  onMarkComplete,
}: TaskCardProps) {
  const isCompleted = task.status === 'completed';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.title}>{task.title}</Text>
        <View style={[styles.statusBadge, isCompleted && styles.completedBadge]}>
          <Text style={[styles.statusText, isCompleted && styles.completedStatusText]}>
            {task.status.replace('_', ' ')}
          </Text>
        </View>
      </View>

      {task.description ? <Text style={styles.description}>{task.description}</Text> : null}

      <View style={styles.details}>
        <Text style={styles.detailText}>Due {formatDeadline(task.deadline)}</Text>
        <Text style={styles.detailText}>{task.estimated_duration_minutes} min</Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.priorityText}>{priorityLabels[task.priority]}</Text>
        {!isCompleted ? (
          <Pressable
            accessibilityRole="button"
            disabled={isActionPending}
            onPress={() => void onMarkComplete(task.task_id)}
            style={({ pressed }) => [
              styles.completeButton,
              (pressed || isActionPending) && styles.pressed,
            ]}>
            <Text style={styles.completeButtonText}>
              {isUpdating ? 'Saving…' : 'Mark complete'}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
