import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { taskCardStyles as styles } from '@/components/tasks/task-card.styles';
import { TaskForm } from '@/components/tasks/task-form';
import { taskCategoryColors } from '@/constants/task-categories';
import { type Task, type TaskStatus } from '@/lib/tasks';

const priorityLabels: Record<Task['priority'], string> = {
  1: 'High priority',
  2: 'Medium priority',
  3: 'Low priority',
};

const weekdayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

type TaskCardProps = {
  accessToken: string;
  task: Task;
  isActionPending: boolean;
  isUpdating: boolean;
  isSelectionMode: boolean;
  isSelected: boolean;
  onToggleSelection: (taskId: number) => void;
  onStatusChange: (taskId: number, status: TaskStatus) => Promise<void>;
  onTaskUpdated: (task: Task) => void;
  onDelete: (taskId: number) => void;
  onStopRepeating: (taskSeriesId: number) => void;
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
  isSelectionMode,
  isSelected,
  onToggleSelection,
  onStatusChange,
  onTaskUpdated,
  onDelete,
  onStopRepeating,
}: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isConfirmingStopRepeating, setIsConfirmingStopRepeating] =
    useState(false);
  const isCompleted = task.status === 'completed';
  const repeatLabel =
    task.repeat_frequency === 'daily'
      ? 'Repeats daily'
      : task.repeat_frequency === 'weekly'
        ? `Repeats ${task.repeat_days.map((day) => weekdayNames[day - 1]).join(', ')}`
        : '';
  const handleStopRepeating = () => {
    if (task.task_series_id !== null) {
      onStopRepeating(task.task_series_id);
    }
  };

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
            {isSelectionMode ? (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={`${isSelected ? 'Deselect' : 'Select'} ${task.title}`}
                accessibilityState={{ checked: isSelected }}
                disabled={isActionPending}
                onPress={() => onToggleSelection(task.task_id)}
                style={({ pressed }) => [
                  styles.selectionCheckbox,
                  isSelected && styles.selectionCheckboxSelected,
                  (pressed || isActionPending) && styles.pressed,
                ]}>
                {isSelected ? (
                  <Text style={styles.selectionCheckmark}>✓</Text>
                ) : null}
              </Pressable>
            ) : null}
            <Text style={styles.title}>{task.title}</Text>
            <View style={[styles.statusBadge, isCompleted && styles.completedBadge]}>
              <Text style={[styles.statusText, isCompleted && styles.completedStatusText]}>
                {task.status.replace('_', ' ')}
              </Text>
            </View>
          </View>

          {task.description ? (
            <Text numberOfLines={1} style={styles.description}>
              {task.description}
            </Text>
          ) : null}

          <View style={styles.badges}>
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
            {task.task_series_id !== null ? (
              <View style={styles.repeatBadge}>
                <Text style={styles.repeatBadgeText}>
                  {task.repeat_active ? repeatLabel : 'Repeat stopped'}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.details}>
            <Text style={styles.detailText}>Due {formatDeadline(task.deadline)}</Text>
            <Text style={styles.detailText}>
              {task.estimated_duration_minutes} min
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.priorityText}>{priorityLabels[task.priority]}</Text>
            <View style={[styles.actions, isSelectionMode && styles.hidden]}>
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
              {task.task_series_id !== null && task.repeat_active ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={isActionPending}
                  onPress={() => setIsConfirmingStopRepeating(true)}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    (pressed || isActionPending) && styles.pressed,
                  ]}>
                  <Text style={styles.secondaryButtonText}>Stop repeats</Text>
                </Pressable>
              ) : null}
              {task.status === 'todo' ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={isActionPending}
                  onPress={() => void onStatusChange(task.task_id, 'in_progress')}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    (pressed || isActionPending) && styles.pressed,
                  ]}>
                  <Text style={styles.secondaryButtonText}>
                    {isUpdating ? 'Saving…' : 'Start task'}
                  </Text>
                </Pressable>
              ) : null}
              {task.status === 'in_progress' ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={isActionPending}
                  onPress={() => void onStatusChange(task.task_id, 'todo')}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    (pressed || isActionPending) && styles.pressed,
                  ]}>
                  <Text style={styles.secondaryButtonText}>
                    {isUpdating ? 'Saving…' : 'Move to to-do'}
                  </Text>
                </Pressable>
              ) : null}
              {task.status !== 'completed' ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={isActionPending}
                  onPress={() => void onStatusChange(task.task_id, 'completed')}
                  style={({ pressed }) => [
                    styles.completeButton,
                    (pressed || isActionPending) && styles.pressed,
                  ]}>
                  <Text style={styles.completeButtonText}>
                    {isUpdating ? 'Saving…' : 'Mark complete'}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  disabled={isActionPending}
                  onPress={() => void onStatusChange(task.task_id, 'todo')}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    (pressed || isActionPending) && styles.pressed,
                  ]}>
                  <Text style={styles.secondaryButtonText}>
                    {isUpdating ? 'Saving…' : 'Reopen'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {isConfirmingDelete && !isSelectionMode ? (
            <View style={styles.deleteConfirmation}>
              <Text style={styles.deleteConfirmationText}>
                {task.task_series_id !== null
                  ? 'Delete this occurrence? Future repeats will continue.'
                  : 'Delete this task?'}
              </Text>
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
          {!isSelectionMode &&
          isConfirmingStopRepeating &&
          task.task_series_id !== null &&
          task.repeat_active ? (
            <View style={styles.repeatConfirmation}>
              <Text style={styles.repeatConfirmationText}>
                Stop future repeats? Existing completed tasks will stay.
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={isActionPending}
                onPress={handleStopRepeating}
                style={({ pressed }) => [
                  styles.stopRepeatButton,
                  (pressed || isActionPending) && styles.pressed,
                ]}>
                <Text style={styles.deleteConfirmButtonText}>Stop repeats</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isActionPending}
                onPress={() => setIsConfirmingStopRepeating(false)}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  (pressed || isActionPending) && styles.pressed,
                ]}>
                <Text style={styles.secondaryButtonText}>Keep repeating</Text>
              </Pressable>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
