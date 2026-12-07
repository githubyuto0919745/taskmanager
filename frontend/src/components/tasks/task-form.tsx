import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import {
  DateInput,
  DateTimeInput,
  dateTimeInputHint,
  isCompleteDate,
  isCompleteDateTime,
} from '@/components/date-time-input';
import { CategoryPicker } from '@/components/category-picker';
import { type TaskSuggestionPrefill } from '@/lib/ai-task-suggestions';
import {
  createTask,
  updateTask,
  type Task,
  type TaskCategory,
  type TaskRepeatFrequency,
} from '@/lib/tasks';
import { taskFormStyles as styles } from '@/components/tasks/task-form.styles';
import { taskColors } from '@/constants/task-theme';

const priorityLabels: Record<Task['priority'], string> = {
  1: 'High priority',
  2: 'Medium priority',
  3: 'Low priority',
};

const repeatOptions: { value: TaskRepeatFrequency; label: string }[] = [
  { value: 'none', label: 'No repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
];

const weekdays = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 7, label: 'Sun' },
];

type TaskFormProps = {
  accessToken: string;
} & (
  | {
      mode: 'create';
      embedded?: boolean;
      prefill?: TaskSuggestionPrefill | null;
      onTaskCreated: (task: Task) => void;
    }
  | {
      mode: 'edit';
      task: Task;
      onTaskUpdated: (task: Task) => void;
      onCancel: () => void;
    }
);

function toDeadlineInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16);
  }

  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function TaskForm(props: TaskFormProps) {
  const taskBeingEdited = props.mode === 'edit' ? props.task : null;
  const taskSuggestion =
    props.mode === 'create' ? props.prefill ?? null : null;
  const isEmbedded = props.mode === 'create' && props.embedded === true;
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(
    taskSuggestion
      ? 'Review the suggested details, then add the task when ready.'
      : null,
  );
  const [titleInput, setTitleInput] = useState(
    taskBeingEdited?.title ?? taskSuggestion?.title ?? '',
  );
  const [descriptionInput, setDescriptionInput] = useState(
    taskBeingEdited?.description ?? taskSuggestion?.description ?? '',
  );
  const [categoryInput, setCategoryInput] = useState<TaskCategory>(
    taskBeingEdited?.category ?? 'Other',
  );
  const [priorityInput, setPriorityInput] = useState<Task['priority']>(
    taskBeingEdited?.priority ?? taskSuggestion?.priority ?? 2,
  );
  const [deadlineInput, setDeadlineInput] = useState(
    taskBeingEdited
      ? toDeadlineInput(taskBeingEdited.deadline)
      : taskSuggestion
        ? toDeadlineInput(taskSuggestion.deadline)
        : '',
  );
  const [durationInput, setDurationInput] = useState(
    taskBeingEdited
      ? String(taskBeingEdited.estimated_duration_minutes)
      : taskSuggestion
        ? String(taskSuggestion.estimated_duration_minutes)
        : '',
  );
  const [repeatFrequency, setRepeatFrequency] =
    useState<TaskRepeatFrequency>('none');
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [repeatUntil, setRepeatUntil] = useState(
    taskSuggestion?.target_deadline ?? '',
  );
  const [isRepeatEndEnabled, setIsRepeatEndEnabled] = useState(
    taskSuggestion !== null,
  );

  const handleSaveTask = async () => {
    setFormError(null);
    setFormMessage(null);

    const duration = Number(durationInput);
    if (!titleInput.trim()) {
      setFormError('Enter a task title.');
      return;
    }
    if (!isCompleteDateTime(deadlineInput)) {
      setFormError('Enter a valid deadline, such as 2026-12-10T17:00.');
      return;
    }
    if (!Number.isInteger(duration) || duration <= 0) {
      setFormError('Estimated duration must be a positive number of minutes.');
      return;
    }
    if (
      props.mode === 'create' &&
      repeatFrequency === 'weekly' &&
      repeatDays.length === 0
    ) {
      setFormError('Choose at least one weekday for a weekly task.');
      return;
    }
    if (
      props.mode === 'create' &&
      repeatFrequency !== 'none' &&
      isRepeatEndEnabled &&
      (!isCompleteDate(repeatUntil) ||
        repeatUntil < deadlineInput.slice(0, 10))
    ) {
      setFormError('Choose a last repeat date on or after the first deadline.');
      return;
    }

    setIsSaving(true);
    try {
      const taskInput = {
        title: titleInput.trim(),
        description: descriptionInput.trim() || null,
        category: categoryInput,
        priority: priorityInput,
        deadline: deadlineInput.trim(),
        estimated_duration_minutes: duration,
      };

      if (props.mode === 'edit') {
        const updatedTask = await updateTask(
          props.task.task_id,
          props.accessToken,
          taskInput,
        );
        props.onTaskUpdated(updatedTask);
      } else {
        const createdTask = await createTask(props.accessToken, {
          ...taskInput,
          status: 'todo',
          repeat_frequency: repeatFrequency,
          repeat_days: repeatFrequency === 'weekly' ? repeatDays : [],
          repeat_until:
            repeatFrequency !== 'none' && isRepeatEndEnabled
              ? repeatUntil
              : null,
        });
        props.onTaskCreated(createdTask);
        setTitleInput('');
        setDescriptionInput('');
        setCategoryInput('Other');
        setDeadlineInput('');
        setDurationInput('');
        setRepeatFrequency('none');
        setRepeatDays([]);
        setRepeatUntil('');
        setIsRepeatEndEnabled(false);
        setFormMessage('Task added to your list.');
      }
    } catch (saveError) {
      setFormError(
        saveError instanceof Error
          ? saveError.message
          : `Something went wrong while ${props.mode === 'edit' ? 'updating' : 'creating'} the task.`,
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={isEmbedded ? styles.embeddedForm : styles.card}>
      {!isEmbedded ? (
        <>
          <Text style={styles.title}>
            {props.mode === 'edit'
              ? 'Edit task'
              : taskSuggestion
                ? 'Review suggested task'
                : 'Add a task'}
          </Text>
          <Text style={styles.description}>
            {props.mode === 'edit'
              ? 'Update the details and save your changes.'
              : taskSuggestion
                ? 'Review this AI draft. It will only be saved when you add it.'
                : 'Add a task manually, or choose an AI idea above to review.'}
          </Text>
        </>
      ) : null}

      <View>
        <Text style={styles.fieldLabel}>Task title</Text>
        <TextInput
          accessibilityLabel="Task title"
          maxLength={200}
          onChangeText={setTitleInput}
          placeholder="What do you need to do?"
          placeholderTextColor={taskColors.placeholder}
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
          placeholderTextColor={taskColors.placeholder}
          style={[styles.input, styles.descriptionInput]}
          textAlignVertical="top"
          value={descriptionInput}
        />
      </View>

      <CategoryPicker onChange={setCategoryInput} value={categoryInput} />

      <View>
        <Text style={styles.fieldLabel}>Deadline</Text>
        <DateTimeInput
          accessibilityLabel="Deadline"
          onChangeText={(value) => {
            setDeadlineInput(value);
            if (
              repeatFrequency === 'weekly' &&
              repeatDays.length === 0 &&
              isCompleteDateTime(value)
            ) {
              const weekday = new Date(value).getDay();
              setRepeatDays([weekday === 0 ? 7 : weekday]);
            }
          }}
          placeholder="2026-12-10T17:00"
          value={deadlineInput}
        />
        <Text style={styles.inputHint}>{dateTimeInputHint}</Text>
      </View>

      {props.mode === 'create' ? (
        <View>
          <Text style={styles.fieldLabel}>Repeat</Text>
          <View style={styles.repeatOptions}>
            {repeatOptions.map((option) => {
              const selected = repeatFrequency === option.value;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  key={option.value}
                  onPress={() => {
                    setRepeatFrequency(option.value);
                    setFormError(null);
                    if (option.value === 'none') {
                      setRepeatDays([]);
                      setRepeatUntil('');
                      setIsRepeatEndEnabled(false);
                    } else if (
                      option.value === 'weekly' &&
                      repeatDays.length === 0 &&
                      isCompleteDateTime(deadlineInput)
                    ) {
                      const weekday = new Date(deadlineInput).getDay();
                      setRepeatDays([weekday === 0 ? 7 : weekday]);
                    }
                  }}
                  style={[
                    styles.repeatOption,
                    selected && styles.repeatOptionSelected,
                  ]}>
                  <Text
                    style={[
                      styles.repeatOptionText,
                      selected && styles.repeatOptionTextSelected,
                    ]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {repeatFrequency === 'weekly' ? (
            <View style={styles.repeatDays}>
              {weekdays.map((weekday) => {
                const selected = repeatDays.includes(weekday.value);
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={weekday.value}
                    onPress={() =>
                      setRepeatDays((current) =>
                        selected
                          ? current.filter((day) => day !== weekday.value)
                          : [...current, weekday.value].sort(),
                      )
                    }
                    style={[
                      styles.repeatDay,
                      selected && styles.repeatDaySelected,
                    ]}>
                    <Text
                      style={[
                        styles.repeatDayText,
                        selected && styles.repeatDayTextSelected,
                      ]}>
                      {weekday.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {repeatFrequency !== 'none' ? (
            <Text style={styles.inputHint}>
              The reviewed task details repeat; each date is tracked
              separately.
            </Text>
          ) : null}
          {repeatFrequency !== 'none' ? (
            <View style={styles.repeatEnd}>
              {isRepeatEndEnabled ? (
                <>
                  <Text style={styles.fieldLabel}>Last repeat date</Text>
                  <DateInput
                    accessibilityLabel="Last repeat date"
                    onChangeText={setRepeatUntil}
                    value={repeatUntil}
                  />
                  <Text style={styles.inputHint}>
                    {taskSuggestion
                      ? 'Defaults to the AI goal deadline. Change it if needed.'
                      : 'The task repeats through this date. Leave it unset for no end date.'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setIsRepeatEndEnabled(false);
                      setRepeatUntil('');
                    }}>
                    <Text style={styles.repeatEndToggle}>Remove end date</Text>
                  </Pressable>
                </>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setIsRepeatEndEnabled(true)}>
                  <Text style={styles.repeatEndToggle}>
                    + Set an end date (optional)
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}
        </View>
      ) : props.task.task_series_id !== null ? (
        <Text style={styles.inputHint}>
          This is one occurrence. Editing it won’t change future repeats.
        </Text>
      ) : null}

      <View>
        <Text style={styles.fieldLabel}>Estimated minutes</Text>
        <TextInput
          accessibilityLabel="Estimated duration in minutes"
          keyboardType="number-pad"
          onChangeText={setDurationInput}
          placeholder="e.g. 45"
          placeholderTextColor={taskColors.placeholder}
          style={styles.input}
          value={durationInput}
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

      {formError ? <Text style={styles.error}>{formError}</Text> : null}
      {formMessage ? <Text style={styles.success}>{formMessage}</Text> : null}

      <Pressable
        accessibilityRole="button"
        disabled={isSaving}
        onPress={() => void handleSaveTask()}
        style={({ pressed }) => [
          styles.button,
          (pressed || isSaving) && styles.pressed,
        ]}>
        <Text style={styles.buttonText}>
          {isSaving
            ? 'Saving…'
            : props.mode === 'edit'
              ? 'Save changes'
              : 'Add task'}
        </Text>
      </Pressable>
      {props.mode === 'edit' ? (
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={props.onCancel}
          style={({ pressed }) => [
            styles.cancelButton,
            (pressed || isSaving) && styles.pressed,
          ]}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
