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
import { WeeklyCalendar } from '@/components/tasks/weekly-calendar';
import {
  taskCategories,
  taskCategoryColors,
} from '@/constants/task-categories';
import { taskColors as colors } from '@/constants/task-theme';
import { signOut } from '@/lib/auth';
import { useAuth } from '@/lib/auth-context';
import { generateSchedule } from '@/lib/schedule';
import {
  deleteTask,
  getTasks,
  stopTaskSeries,
  updateTask,
  type Task,
  type TaskCategory,
  type TaskStatus,
} from '@/lib/tasks';

type AppPage = 'tasks' | 'calendar';
type CalendarEventFilter = 'all' | 'tasks' | 'fixed';
type TaskStatusFilter = 'all' | TaskStatus;

const pageOptions: { value: AppPage; label: string }[] = [
  { value: 'tasks', label: 'Tasks' },
  { value: 'calendar', label: 'Calendar' },
];

const taskStatusOptions: { value: TaskStatusFilter; label: string }[] = [
  { value: 'all', label: 'All status' },
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

const calendarEventOptions: { value: CalendarEventFilter; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'fixed', label: 'Fixed schedules' },
];

type CategoryFiltersProps = {
  selected: TaskCategory | 'all';
  onSelect: (category: TaskCategory | 'all') => void;
};

