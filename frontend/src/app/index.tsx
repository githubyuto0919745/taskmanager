import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthForm } from '@/components/auth/auth-form';
import { TaskCreationPanel } from '@/components/tasks/task-creation-panel';
import { TaskCard } from '@/components/tasks/task-card';
import { SchedulePlanner } from '@/components/tasks/schedule-planner';
import { WeeklyCalendar } from '@/components/tasks/weekly-calendar';
import {
  taskCategories,
  taskCategoryColors,
} from '@/constants/task-categories';
import { taskColors as colors } from '@/constants/task-theme';
import { signOut } from '@/lib/auth';
import { useAuth } from '@/lib/auth-context';
import {
  deleteTask,
  getTasks,
  markTaskCompleted,
  type Task,
  type TaskCategory,
} from '@/lib/tasks';

export default function HomeScreen() {
  const { session: authSession, setSession: setAuthSession } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taskActionError, setTaskActionError] = useState<string | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'all'>(
    'all',
  );
  const [isPlannerExpanded, setIsPlannerExpanded] = useState(false);
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | null>(null);

  const loadTasks = useCallback(async (refresh = false) => {
    if (!authSession) {
      return;
    }

    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      setTasks(await getTasks(authSession.access_token));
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
  }, [authSession]);

  const handleMarkComplete = async (taskId: number) => {
    setTaskActionError(null);
    setUpdatingTaskId(taskId);

    try {
      if (!authSession) {
        return;
      }
      const updatedTask = await markTaskCompleted(taskId, authSession.access_token);
      setTasks((currentTasks) =>
        currentTasks.map((task) => (task.task_id === taskId ? updatedTask : task)),
      );
    } catch (updateError) {
      setTaskActionError(
        updateError instanceof Error
          ? updateError.message
          : 'Something went wrong while updating the task.',
      );
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleTaskUpdated = (updatedTask: Task) => {
    setTaskActionError(null);
    setTasks((currentTasks) =>
      currentTasks
        .map((task) => (task.task_id === updatedTask.task_id ? updatedTask : task))
        .sort(
          (first, second) =>
            new Date(first.deadline).getTime() - new Date(second.deadline).getTime(),
        ),
    );
  };

  const handleDeleteTask = async (taskId: number) => {
    setTaskActionError(null);
    setDeletingTaskId(taskId);

    try {
      if (!authSession) {
        return;
      }
      await deleteTask(taskId, authSession.access_token);
      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.task_id !== taskId),
      );
    } catch (deleteError) {
      setTaskActionError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Something went wrong while deleting the task.',
      );
    } finally {
      setDeletingTaskId(null);
    }
  };

  useEffect(() => {
    if (!authSession) {
      return;
    }

    const accessToken = authSession.access_token;
    let isActive = true;

    async function loadInitialTasks() {
      try {
        const loadedTasks = await getTasks(accessToken);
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
  }, [authSession]);

  const handleSignOut = async () => {
    if (!authSession) {
      return;
    }

    try {
      await signOut(authSession.access_token);
      setAuthSession(null);
      setTasks([]);
      setTaskActionError(null);
    } catch (signOutError) {
      setTaskActionError(
        signOutError instanceof Error
          ? signOutError.message
          : 'Something went wrong while signing out.',
      );
    }
  };

  if (!authSession) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AuthForm
          onAuthenticated={(session) => {
            setAuthSession(session);
            setIsLoading(true);
            setError(null);
            setTaskActionError(null);
          }}
        />
      </SafeAreaView>
    );
  }

  const completedCount = tasks.filter((task) => task.status === 'completed').length;
  const openCount = tasks.length - completedCount;
  const filteredTasks =
    categoryFilter === 'all'
      ? tasks
      : tasks.filter((task) => task.category === categoryFilter);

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
            <Text style={styles.subtitle}>
              Add tasks yourself or turn a goal into smaller steps with AI, then track your progress.
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh task list"
              onPress={() => void loadTasks(true)}
              style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}>
              <Text style={styles.refreshButtonText}>Refresh</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleSignOut()}
              style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}>
              <Text style={styles.signOutButtonText}>Sign out</Text>
            </Pressable>
          </View>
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

        {taskActionError ? (
          <Text style={styles.taskActionError}>{taskActionError}</Text>
        ) : null}

        <TaskCreationPanel
          accessToken={authSession.access_token}
          onTaskCreated={(createdTask) => {
            setCategoryFilter('all');
            setCalendarFocusDate(createdTask.deadline);
            setTasks((currentTasks) =>
              [...currentTasks, createdTask].sort(
                (first, second) =>
                  new Date(first.deadline).getTime() - new Date(second.deadline).getTime(),
              ),
            );
          }}
          onFixedScheduleCreated={() =>
            setCalendarRefreshKey((current) => current + 1)
          }
        />

        <WeeklyCalendar
          accessToken={authSession.access_token}
          categoryFilter={categoryFilter}
          focusDate={calendarFocusDate}
          refreshKey={calendarRefreshKey}
          tasks={tasks}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: isPlannerExpanded }}
          onPress={() => setIsPlannerExpanded((expanded) => !expanded)}
          style={({ pressed }) => [
            styles.plannerToggle,
            pressed && styles.pressed,
          ]}>
          <View style={styles.plannerToggleCopy}>
            <Text style={styles.sectionTitle}>Plan task time</Text>
            <Text style={styles.plannerToggleHint}>
              Optionally get work-time suggestions for your tasks.
            </Text>
          </View>
          <Text style={styles.plannerToggleAction}>
            {isPlannerExpanded ? 'Hide' : 'Open'}
          </Text>
        </Pressable>
        {isPlannerExpanded ? (
          <SchedulePlanner
            onScheduleUpdated={() =>
              setCalendarRefreshKey((current) => current + 1)
            }
          />
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your tasks</Text>
          <Text style={styles.taskCount}>
            {categoryFilter === 'all'
              ? `${tasks.length} tasks`
              : `${filteredTasks.length} of ${tasks.length} tasks`}
          </Text>
        </View>
        <View style={styles.categoryFilters}>
          {(['all', ...taskCategories] as const).map((category) => {
            const selected = categoryFilter === category;
            const label = category === 'all' ? 'All' : category;
            const categoryColor =
              category === 'all' ? null : taskCategoryColors[category];
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={category}
                onPress={() => setCategoryFilter(category)}
                style={[
                  styles.categoryFilter,
                  {
                    borderColor: categoryColor
                      ? categoryColor.text
                      : selected
                        ? colors.accent
                        : colors.border,
                    backgroundColor: selected
                      ? categoryColor?.background ?? colors.accentLight
                      : colors.surface,
                  },
                ]}>
                <Text
                  style={[
                    styles.categoryFilterText,
                    {
                      color: categoryColor
                        ? categoryColor.text
                        : selected
                          ? colors.accent
                          : colors.muted,
                    },
                  ]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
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
        ) : filteredTasks.length === 0 && tasks.length === 0 ? (
          <View style={styles.messageCard}>
            <Text style={styles.emptyIcon}>✓</Text>
            <Text style={styles.messageTitle}>You’re all caught up</Text>
            <Text style={styles.messageBody}>
              There are no tasks yet. Your tasks will appear here once they’re added.
            </Text>
          </View>
        ) : filteredTasks.length === 0 ? (
          <View style={styles.messageCard}>
            <Text style={styles.messageTitle}>No {categoryFilter} tasks</Text>
            <Text style={styles.messageBody}>
              Choose another category or add a task in this category.
            </Text>
          </View>
        ) : (
          <View style={styles.taskList}>
            {filteredTasks.map((task) => (
              <TaskCard
                key={task.task_id}
                accessToken={authSession.access_token}
                task={task}
                isActionPending={
                  updatingTaskId !== null || deletingTaskId !== null
                }
                isUpdating={updatingTaskId === task.task_id}
                onMarkComplete={handleMarkComplete}
                onTaskUpdated={handleTaskUpdated}
                onDelete={(taskId) => void handleDeleteTask(taskId)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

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
  headerActions: {
    alignItems: 'flex-end',
    gap: 8,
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
  signOutButton: {
    minHeight: 38,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  signOutButtonText: {
    color: colors.muted,
    fontSize: 12,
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
  plannerToggle: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  plannerToggleCopy: {
    flex: 1,
    gap: 4,
  },
  plannerToggleHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  plannerToggleAction: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  taskCount: {
    color: colors.muted,
    fontSize: 13,
  },
  categoryFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryFilter: {
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 13,
  },
  categoryFilterText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  taskList: {
    gap: 12,
  },
  taskActionError: {
    color: '#B42318',
    fontSize: 13,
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
