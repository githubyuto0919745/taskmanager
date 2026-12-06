import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DateTimeInput,
  dateTimeInputHint,
  isCompleteDateTime,
} from '@/components/date-time-input';
import { taskColors as colors } from '@/constants/task-theme';
import { useAuth } from '@/lib/auth-context';
import {
  acceptScheduleSuggestion,
  generateSchedule,
  getPlannedSchedule,
  type PlannedBlock,
  type ScheduleSuggestion,
  type UnscheduledTask,
} from '@/lib/schedule';

function formatLocalDateTime(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function createDefaultWindow() {
  const start = new Date();
  start.setSeconds(0, 0);
  start.setMinutes(start.getMinutes() + (30 - (start.getMinutes() % 30)));

  if (start.getHours() < 9) {
    start.setHours(9, 0, 0, 0);
  }

  let end = new Date(start);
  end.setHours(17, 0, 0, 0);
  if (end <= start) {
    start.setDate(start.getDate() + 1);
    start.setHours(9, 0, 0, 0);
    end = new Date(start);
    end.setHours(17, 0, 0, 0);
  }

  return {
    start: formatLocalDateTime(start),
    end: formatLocalDateTime(end),
  };
}

function formatDateTime(value: string) {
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

type SchedulePlannerProps = {
  onScheduleUpdated?: () => void;
};

export function SchedulePlanner({ onScheduleUpdated }: SchedulePlannerProps) {
  const { session } = useAuth();
  const [defaultWindow] = useState(createDefaultWindow);
  const [plannedBlocks, setPlannedBlocks] = useState<PlannedBlock[]>([]);
  const [suggestions, setSuggestions] = useState<ScheduleSuggestion[]>([]);
  const [unscheduledTasks, setUnscheduledTasks] = useState<UnscheduledTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [acceptingTaskId, setAcceptingTaskId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [startInput, setStartInput] = useState(defaultWindow.start);
  const [endInput, setEndInput] = useState(defaultWindow.end);
  const loadScheduleData = useCallback(async (refresh = false) => {
    if (!session) {
      return;
    }

    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      setPlannedBlocks(await getPlannedSchedule(session.access_token));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load your accepted schedule.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session) {
      return;
    }

    const accessToken = session.access_token;
    let isActive = true;
    async function loadInitialPlan() {
      try {
        const blocks = await getPlannedSchedule(accessToken);
        if (isActive) {
          setPlannedBlocks(blocks);
        }
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Could not load your accepted schedule.',
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialPlan();
    return () => {
      isActive = false;
    };
  }, [session]);

  const handleGenerate = async () => {
    setError(null);
    setActionError(null);

    if (!session) {
      return;
    }
    if (!isCompleteDateTime(startInput)) {
      setActionError('Enter a valid start time, such as 2026-12-10T09:00.');
      return;
    }
    if (!isCompleteDateTime(endInput)) {
      setActionError('Enter a valid end time, such as 2026-12-10T17:00.');
      return;
    }
    if (new Date(endInput) <= new Date(startInput)) {
      setActionError('The end time must be after the start time.');
      return;
    }

    setIsGenerating(true);
    try {
      const preview = await generateSchedule(
        session.access_token,
        startInput,
        endInput,
      );
      setSuggestions(preview.scheduled);
      setUnscheduledTasks(preview.unscheduled);
    } catch (generateError) {
      setError(
        generateError instanceof Error
          ? generateError.message
          : 'Could not generate a schedule.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAccept = async (suggestion: ScheduleSuggestion) => {
    if (!session) {
      return;
    }

    setActionError(null);
    setAcceptingTaskId(suggestion.task_id);
    try {
      await acceptScheduleSuggestion(session.access_token, suggestion);
      await loadScheduleData();
      setSuggestions((current) =>
        current.filter((item) => item.task_id !== suggestion.task_id),
      );
      setUnscheduledTasks((current) =>
        current.filter((item) => item.task_id !== suggestion.task_id),
      );
      onScheduleUpdated?.();
    } catch (acceptError) {
      setActionError(
        acceptError instanceof Error
          ? acceptError.message
          : 'Could not accept this schedule suggestion.',
      );
    } finally {
      setAcceptingTaskId(null);
    }
  };

  if (!session) {
    return null;
  }

  const content = (
    <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>TASK MANAGER</Text>
            <Text style={styles.title}>Plan task time</Text>
            <Text style={styles.subtitle}>
              Review suggested work times for your tasks and accept the ones that fit.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={isLoading || isRefreshing}
            onPress={() => void loadScheduleData(true)}
            style={({ pressed }) => [
              styles.refreshButton,
              (pressed || isLoading || isRefreshing) && styles.pressed,
            ]}>
            <Text style={styles.refreshButtonText}>
              {isRefreshing ? 'Refreshing…' : 'Refresh'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Find task times</Text>
          <Text style={styles.hint}>
            Choose the dates to search. Repeating schedules are kept free automatically.
          </Text>
          <View style={styles.timeFields}>
            <View style={styles.timeField}>
              <Text style={styles.label}>Start</Text>
              <DateTimeInput
                accessibilityLabel="Schedule start time"
                onChangeText={setStartInput}
                placeholder="2026-12-10T09:00"
                value={startInput}
              />
            </View>
            <View style={styles.timeField}>
              <Text style={styles.label}>End</Text>
              <DateTimeInput
                accessibilityLabel="Schedule end time"
                onChangeText={setEndInput}
                placeholder="2026-12-10T17:00"
                value={endInput}
              />
            </View>
          </View>
          <Text style={styles.hint}>{dateTimeInputHint}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={isGenerating}
            onPress={() => void handleGenerate()}
            style={({ pressed }) => [
              styles.primaryButton,
              (pressed || isGenerating) && styles.pressed,
            ]}>
            <Text style={styles.primaryButtonText}>
              {isGenerating ? 'Finding task slots…' : 'Suggest task slots'}
            </Text>
          </Pressable>
        </View>

        {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Accepted task slots</Text>
          <Text style={styles.count}>{plannedBlocks.length}</Text>
        </View>
        {isLoading ? (
          <View style={styles.messageCard}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.messageText}>Loading your schedule…</Text>
          </View>
        ) : plannedBlocks.length === 0 ? (
          <View style={styles.messageCard}>
            <Text style={styles.messageText}>No accepted task slots yet.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {plannedBlocks.map((block) => (
              <View key={block.planned_block_id} style={styles.itemCard}>
                <Text style={styles.itemTitle}>{block.title}</Text>
                <Text style={styles.itemTime}>
                  {formatDateTime(block.start_datetime)} – {formatDateTime(block.end_datetime)}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Suggested task slots</Text>
          <Text style={styles.count}>{suggestions.length}</Text>
        </View>
        {suggestions.length === 0 ? (
          <View style={styles.messageCard}>
            <Text style={styles.messageText}>Generate a schedule to see suggested task slots.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {suggestions.map((suggestion) => (
              <View key={suggestion.task_id} style={styles.itemCard}>
                <Text style={styles.itemTitle}>{suggestion.title}</Text>
                <Text style={styles.itemTime}>
                  {formatDateTime(suggestion.start_datetime)} – {formatDateTime(suggestion.end_datetime)}
                </Text>
                <Text style={styles.itemHint}>
                  {suggestion.estimated_duration_minutes} min · Priority {suggestion.priority}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={acceptingTaskId !== null}
                  onPress={() => void handleAccept(suggestion)}
                  style={({ pressed }) => [
                    styles.acceptButton,
                    (pressed || acceptingTaskId !== null) && styles.pressed,
                  ]}>
                  <Text style={styles.acceptButtonText}>
                    {acceptingTaskId === suggestion.task_id ? 'Accepting…' : 'Accept slot'}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {unscheduledTasks.length > 0 ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Could not schedule</Text>
              <Text style={styles.count}>{unscheduledTasks.length}</Text>
            </View>
            <View style={styles.list}>
              {unscheduledTasks.map((task) => (
                <View key={task.task_id} style={styles.unscheduledCard}>
                  <Text style={styles.itemTitle}>{task.title}</Text>
                  <Text style={styles.itemHint}>{task.reason}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}
    </View>
  );

  return content;
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerCopy: {
    flex: 1,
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
    lineHeight: 20,
    marginTop: 6,
  },
  refreshButton: {
    minHeight: 40,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.accentLight,
  },
  refreshButtonText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '700',
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: -8,
  },
  timeFields: {
    flexDirection: 'row',
    gap: 12,
  },
  timeField: {
    flex: 1,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 9,
    color: colors.text,
    backgroundColor: colors.surface,
    fontSize: 14,
  },
  primaryButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: 13,
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  count: {
    color: colors.muted,
    fontSize: 13,
  },
  list: {
    gap: 10,
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
  unscheduledCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  itemTime: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  itemHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  acceptButton: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    backgroundColor: colors.greenLight,
    paddingHorizontal: 13,
    paddingVertical: 9,
    marginTop: 4,
  },
  acceptButtonText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '700',
  },
  messageCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 10,
  },
  messageText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  error: {
    color: '#B42318',
    fontSize: 13,
  },
});
