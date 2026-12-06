import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { taskCardStyles as styles } from '@/components/tasks/task-card.styles';
import { TaskForm } from '@/components/tasks/task-form';
import { taskCategoryColors } from '@/constants/task-categories';
import { type Task } from '@/lib/tasks';

const priorityLabels: Record<Task['priority'], string> = {
  1: 'High priority',
  2: 'Medium priority',
  3: 'Low priority',
};

type TaskCardProps = {
  accessToken: string;
  task: Task;
  isActionPending: boolean;
  isUpdating: boolean;
  onMarkComplete: (taskId: number) => Promise<void>;
  onTaskUpdated: (task: Task) => void;
  onDelete: (taskId: number) => void;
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
  accessToken,
  task,
  isActionPending,
  isUpdating,
  onMarkComplete,
  onTaskUpdated,
  onDelete,
}: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const isCompleted = task.status === 'completed';

  return (
    <View style={styles.card}>
      {isEditing ? (
        <TaskForm
          accessToken={accessToken}
          mode="edit"
          onCancel={() => setIsEditing(false)}
          onTaskUpdated={(updatedTask) => {
            onTaskUpdated(updatedTask);
            setIsEditing(false);
          }}
          task={task}
        />
      ) : (
        <>
          <View style={styles.topRow}>
            <Text style={styles.title}>{task.title}</Text>
            <View style={[styles.statusBadge, isCompleted && styles.completedBadge]}>
              <Text style={[styles.statusText, isCompleted && styles.completedStatusText]}>
                {task.status.replace('_', ' ')}
              </Text>
            </View>
          </View>

          {task.description ? (
            <Text style={styles.description}>{task.description}</Text>
          ) : null}

          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: taskCategoryColors[task.category].background },
            ]}>
            <Text
              style={[
                styles.categoryText,
                { color: taskCategoryColors[task.category].text },
              ]}>
              {task.category}
            </Text>
          </View>

          <View style={styles.details}>
            <Text style={styles.detailText}>Due {formatDeadline(task.deadline)}</Text>
            <Text style={styles.detailText}>
              {task.estimated_duration_minutes} min
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.priorityText}>{priorityLabels[task.priority]}</Text>
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={isActionPending}
                onPress={() => setIsEditing(true)}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  (pressed || isActionPending) && styles.pressed,
                ]}>
                <Text style={styles.secondaryButtonText}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isActionPending}
                onPress={() => setIsConfirmingDelete(true)}
                style={({ pressed }) => [
                  styles.deleteButton,
                  (pressed || isActionPending) && styles.pressed,
                ]}>
                <Text style={styles.deleteButtonText}>Delete</Text>
              </Pressable>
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

          {isConfirmingDelete ? (
            <View style={styles.deleteConfirmation}>
              <Text style={styles.deleteConfirmationText}>Delete this task?</Text>
              <Pressable
                accessibilityRole="button"
                disabled={isActionPending}
                onPress={() => onDelete(task.task_id)}
                style={({ pressed }) => [
                  styles.deleteConfirmButton,
                  (pressed || isActionPending) && styles.pressed,
                ]}>
                <Text style={styles.deleteConfirmButtonText}>Confirm delete</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isActionPending}
                onPress={() => setIsConfirmingDelete(false)}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  (pressed || isActionPending) && styles.pressed,
                ]}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