function CategoryFilters({ selected, onSelect }: CategoryFiltersProps) {
  return (
    <View style={styles.categoryFilters}>
      {(['all', ...taskCategories] as const).map((category) => {
        const isSelected = selected === category;
        const label = category === 'all' ? 'All categories' : category;
        const categoryColor =
          category === 'all' ? null : taskCategoryColors[category];
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            key={category}
            onPress={() => onSelect(category)}
            style={[
              styles.categoryFilter,
              {
                borderColor: categoryColor
                  ? categoryColor.text
                  : isSelected
                    ? colors.accent
                    : colors.border,
                backgroundColor: isSelected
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
                    : isSelected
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
  );
}

function formatLocalDateTime(date: Date) {
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function HomeScreen() {
  const { session: authSession, setSession: setAuthSession } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taskActionError, setTaskActionError] = useState<string | null>(null);
  const [canRetrySchedule, setCanRetrySchedule] = useState(false);
  const [isRetryingSchedule, setIsRetryingSchedule] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<number | null>(null);
  const [stoppingSeriesId, setStoppingSeriesId] = useState<number | null>(null);
  const [isTaskSelectionMode, setIsTaskSelectionMode] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<number[]>([]);
  const [isConfirmingBulkDelete, setIsConfirmingBulkDelete] = useState(false);
  const [isDeletingSelectedTasks, setIsDeletingSelectedTasks] = useState(false);
  const [activePage, setActivePage] = useState<AppPage>('tasks');
  const [taskCategoryFilter, setTaskCategoryFilter] = useState<
    TaskCategory | 'all'
  >('all');
  const [taskStatusFilter, setTaskStatusFilter] =
    useState<TaskStatusFilter>('all');
  const [calendarCategoryFilter, setCalendarCategoryFilter] = useState<
    TaskCategory | 'all'
  >('all');
  const [calendarEventFilter, setCalendarEventFilter] =
    useState<CalendarEventFilter>('all');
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

  const handleTaskStatusChange = async (
    taskId: number,
    status: TaskStatus,
  ) => {
    setTaskActionError(null);
    setUpdatingTaskId(taskId);

    try {
      if (!authSession) {
        return;
      }
      const updatedTask = await updateTask(
        taskId,
        authSession.access_token,
        { status },
      );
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

  const scheduleTasks = async (focusTask?: Task) => {
    if (!authSession) {
      setTaskActionError(
        'Task added, but sign in again to generate calendar sessions.',
      );
      return;
    }

    setCanRetrySchedule(false);
    setIsRetryingSchedule(true);
    try {
      const refreshedTasks = await getTasks(authSession.access_token);
      setTasks(refreshedTasks);

      const planningTasks = refreshedTasks.filter(
        (task) => task.status !== 'completed',
      );
      const planningEnd = planningTasks.reduce((latest, task) => {
        const deadline = new Date(task.deadline);
        return deadline > latest ? deadline : latest;
      }, new Date(focusTask?.deadline ?? new Date()));
      const planningStart = new Date();
      planningStart.setSeconds(0, 0);

      if (planningEnd <= planningStart) {
        setTaskActionError(
          focusTask
            ? 'Task added, but its deadline has passed, so no work sessions could be generated.'
            : 'No upcoming task deadlines are available to schedule.',
        );
        return;
      }

      const preview = await generateSchedule(
        authSession.access_token,
        formatLocalDateTime(planningStart),
        formatLocalDateTime(planningEnd),
      );
      setActivePage('calendar');
      const scheduledSessions = focusTask
        ? preview.scheduled.filter(
            (session) => session.task_id === focusTask.task_id,
          )
        : preview.scheduled;
      const firstSession = scheduledSessions.sort(
        (first, second) =>
          new Date(first.start_datetime).getTime() -
          new Date(second.start_datetime).getTime(),
      )[0];
      setCalendarFocusDate(
        firstSession?.start_datetime ??
          focusTask?.deadline ??
          formatLocalDateTime(planningStart),
      );
      setCalendarRefreshKey((current) => current + 1);

      const unscheduled = focusTask
        ? preview.unscheduled.find((task) => task.task_id === focusTask.task_id)
        : null;
      if (unscheduled && focusTask) {
        setTaskActionError(
          `${unscheduled.remaining_duration_minutes} minutes of "${focusTask.title}" could not be scheduled before its deadline. Check the Calendar for available sessions.`,
        );
      } else if (preview.unscheduled.length > 0) {
        setTaskActionError(
          `${preview.unscheduled.length} task${preview.unscheduled.length === 1 ? ' still has' : 's still have'} work time left to schedule. Check the Calendar.`,
        );
      } else {
        setTaskActionError(null);
      }
    } catch (scheduleError) {
      setTaskActionError(
        scheduleError instanceof Error
          ? `${focusTask ? 'Task added, but ' : ''}calendar sessions could not be generated: ${scheduleError.message}`
          : `${focusTask ? 'Task added, but ' : ''}calendar sessions could not be generated.`,
      );
      setCanRetrySchedule(true);
    } finally {
      setIsRetryingSchedule(false);
    }
  };

  const handleTaskCreated = (createdTask: Task) => {
    setTaskCategoryFilter('all');
    setTaskStatusFilter('all');
    setTaskActionError(null);
    setCanRetrySchedule(false);
    setTasks((currentTasks) =>
      [...currentTasks, createdTask].sort(
        (first, second) =>
          new Date(first.deadline).getTime() -
          new Date(second.deadline).getTime(),
      ),
    );
    if (!authSession) {
      setTaskActionError(
        'Task added, but sign in again to generate calendar sessions.',
      );
      return;
    }

    void scheduleTasks(createdTask);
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

  const handleStopRepeating = async (taskSeriesId: number) => {
    if (!authSession) {
      return;
    }

    setTaskActionError(null);
    setStoppingSeriesId(taskSeriesId);
    try {
      const removedTaskIds = await stopTaskSeries(
        taskSeriesId,
        authSession.access_token,
      );
      const removedTaskIdSet = new Set(removedTaskIds);
      setTasks((currentTasks) =>
        currentTasks
          .filter((task) => !removedTaskIdSet.has(task.task_id))
          .map((task) =>
            task.task_series_id === taskSeriesId
              ? { ...task, repeat_active: false }
              : task,
          ),
      );
    } catch (stopError) {
      setTaskActionError(
        stopError instanceof Error
          ? stopError.message
          : 'Could not stop this repeating task.',
      );
    } finally {
      setStoppingSeriesId(null);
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
      setIsTaskSelectionMode(false);
      setSelectedTaskIds([]);
      setIsConfirmingBulkDelete(false);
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

  const filteredTasks = tasks.filter(
    (task) =>
      (taskCategoryFilter === 'all' ||
        task.category === taskCategoryFilter) &&
      (taskStatusFilter === 'all' || task.status === taskStatusFilter),
  );
  const isTaskFilterActive =
    taskCategoryFilter !== 'all' || taskStatusFilter !== 'all';
  const visibleTaskIds = filteredTasks.map((task) => task.task_id);
  const allVisibleTasksSelected =
    visibleTaskIds.length > 0 &&
    visibleTaskIds.every((taskId) => selectedTaskIds.includes(taskId));

  const clearTaskSelection = () => {
    setSelectedTaskIds([]);
    setIsConfirmingBulkDelete(false);
  };

  const toggleVisibleTaskSelection = () => {
    setSelectedTaskIds((current) => {
      if (allVisibleTasksSelected) {
        return current.filter((taskId) => !visibleTaskIds.includes(taskId));
      }

      return [...new Set([...current, ...visibleTaskIds])];
    });
    setIsConfirmingBulkDelete(false);
  };

  const handleBulkDeleteSelectedTasks = async () => {
    if (!authSession || selectedTaskIds.length === 0) {
      return;
    }

    setIsDeletingSelectedTasks(true);
    setTaskActionError(null);
    const deletedTaskIds: number[] = [];
    const deleteErrors: string[] = [];

    try {
      for (const taskId of selectedTaskIds) {
        try {
          await deleteTask(taskId, authSession.access_token);
          deletedTaskIds.push(taskId);
        } catch (deleteError) {
          deleteErrors.push(
            deleteError instanceof Error
              ? deleteError.message
              : 'Something went wrong while deleting a selected task.',
          );
        }
      }

      const deletedTaskIdSet = new Set(deletedTaskIds);
      setTasks((currentTasks) =>
        currentTasks.filter((task) => !deletedTaskIdSet.has(task.task_id)),
      );
      setSelectedTaskIds((current) =>
        current.filter((taskId) => !deletedTaskIdSet.has(taskId)),
      );

      if (deleteErrors.length > 0) {
        setTaskActionError(
          `Deleted ${deletedTaskIds.length} selected task${deletedTaskIds.length === 1 ? '' : 's'}, but ${deleteErrors.length} could not be deleted: ${deleteErrors[0]}`,
        );
      } else {
        setIsTaskSelectionMode(false);
        clearTaskSelection();
      }
    } finally {
      setIsDeletingSelectedTasks(false);
    }
  };

  const pageTitle =
    activePage === 'tasks'
      ? 'My tasks'
      : 'Calendar';
  const pageSubtitle =
    activePage === 'tasks'
      ? 'Keep every task together, with filters for status and category.'
      : 'See task deadlines, scheduled work sessions, and recurring fixed schedules.';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          activePage === 'calendar' && styles.calendarContent,
        ]}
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
            <Text style={styles.title}>{pageTitle}</Text>
            <Text style={styles.subtitle}>{pageSubtitle}</Text>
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

        <View style={styles.pageTabs}>
          {pageOptions.map((page) => {
            const selected = activePage === page.value;
            return (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                key={page.value}
                onPress={() => setActivePage(page.value)}
                style={[
                  styles.pageTab,
                  selected && styles.pageTabSelected,
                ]}>
                <Text
                  style={[
                    styles.pageTabText,
                    selected && styles.pageTabTextSelected,
                  ]}>
                  {page.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {taskActionError ? (
          <View style={styles.taskActionNotice}>
            <Text style={styles.taskActionError}>{taskActionError}</Text>
            {taskActionError.includes('calendar sessions could not be generated') &&
            (canRetrySchedule || isRetryingSchedule) ? (
              <Pressable
                accessibilityRole="button"
                disabled={isRetryingSchedule}
                onPress={() => void scheduleTasks()}
                style={({ pressed }) => [
                  styles.retryButton,
                  (pressed || isRetryingSchedule) && styles.pressed,
                ]}>
                <Text style={styles.retryButtonText}>
                  {isRetryingSchedule ? 'Retrying schedule…' : 'Retry scheduling'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {activePage === 'tasks' ? (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.taskSectionHeading}>
                <Text style={styles.sectionTitle}>Your tasks</Text>
                <Text style={styles.taskCount}>
                  {isTaskFilterActive
                    ? `${filteredTasks.length} of ${tasks.length} tasks`
                    : `${tasks.length} tasks`}
                </Text>
              </View>
              <View style={styles.taskListActions}>
                {isTaskSelectionMode ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      onPress={toggleVisibleTaskSelection}
                      style={({ pressed }) => [
                        styles.selectionModeButton,
                        pressed && styles.pressed,
                      ]}>
                      <Text style={styles.selectionModeButtonText}>
                        {allVisibleTasksSelected
                          ? 'Clear visible'
                          : 'Select visible'}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={
                        selectedTaskIds.length === 0 || isDeletingSelectedTasks
                      }
                      onPress={() => setIsConfirmingBulkDelete(true)}
                      style={({ pressed }) => [
                        styles.bulkDeleteButton,
                        (pressed ||
                          selectedTaskIds.length === 0 ||
                          isDeletingSelectedTasks) &&
                          styles.pressed,
                      ]}>
                      <Text style={styles.bulkDeleteButtonText}>
                        Delete selected ({selectedTaskIds.length})
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isDeletingSelectedTasks}
                      onPress={() => {
                        setIsTaskSelectionMode(false);
                        clearTaskSelection();
                      }}
                      style={({ pressed }) => [
                        styles.selectionModeButton,
                        (pressed || isDeletingSelectedTasks) && styles.pressed,
                      ]}>
                      <Text style={styles.selectionModeButtonText}>Cancel</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      disabled={tasks.length === 0}
                      onPress={() => setIsTaskSelectionMode(true)}
                      style={({ pressed }) => [
                        styles.selectionModeButton,
                        (pressed || tasks.length === 0) && styles.pressed,
                      ]}>
                      <Text style={styles.selectionModeButtonText}>Select</Text>
                    </Pressable>
                    <TaskCreationPanel
                      accessToken={authSession.access_token}
                      onTaskCreated={handleTaskCreated}
                    />
                  </>
                )}
              </View>
            </View>

            <CategoryFilters
              selected={taskCategoryFilter}
              onSelect={(category) => {
                setTaskCategoryFilter(category);
                clearTaskSelection();
              }}
            />
            <View style={styles.categoryFilters}>
              {taskStatusOptions.map((option) => {
                const selected = taskStatusFilter === option.value;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={option.value}
                    onPress={() => {
                      setTaskStatusFilter(option.value);
                      clearTaskSelection();
                    }}
                    style={[
                      styles.categoryFilter,
                      selected && styles.statusFilterSelected,
                    ]}>
                    <Text
                      style={[
                        styles.categoryFilterText,
                        selected && styles.statusFilterTextSelected,
                      ]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {isConfirmingBulkDelete ? (
              <View style={styles.bulkDeleteConfirmation}>
                <Text style={styles.bulkDeleteTitle}>
                  Delete {selectedTaskIds.length} selected task
                  {selectedTaskIds.length === 1 ? '' : 's'}?
                </Text>
                <Text style={styles.bulkDeleteDescription}>
                  This cannot be undone. Selected repeating occurrences will be
                  skipped, but future repeats will continue.
                </Text>
                <View style={styles.bulkDeleteActions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isDeletingSelectedTasks}
                    onPress={() => setIsConfirmingBulkDelete(false)}
                    style={({ pressed }) => [
                      styles.selectionModeButton,
                      (pressed || isDeletingSelectedTasks) && styles.pressed,
                    ]}>
                    <Text style={styles.selectionModeButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isDeletingSelectedTasks}
                    onPress={() => void handleBulkDeleteSelectedTasks()}
                    style={({ pressed }) => [
                      styles.bulkDeleteButton,
                      (pressed || isDeletingSelectedTasks) && styles.pressed,
                    ]}>
                    <Text style={styles.bulkDeleteButtonText}>
                      {isDeletingSelectedTasks ? 'Deleting…' : 'Delete selected'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {isLoading ? (
              <View style={styles.messageCard}>
                <ActivityIndicator size="large" color={colors.accent} />
                <Text style={styles.messageTitle}>Loading your tasks</Text>
                <Text style={styles.messageBody}>
                  Connecting to your task manager.
                </Text>
              </View>
            ) : error ? (
              <View style={styles.messageCard}>
                <Text style={styles.messageTitle}>Couldn’t load tasks</Text>
                <Text style={styles.messageBody}>{error}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadTasks()}
                  style={({ pressed }) => [
                    styles.retryButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.retryButtonText}>Try again</Text>
                </Pressable>
              </View>
            ) : filteredTasks.length === 0 && tasks.length === 0 ? (
              <View style={styles.messageCard}>
                <Text style={styles.emptyIcon}>✓</Text>
                <Text style={styles.messageTitle}>You’re all caught up</Text>
                <Text style={styles.messageBody}>
                  There are no tasks yet. Your tasks will appear here once
                  they’re added.
                </Text>
              </View>
            ) : filteredTasks.length === 0 ? (
              <View style={styles.messageCard}>
                <Text style={styles.messageTitle}>No matching tasks</Text>
                <Text style={styles.messageBody}>
                  Try another category or status filter.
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
                      updatingTaskId !== null ||
                      deletingTaskId !== null ||
                      stoppingSeriesId !== null ||
                      isDeletingSelectedTasks
                    }
                    isUpdating={updatingTaskId === task.task_id}
                    isSelectionMode={isTaskSelectionMode}
                    isSelected={selectedTaskIds.includes(task.task_id)}
                    onToggleSelection={(taskId) => {
                      setSelectedTaskIds((current) =>
                        current.includes(taskId)
                          ? current.filter((selectedId) => selectedId !== taskId)
                          : [...current, taskId],
                      );
                      setIsConfirmingBulkDelete(false);
                    }}
                    onStatusChange={handleTaskStatusChange}
                    onTaskUpdated={handleTaskUpdated}
                    onDelete={(taskId) => void handleDeleteTask(taskId)}
                    onStopRepeating={(seriesId) =>
                      void handleStopRepeating(seriesId)
                    }
                  />
                ))}
              </View>
            )}
          </>
        ) : (
          <>
            <View style={styles.filterPanel}>
              <Text style={styles.filterLabel}>Show</Text>
              <View style={styles.categoryFilters}>
                {calendarEventOptions.map((option) => {
                  const selected = calendarEventFilter === option.value;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      key={option.value}
                      onPress={() => setCalendarEventFilter(option.value)}
                      style={[
                        styles.categoryFilter,
                        selected && styles.statusFilterSelected,
                      ]}>
                      <Text
                        style={[
                          styles.categoryFilterText,
                          selected && styles.statusFilterTextSelected,
                        ]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.filterLabel}>Category</Text>
              <CategoryFilters
                selected={calendarCategoryFilter}
                onSelect={setCalendarCategoryFilter}
              />
            </View>

            <WeeklyCalendar
              accessToken={authSession.access_token}
              categoryFilter={calendarCategoryFilter}
              eventFilter={calendarEventFilter}
              focusDate={calendarFocusDate}
              refreshKey={calendarRefreshKey}
              tasks={tasks}
            />
          </>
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
  calendarContent: {
    maxWidth: 1100,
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
  pageTabs: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pageTab: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 8,
  },
  pageTabSelected: {
    backgroundColor: colors.accentLight,
  },
  pageTabText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  pageTabTextSelected: {
    color: colors.accent,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -8,
    gap: 12,
    flexWrap: 'wrap',
  },
  taskSectionHeading: {
    gap: 2,
  },
  taskListActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectionModeButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
  },
  selectionModeButtonText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  bulkDeleteButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#FEF3F2',
    paddingHorizontal: 10,
  },
  bulkDeleteButtonText: {
    color: '#B42318',
    fontSize: 11,
    fontWeight: '700',
  },
  bulkDeleteConfirmation: {
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECDCA',
    backgroundColor: '#FEF3F2',
    padding: 12,
  },
  bulkDeleteTitle: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '700',
  },
  bulkDeleteDescription: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
  },
  bulkDeleteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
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
  filterPanel: {
    gap: 12,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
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
  statusFilterSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  statusFilterTextSelected: {
    color: colors.accent,
  },
  taskList: {
    gap: 12,
  },
  taskActionError: {
    color: '#B42318',
    fontSize: 13,
  },
  taskActionNotice: {
    gap: 8,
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
