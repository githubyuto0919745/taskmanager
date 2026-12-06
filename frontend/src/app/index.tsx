import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createTask, getTasks, type Task } from '@/lib/tasks';

const priorityLabels: Record<Task['priority'], string> = {
  1: 'High priority',
  2: 'Medium priority',
  3: 'Low priority',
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

export default function HomeScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [userIdInput, setUserIdInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [priorityInput, setPriorityInput] = useState<Task['priority']>(2);
  const [deadlineInput, setDeadlineInput] = useState('');
  const [durationInput, setDurationInput] = useState('');

  const loadTasks = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      setTasks(await getTasks());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Something went wrong while loading tasks.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const handleCreateTask = async () => {
    setFormError(null);
    setFormMessage(null);

    const userId = Number(userIdInput);
    const duration = Number(durationInput);
    if (!Number.isInteger(userId) || userId <= 0) {
      setFormError('Enter the ID of an existing user.');
      return;
    }
    if (!titleInput.trim()) {
      setFormError('Enter a task title.');
      return;
    }
    if (!deadlineInput.trim() || Number.isNaN(Date.parse(deadlineInput))) {
      setFormError('Enter a valid deadline, such as 2026-12-10T17:00.');
      return;
    }
    if (!Number.isInteger(duration) || duration <= 0) {
      setFormError('Estimated duration must be a positive number of minutes.');
      return;
    }

    setIsCreating(true);
    try {
      const createdTask = await createTask({
        user_id: userId,
        title: titleInput.trim(),
        description: descriptionInput.trim() || null,
        priority: priorityInput,
        deadline: deadlineInput.trim(),
        estimated_duration_minutes: duration,
        status: 'todo',
      });
      setTasks((currentTasks) =>
        [...currentTasks, createdTask].sort(
          (first, second) =>
            new Date(first.deadline).getTime() - new Date(second.deadline).getTime(),
        ),
      );
      setTitleInput('');
      setDescriptionInput('');
      setDeadlineInput('');
      setDurationInput('');
      setFormMessage('Task added to your list.');
    } catch (createError) {
      setFormError(
        createError instanceof Error
          ? createError.message
          : 'Something went wrong while creating the task.',
      );
    } finally {
      setIsCreating(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    async function loadInitialTasks() {
      try {
        const loadedTasks = await getTasks();
        if (isActive) {
          setTasks(loadedTasks);
        }
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Something went wrong while loading tasks.',
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialTasks();
    return () => {
      isActive = false;
    };
  }, []);

  const completedCount = tasks.filter((task) => task.status === 'completed').length;
  const openCount = tasks.length - completedCount;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadTasks(true)}
            tintColor={colors.accent}
          />
        }>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>TASK MANAGER</Text>
            <Text style={styles.title}>My tasks</Text>
            <Text style={styles.subtitle}>A clear view of what needs your attention.</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh task list"
            onPress={() => void loadTasks(true)}
            style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}>
            <Text style={styles.refreshButtonText}>Refresh</Text>
          </Pressable>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{openCount}</Text>
            <Text style={styles.summaryLabel}>To do</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{completedCount}</Text>
            <Text style={styles.summaryLabel}>Completed</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{tasks.length}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Add a task</Text>
          <Text style={styles.formHint}>
            Use the ID of a user that already exists in your database.
          </Text>

          <View style={styles.fieldRow}>
            <View style={styles.fieldColumn}>
              <Text style={styles.fieldLabel}>User ID</Text>
              <TextInput
                accessibilityLabel="User ID"
                keyboardType="number-pad"
                onChangeText={setUserIdInput}
                placeholder="e.g. 1"
                placeholderTextColor={colors.placeholder}
                style={styles.input}
                value={userIdInput}
              />
            </View>
            <View style={styles.fieldColumn}>
              <Text style={styles.fieldLabel}>Estimated minutes</Text>
              <TextInput
                accessibilityLabel="Estimated duration in minutes"
                keyboardType="number-pad"
                onChangeText={setDurationInput}
                placeholder="e.g. 45"
                placeholderTextColor={colors.placeholder}
                style={styles.input}
                value={durationInput}
              />
            </View>
          </View>

          <View>
            <Text style={styles.fieldLabel}>Task title</Text>
            <TextInput
              accessibilityLabel="Task title"
              maxLength={200}
              onChangeText={setTitleInput}
              placeholder="What do you need to do?"
              placeholderTextColor={colors.placeholder}
              style={styles.input}
              value={titleInput}
            />
          </View>

          <View>
            <Text style={styles.fieldLabel}>Description (optional)</Text>
            <TextInput
              accessibilityLabel="Task description"
              multiline
              onChangeText={setDescriptionInput}
              placeholder="Add a few details"
              placeholderTextColor={colors.placeholder}
              style={[styles.input, styles.descriptionInput]}
              textAlignVertical="top"
              value={descriptionInput}
            />
          </View>

          <View>
            <Text style={styles.fieldLabel}>Priority</Text>
            <View style={styles.priorityOptions}>
              {([1, 2, 3] as const).map((priority) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: priorityInput === priority }}
                  key={priority}
                  onPress={() => setPriorityInput(priority)}
                  style={[
                    styles.priorityOption,
                    priorityInput === priority && styles.priorityOptionSelected,
                  ]}>
                  <Text
                    style={[
                      styles.priorityOptionText,
                      priorityInput === priority && styles.priorityOptionTextSelected,
                    ]}>
                    {priorityLabels[priority]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View>
            <Text style={styles.fieldLabel}>Deadline</Text>
            <TextInput
              accessibilityLabel="Deadline"
              onChangeText={setDeadlineInput}
              placeholder="2026-12-10T17:00"
              placeholderTextColor={colors.placeholder}
              style={styles.input}
              value={deadlineInput}
            />
            <Text style={styles.inputHint}>Format: YYYY-MM-DDTHH:MM</Text>
          </View>

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          {formMessage ? <Text style={styles.formSuccess}>{formMessage}</Text> : null}

          <Pressable
            accessibilityRole="button"
            disabled={isCreating}
            onPress={() => void handleCreateTask()}
            style={({ pressed }) => [
              styles.createButton,
              (pressed || isCreating) && styles.pressed,
            ]}>
            <Text style={styles.createButtonText}>
              {isCreating ? 'Adding task…' : 'Add task'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your task list</Text>
          <Text style={styles.taskCount}>{tasks.length} tasks</Text>
        </View>

        {isLoading ? (
          <View style={styles.messageCard}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.messageTitle}>Loading your tasks</Text>
            <Text style={styles.messageBody}>Connecting to your task manager.</Text>
          </View>
        ) : error ? (
          <View style={styles.messageCard}>
            <Text style={styles.messageTitle}>Couldn’t load tasks</Text>
            <Text style={styles.messageBody}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void loadTasks()}
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
              <Text style={styles.retryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : tasks.length === 0 ? (
          <View style={styles.messageCard}>
            <Text style={styles.emptyIcon}>✓</Text>
            <Text style={styles.messageTitle}>You’re all caught up</Text>
            <Text style={styles.messageBody}>
              There are no tasks yet. Your tasks will appear here once they’re added.
            </Text>
          </View>
        ) : (
          <View style={styles.taskList}>
            {tasks.map((task) => (
              <View key={task.task_id} style={styles.taskCard}>
                <View style={styles.taskTopRow}>
                  <Text style={styles.taskTitle}>{task.title}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      task.status === 'completed' && styles.completedBadge,
                    ]}>
                    <Text
                      style={[
                        styles.statusText,
                        task.status === 'completed' && styles.completedStatusText,
                      ]}>
                      {task.status.replace('_', ' ')}
                    </Text>
                  </View>
                </View>

                {task.description ? (
                  <Text style={styles.description}>{task.description}</Text>
                ) : null}

                <View style={styles.taskDetails}>
                  <Text style={styles.detailText}>Due {formatDeadline(task.deadline)}</Text>
                  <Text style={styles.detailText}>
                    {task.estimated_duration_minutes} min
                  </Text>
                </View>

                <View style={styles.taskFooter}>
                  <Text style={styles.priorityText}>{priorityLabels[task.priority]}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const colors = {
  background: '#F6F7FB',
  surface: '#FFFFFF',
  text: '#172033',
  muted: '#747E91',
  placeholder: '#9AA2B1',
  accent: '#4F63D9',
  accentLight: '#EEF0FF',
  border: '#E8EAF1',
  green: '#17845B',
  greenLight: '#E8F6EF',
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 6,
  },
  refreshButton: {
    minHeight: 42,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: colors.accentLight,
  },
  refreshButtonText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 19,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryItem: {
    alignItems: 'center',
    gap: 4,
  },
  summaryNumber: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  summaryDivider: {
    width: 1,
    height: 34,
    backgroundColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -8,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  taskCount: {
    color: colors.muted,
    fontSize: 13,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
  },
  formHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: -8,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 12,
  },
  fieldColumn: {
    flex: 1,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    backgroundColor: colors.surface,
    fontSize: 14,
  },
  descriptionInput: {
    minHeight: 76,
  },
  inputHint: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 5,
  },
  priorityOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 6,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  priorityOptionSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  priorityOptionText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  priorityOptionTextSelected: {
    color: colors.accent,
  },
  formError: {
    color: '#B42318',
    fontSize: 13,
  },
  formSuccess: {
    color: colors.green,
    fontSize: 13,
    fontWeight: '600',
  },
  createButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: 13,
    paddingHorizontal: 18,
  },
  createButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  taskList: {
    gap: 12,
  },
  taskCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 17,
    gap: 12,
  },
  taskTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  taskTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  statusBadge: {
    backgroundColor: colors.accentLight,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  completedBadge: {
    backgroundColor: colors.greenLight,
  },
  statusText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  completedStatusText: {
    color: colors.green,
  },
  description: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  taskDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '500',
  },
  taskFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  priorityText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  messageCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 24,
    paddingVertical: 36,
    gap: 10,
  },
  messageTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  messageBody: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyIcon: {
    color: colors.green,
    backgroundColor: colors.greenLight,
    overflow: 'hidden',
    borderRadius: 24,
    width: 48,
    height: 48,
    fontSize: 25,
    lineHeight: 48,
    textAlign: 'center',
    fontWeight: '700',
  },
  retryButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  retryButtonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '700',
  },
});
