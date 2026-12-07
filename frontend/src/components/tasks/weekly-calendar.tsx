import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { FixedScheduleForm } from '@/components/tasks/fixed-schedule-form';
import { taskCategoryColors } from '@/constants/task-categories';
import { taskColors as colors } from '@/constants/task-theme';
import {
  deleteFixedBlock,
  getFixedBlocks,
  type FixedBlock,
} from '@/lib/fixed-blocks';
import {
  getPlannedSchedule,
  type PlannedBlock,
} from '@/lib/schedule';
import { type Task, type TaskCategory } from '@/lib/tasks';

type WeeklyCalendarProps = {
  accessToken: string;
  categoryFilter: TaskCategory | 'all';
  eventFilter: 'all' | 'tasks' | 'fixed';
  focusDate: string | null;
  refreshKey: number;
  tasks: Task[];
};

type CalendarEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date | null;
  kind: 'Scheduled' | 'Due' | 'Busy';
  category: TaskCategory | null;
  fixedBlockId?: number;
};

function startOfWeek(date: Date) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
}

function addDays(date: Date, count: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + count);
  return result;
}

function dateKey(value: Date | string) {
  const date = typeof value === 'string' ? new Date(value) : value;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function dateNumber(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseLocalDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function getFixedBlockOccurrences(
  block: FixedBlock,
  rangeStart: Date,
  rangeEnd: Date,
) {
  const start = new Date(block.start_datetime);
  const end = new Date(block.end_datetime);
  const duration = end.getTime() - start.getTime();
  const frequency = block.repeat_frequency ?? 'none';
  const stepDays = frequency === 'none' ? 0 : 1;
  const repeatDays = block.repeat_days ?? [];
  const repeatUntil = block.repeat_until
    ? parseLocalDate(block.repeat_until)
    : null;
  const occurrences: { start: Date; end: Date }[] = [];
  const isPastRepeatUntil = (date: Date) =>
    repeatUntil !== null && dateNumber(date) > dateNumber(repeatUntil);

  let occurrenceStart = new Date(start);
  if (stepDays > 0) {
    const daysUntilRange = Math.max(
      0,
      Math.floor((dateNumber(rangeStart) - dateNumber(start)) / 86_400_000),
    );
    const steps = Math.floor(daysUntilRange / stepDays);
    occurrenceStart.setDate(occurrenceStart.getDate() + steps * stepDays);
    while (
      occurrenceStart.getTime() + duration <= rangeStart.getTime() &&
      !isPastRepeatUntil(occurrenceStart)
    ) {
      occurrenceStart.setDate(occurrenceStart.getDate() + stepDays);
    }
  }

  while (occurrenceStart < rangeEnd) {
    if (isPastRepeatUntil(occurrenceStart)) {
      break;
    }
    const occurrenceEnd = new Date(occurrenceStart.getTime() + duration);
    const weekday = ((occurrenceStart.getDay() + 6) % 7) + 1;
    const matchesRepeatDays =
      frequency !== 'weekly' || repeatDays.includes(weekday);
    if (matchesRepeatDays && occurrenceEnd > rangeStart) {
      occurrences.push({ start: occurrenceStart, end: occurrenceEnd });
    }
    if (stepDays === 0) {
      break;
    }
    occurrenceStart = new Date(occurrenceStart);
    occurrenceStart.setDate(occurrenceStart.getDate() + stepDays);
  }

  return occurrences;
}

function formatTime(date: Date) {
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatWeekRange(start: Date) {
  const end = addDays(start, 6);
  const startLabel = start.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
  const endLabel = end.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${startLabel} – ${endLabel}`;
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) {
    return `${remainingMinutes}m planned`;
  }
  if (remainingMinutes === 0) {
    return `${hours}h planned`;
  }
  return `${hours}h ${remainingMinutes}m planned`;
}

function eventColors(event: CalendarEvent) {
  if (event.category) {
    return taskCategoryColors[event.category];
  }

  if (event.kind === 'Busy') {
    return { background: '#EEF0F4', text: '#586174' };
  }

  return { background: colors.accentLight, text: colors.accent };
}

export function WeeklyCalendar({
  accessToken,
  categoryFilter,
  eventFilter,
  focusDate,
  refreshKey,
  tasks,
}: WeeklyCalendarProps) {
  const { width: windowWidth } = useWindowDimensions();
  const fitsWholeWeek = windowWidth >= 850;
  const dayColumnWidth = fitsWholeWeek
    ? (Math.min(windowWidth, 1100) - 44 - 42) / 7
    : 104;
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [plannedBlocks, setPlannedBlocks] = useState<PlannedBlock[]>([]);
  const [fixedBlocks, setFixedBlocks] = useState<FixedBlock[]>([]);
  const [isCreatingBlock, setIsCreatingBlock] = useState(false);
  const [editingBlock, setEditingBlock] = useState<FixedBlock | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeletingBlock, setIsDeletingBlock] = useState(false);
  const [fixedActionError, setFixedActionError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCalendar = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const [planned, fixed] = await Promise.all([
        getPlannedSchedule(accessToken),
        getFixedBlocks(accessToken),
      ]);
      setPlannedBlocks(planned);
      setFixedBlocks(fixed);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load calendar events.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar, refreshKey]);

  useEffect(() => {
    if (!focusDate) {
      return;
    }

    const date = new Date(focusDate);
    if (!Number.isNaN(date.getTime())) {
      setWeekStart(startOfWeek(date));
    }
  }, [focusDate]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart],
  );
  const eventsByDay = useMemo(() => {
    const events = new Map<string, CalendarEvent[]>();
    const addEvent = (event: CalendarEvent) => {
      const key = dateKey(event.start);
      const dayEvents = events.get(key) ?? [];
      dayEvents.push(event);
      events.set(key, dayEvents);
    };
    const taskById = new Map(tasks.map((task) => [task.task_id, task]));
    const matchesCategory = (task: Task) =>
      categoryFilter === 'all' || task.category === categoryFilter;

    for (const block of plannedBlocks) {
      if (eventFilter === 'fixed') {
        continue;
      }
      const task = taskById.get(block.task_id);
      if (!task || !matchesCategory(task)) {
        continue;
      }
      addEvent({
        id: `planned-${block.planned_block_id}`,
        title: task.title,
        start: new Date(block.start_datetime),
        end: new Date(block.end_datetime),
        kind: 'Scheduled',
        category: task.category,
      });
    }

    for (const block of fixedBlocks) {
      if (eventFilter === 'tasks') {
        continue;
      }
      if (categoryFilter !== 'all' && block.category !== categoryFilter) {
        continue;
      }
      for (const occurrence of getFixedBlockOccurrences(
        block,
        weekStart,
        addDays(weekStart, 7),
      )) {
        addEvent({
          id: `busy-${block.fixed_block_id}-${dateKey(occurrence.start)}`,
          title: block.title,
          start: occurrence.start,
          end: occurrence.end,
          kind: 'Busy',
          category: block.category,
          fixedBlockId: block.fixed_block_id,
        });
      }
    }

    for (const task of tasks) {
      if (eventFilter === 'fixed') {
        continue;
      }
      if (!matchesCategory(task)) {
        continue;
      }
      addEvent({
        id: `due-${task.task_id}`,
        title: task.title,
        start: new Date(task.deadline),
        end: null,
        kind: 'Due',
        category: task.category,
      });
    }

    for (const dayEvents of events.values()) {
      dayEvents.sort((first, second) => first.start.getTime() - second.start.getTime());
    }

    return events;
  }, [categoryFilter, eventFilter, fixedBlocks, plannedBlocks, tasks, weekStart]);

  const handleFixedBlockUpdated = (updatedBlock: FixedBlock) => {
    setFixedBlocks((current) =>
      current.map((block) =>
        block.fixed_block_id === updatedBlock.fixed_block_id
          ? updatedBlock
          : block,
      ),
    );
    setEditingBlock(null);
    setIsConfirmingDelete(false);
    setFixedActionError(null);
  };

  const handleFixedBlockCreated = (createdBlock: FixedBlock) => {
    setFixedBlocks((current) => [...current, createdBlock]);
    setIsCreatingBlock(false);
    setFixedActionError(null);
  };

  const handleDeleteFixedBlock = async () => {
    if (!editingBlock) {
      return;
    }

    setIsDeletingBlock(true);
    setFixedActionError(null);
    try {
      await deleteFixedBlock(editingBlock.fixed_block_id, accessToken);
      setFixedBlocks((current) =>
        current.filter(
          (block) => block.fixed_block_id !== editingBlock.fixed_block_id,
        ),
      );
      setEditingBlock(null);
      setIsConfirmingDelete(false);
    } catch (deleteError) {
      setFixedActionError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Could not delete this fixed schedule.',
      );
    } finally {
      setIsDeletingBlock(false);
    }
  };

  const plannedMinutesByDay = useMemo(() => {
    const minutes = new Map<string, number>();
    const taskById = new Map(tasks.map((task) => [task.task_id, task]));
    if (eventFilter === 'fixed') {
      return minutes;
    }
    for (const block of plannedBlocks) {
      const task = taskById.get(block.task_id);
      if (!task || (categoryFilter !== 'all' && task.category !== categoryFilter)) {
        continue;
      }
      const duration = Math.max(
        0,
        Math.round(
          (new Date(block.end_datetime).getTime() -
            new Date(block.start_datetime).getTime()) /
            60_000,
        ),
      );
      const key = dateKey(block.start_datetime);
      minutes.set(key, (minutes.get(key) ?? 0) + duration);
    }
    return minutes;
  }, [categoryFilter, eventFilter, plannedBlocks, tasks]);

  const currentWeekStart = startOfWeek(new Date());
  const isCurrentWeek = dateKey(weekStart) === dateKey(currentWeekStart);
  const legendKinds: CalendarEvent['kind'][] =
    eventFilter === 'fixed'
      ? ['Busy']
      : eventFilter === 'tasks'
        ? ['Scheduled', 'Due']
        : ['Scheduled', 'Due', 'Busy'];

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Weekly calendar</Text>
          <Text style={styles.subtitle}>
            Tasks appear on their deadline, and the scheduler places work sessions in available time. Categories filter tasks and fixed schedules. Tap a fixed schedule to edit or delete its series.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={isLoading}
          onPress={() => void loadCalendar()}
          style={({ pressed }) => [
            styles.refreshButton,
            (pressed || isLoading) && styles.pressed,
          ]}>
          <Text style={styles.refreshButtonText}>
            {isLoading ? 'Refreshing…' : 'Refresh'}
          </Text>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setFixedActionError(null);
          setIsCreatingBlock(true);
        }}
        style={({ pressed }) => [
          styles.addScheduleButton,
          pressed && styles.pressed,
        ]}>
        <Text style={styles.addScheduleButtonText}>+ Add fixed schedule</Text>
      </Pressable>

      <View style={styles.weekNavigation}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          onPress={() => setWeekStart((current) => addDays(current, -7))}
          style={({ pressed }) => [
            styles.navButton,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.navButtonText}>‹</Text>
        </Pressable>
        <Text style={styles.weekLabel}>{formatWeekRange(weekStart)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next week"
          onPress={() => setWeekStart((current) => addDays(current, 7))}
          style={({ pressed }) => [
            styles.navButton,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.navButtonText}>›</Text>
        </Pressable>
        {!isCurrentWeek ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setWeekStart(currentWeekStart)}
            style={({ pressed }) => [
              styles.todayButton,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.todayButtonText}>This week</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.legend}>
        {legendKinds.map((kind) => {
          const swatch =
            kind === 'Busy'
              ? eventColors({
                  id: 'legend',
                  title: '',
                  start: new Date(),
                  end: null,
                  kind,
                  category: null,
                })
              : { background: colors.accentLight, text: colors.accent };
          return (
            <View key={kind} style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: swatch.background },
                ]}
              />
              <Text style={styles.legendLabel}>{kind}</Text>
            </View>
          );
        })}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {isLoading ? (
        <View style={styles.message}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.messageText}>Loading calendar…</Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          contentContainerStyle={styles.daysGrid}>
          {weekDays.map((day) => {
            const key = dateKey(day);
            const dayEvents = eventsByDay.get(key) ?? [];
            const plannedMinutes = plannedMinutesByDay.get(key) ?? 0;
            return (
              <View
                key={key}
                style={[styles.dayColumn, { width: dayColumnWidth }]}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayLabel}>
                    {day.toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'numeric',
                      day: 'numeric',
                    })}
                  </Text>
                  <Text style={styles.dayLoad}>
                    {plannedMinutes ? formatDuration(plannedMinutes) : ' '}
                  </Text>
                </View>
                <View style={styles.events}>
                  {dayEvents.length === 0 ? (
                    <Text style={styles.emptyDay}>No events</Text>
                  ) : (
                    dayEvents.map((event) => {
                      const eventColor = eventColors(event);
                      const timeLabel = event.end
                        ? `${formatTime(event.start)}–${formatTime(event.end)}`
                        : `Due ${formatTime(event.start)}`;
                        const eventContent = (
                          <>
                            <Text
                              style={[
                                styles.eventKind,
                                { color: eventColor.text },
                              ]}>
                              {event.kind}
                              {event.category ? ` · ${event.category}` : ''}
                            </Text>
                            <Text numberOfLines={2} style={styles.eventTitle}>
                              {event.title}
                            </Text>
                            <Text style={styles.eventTime}>{timeLabel}</Text>
                          </>
                        );
                      if (event.fixedBlockId !== undefined) {
                        return (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Edit ${event.title} fixed schedule series`}
                            key={event.id}
                            onPress={() => {
                              const block = fixedBlocks.find(
                                (item) =>
                                  item.fixed_block_id === event.fixedBlockId,
                              );
                              if (block) {
                                setIsCreatingBlock(false);
                                setEditingBlock(block);
                                setIsConfirmingDelete(false);
                                setFixedActionError(null);
                              }
                            }}
                            style={[
                              styles.event,
                              { backgroundColor: eventColor.background },
                            ]}>
                            {eventContent}
                          </Pressable>
                        );
                      }

                      return (
                        <View
                          key={event.id}
                          style={[
                            styles.event,
                            { backgroundColor: eventColor.background },
                          ]}>
                          {eventContent}
                        </View>
                      );
                    })
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
      <Modal
        animationType="fade"
        onRequestClose={() => {
          setIsCreatingBlock(false);
          setEditingBlock(null);
          setIsConfirmingDelete(false);
        }}
        transparent
        visible={isCreatingBlock || editingBlock !== null}>
        <View style={styles.modalBackdrop}>
          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled">
            <View style={styles.modalPanel}>
              <Text style={styles.modalTitle}>
                {isConfirmingDelete
                  ? 'Delete fixed schedule?'
                  : isCreatingBlock
                    ? 'Add fixed schedule'
                    : 'Edit fixed schedule'}
              </Text>
              <Text style={styles.modalDescription}>
                {isConfirmingDelete
                  ? `This will delete "${editingBlock?.title}" and every occurrence in its series.`
                  : isCreatingBlock
                    ? 'Block off time so task sessions are scheduled around it.'
                    : 'Changes apply to the entire series, including all repeating occurrences.'}
              </Text>
              {fixedActionError ? (
                <Text style={styles.error}>{fixedActionError}</Text>
              ) : null}
              {isCreatingBlock ? (
                <>
                  <FixedScheduleForm
                    accessToken={accessToken}
                    mode="create"
                    onCreated={handleFixedBlockCreated}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setIsCreatingBlock(false)}
                    style={({ pressed }) => [
                      styles.modalCancelButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.modalCancelButtonText}>Cancel</Text>
                  </Pressable>
                </>
              ) : editingBlock && isConfirmingDelete ? (
                <View style={styles.modalActions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isDeletingBlock}
                    onPress={() => setIsConfirmingDelete(false)}
                    style={({ pressed }) => [
                      styles.modalSecondaryButton,
                      (pressed || isDeletingBlock) && styles.pressed,
                    ]}>
                    <Text style={styles.modalSecondaryButtonText}>
                      Keep schedule
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isDeletingBlock}
                    onPress={() => void handleDeleteFixedBlock()}
                    style={({ pressed }) => [
                      styles.modalDeleteButton,
                      (pressed || isDeletingBlock) && styles.pressed,
                    ]}>
                    <Text style={styles.modalDeleteButtonText}>
                      {isDeletingBlock ? 'Deleting…' : 'Delete series'}
                    </Text>
                  </Pressable>
                </View>
              ) : editingBlock ? (
                <>
                  <FixedScheduleForm
                    accessToken={accessToken}
                    block={editingBlock}
                    mode="edit"
                    onCancel={() => setEditingBlock(null)}
                    onUpdated={handleFixedBlockUpdated}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setIsConfirmingDelete(true)}
                    style={({ pressed }) => [
                      styles.modalDeleteButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.modalDeleteButtonText}>
                      Delete schedule
                    </Text>
                  </Pressable>
                </>
              ) : null}
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = {
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    justifyContent: 'space-between' as const,
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700' as const,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  refreshButton: {
    borderRadius: 10,
    backgroundColor: colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  refreshButtonText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  addScheduleButton: {
    alignSelf: 'flex-start' as const,
    minHeight: 40,
    justifyContent: 'center' as const,
    borderRadius: 10,
    backgroundColor: colors.accentLight,
    paddingHorizontal: 12,
  },
  addScheduleButtonText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  weekNavigation: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  navButton: {
    width: 32,
    height: 32,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  navButtonText: {
    color: colors.text,
    fontSize: 20,
    lineHeight: 24,
  },
  weekLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  todayButton: {
    marginLeft: 'auto' as const,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  todayButtonText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  legend: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    color: colors.muted,
    fontSize: 11,
  },
  daysGrid: {
    flexDirection: 'row' as const,
    gap: 7,
  },
  dayColumn: {
    width: 150,
    minHeight: 170,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: 8,
    gap: 8,
  },
  dayHeader: {
    minHeight: 36,
    gap: 4,
  },
  dayLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  dayLoad: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '700' as const,
  },
  events: {
    gap: 6,
  },
  event: {
    borderRadius: 8,
    padding: 7,
    gap: 3,
  },
  eventKind: {
    fontSize: 9,
    fontWeight: '800' as const,
    textTransform: 'uppercase' as const,
  },
  eventTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: '600' as const,
  },
  eventTime: {
    color: colors.muted,
    fontSize: 9,
  },
  emptyDay: {
    color: colors.muted,
    fontSize: 10,
    paddingTop: 6,
    textAlign: 'center' as const,
  },
  message: {
    minHeight: 100,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  messageText: {
    color: colors.muted,
    fontSize: 12,
  },
  error: {
    color: '#B42318',
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center' as const,
    backgroundColor: 'rgba(24, 34, 51, 0.48)',
    padding: 18,
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center' as const,
  },
  modalPanel: {
    width: '100%' as const,
    maxWidth: 520,
    alignSelf: 'center' as const,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700' as const,
  },
  modalDescription: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  modalActions: {
    flexDirection: 'row' as const,
    gap: 8,
  },
  modalSecondaryButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalSecondaryButtonText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  modalCancelButton: {
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelButtonText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  modalDeleteButton: {
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#B42318',
    paddingHorizontal: 14,
  },
  modalDeleteButtonText: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '700' as const,
  },
  pressed: {
    opacity: 0.72,
  },
};
