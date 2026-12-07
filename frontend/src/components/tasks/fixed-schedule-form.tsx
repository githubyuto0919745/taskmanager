import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import {
  DateInput,
  DateTimeInput,
  dateInputHint,
  dateTimeInputHint,
  isCompleteDate,
  isCompleteDateTime,
} from '@/components/date-time-input';
import { CategoryPicker } from '@/components/category-picker';
import { fixedScheduleFormStyles as styles } from '@/components/tasks/fixed-schedule-form.styles';
import { taskFormStyles } from '@/components/tasks/task-form.styles';
import {
  createFixedBlock,
  updateFixedBlock,
  type FixedBlock,
  type RepeatFrequency,
} from '@/lib/fixed-blocks';
import { type TaskCategory } from '@/lib/tasks';
import { taskColors } from '@/constants/task-theme';

type FixedScheduleFormProps =
  | {
      accessToken: string;
      mode: 'create';
      onCreated: (block: FixedBlock) => void;
    }
  | {
      accessToken: string;
      block: FixedBlock;
      mode: 'edit';
      onCancel: () => void;
      onUpdated: (block: FixedBlock) => void;
    };

const repeatOptions: { value: RepeatFrequency; label: string }[] = [
  { value: 'none', label: 'Once' },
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

function toDateTimeInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16);
  }

  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function FixedScheduleForm({
  ...props
}: FixedScheduleFormProps) {
  const [title, setTitle] = useState(
    props.mode === 'edit' ? props.block.title : '',
  );
  const [category, setCategory] = useState<TaskCategory>(
    props.mode === 'edit' ? props.block.category : 'Other',
  );
  const [startDateTime, setStartDateTime] = useState(
    props.mode === 'edit'
      ? toDateTimeInput(props.block.start_datetime)
      : '',
  );
  const [endDateTime, setEndDateTime] = useState(
    props.mode === 'edit' ? toDateTimeInput(props.block.end_datetime) : '',
  );
  const [repeatFrequency, setRepeatFrequency] =
    useState<RepeatFrequency>(
      props.mode === 'edit' ? props.block.repeat_frequency : 'none',
    );
  const [repeatDays, setRepeatDays] = useState<number[]>(
    props.mode === 'edit' ? props.block.repeat_days : [],
  );
  const [repeatUntil, setRepeatUntil] = useState(
    props.mode === 'edit' ? props.block.repeat_until ?? '' : '',
  );
  const [isRepeatEndEnabled, setIsRepeatEndEnabled] = useState(
    props.mode === 'edit' && Boolean(props.block.repeat_until),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    setMessage(null);

    if (!title.trim()) {
      setError('Enter a schedule title.');
      return;
    }
    if (!isCompleteDateTime(startDateTime)) {
      setError('Enter a valid start date and time.');
      return;
    }
    if (!isCompleteDateTime(endDateTime)) {
      setError('Enter a valid end date and time.');
      return;
    }
    if (new Date(endDateTime) <= new Date(startDateTime)) {
      setError('The end time must be after the start time.');
      return;
    }
    if (
      repeatFrequency !== 'none' &&
      endDateTime.slice(0, 10) !== startDateTime.slice(0, 10)
    ) {
      setError(
        'For a repeating schedule, start and end must be on the same date. Use the last repeat date to end the series.',
      );
      return;
    }
    if (repeatFrequency === 'weekly' && repeatDays.length === 0) {
      setError('Choose at least one weekday for a weekly schedule.');
      return;
    }
    if (
      repeatFrequency !== 'none' &&
      isRepeatEndEnabled &&
      !isCompleteDate(repeatUntil)
    ) {
      setError('Choose a last repeat date or remove the end date.');
      return;
    }
    if (
      repeatUntil &&
      (!isCompleteDate(repeatUntil) ||
        repeatUntil < startDateTime.slice(0, 10))
    ) {
      setError('Repeat until must be a valid date on or after the start date.');
      return;
    }

    setIsSaving(true);
    try {
      const blockInput = {
        title: title.trim(),
        category,
        start_datetime: startDateTime,
        end_datetime: endDateTime,
        repeat_frequency: repeatFrequency,
        repeat_days: repeatFrequency === 'weekly' ? repeatDays : [],
        repeat_until: repeatFrequency === 'none' || !repeatUntil
          ? null
          : repeatUntil,
      };

      if (props.mode === 'edit') {
        props.onUpdated(
          await updateFixedBlock(
            props.block.fixed_block_id,
            props.accessToken,
            blockInput,
          ),
        );
      } else {
        const createdBlock = await createFixedBlock(
          props.accessToken,
          blockInput,
        );
        props.onCreated(createdBlock);
        setTitle('');
        setCategory('Other');
        setStartDateTime('');
        setEndDateTime('');
        setRepeatFrequency('none');
        setRepeatDays([]);
        setRepeatUntil('');
        setIsRepeatEndEnabled(false);
        setMessage('Schedule added to your calendar.');
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save this schedule.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.form}>
      <View>
        <Text style={taskFormStyles.fieldLabel}>Schedule name</Text>
        <TextInput
          accessibilityLabel="Schedule name"
          maxLength={200}
          onChangeText={setTitle}
          placeholder="Class, work, appointment"
          placeholderTextColor={taskColors.placeholder}
          style={taskFormStyles.input}
          value={title}
        />
      </View>

      <CategoryPicker onChange={setCategory} value={category} />

      <View>
        <Text style={taskFormStyles.fieldLabel}>Starts</Text>
        <DateTimeInput
          accessibilityLabel="Schedule start"
          onChangeText={setStartDateTime}
          placeholder="2026-12-10T09:00"
          value={startDateTime}
        />
      </View>

      <View>
        <Text style={taskFormStyles.fieldLabel}>Ends</Text>
        <DateTimeInput
          accessibilityLabel="Schedule end"
          onChangeText={setEndDateTime}
          placeholder="2026-12-10T10:00"
          value={endDateTime}
        />
        <Text style={taskFormStyles.inputHint}>{dateTimeInputHint}</Text>
      </View>

      <View>
        <Text style={taskFormStyles.fieldLabel}>Repeat</Text>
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
                  if (option.value !== 'weekly') {
                    setRepeatDays([]);
                  } else if (repeatDays.length === 0 && isCompleteDateTime(startDateTime)) {
                    const weekday = new Date(startDateTime).getDay();
                    setRepeatDays([weekday === 0 ? 7 : weekday]);
                  }
                  if (option.value === 'none') {
                    setRepeatUntil('');
                    setIsRepeatEndEnabled(false);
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
      </View>

      {repeatFrequency !== 'none' ? (
        <View style={styles.repeatEnd}>
          {isRepeatEndEnabled ? (
            <>
              <Text style={taskFormStyles.fieldLabel}>Last repeat date</Text>
              <DateInput
                accessibilityLabel="Last repeat date"
                onChangeText={setRepeatUntil}
                value={repeatUntil}
              />
              <Text style={styles.hint}>
                The schedule repeats through this date. Leave it unset for no
                end date. {dateInputHint}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setIsRepeatEndEnabled(false);
                  setRepeatUntil('');
                }}>
                <Text style={styles.endDateToggle}>Remove end date</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => setIsRepeatEndEnabled(true)}>
              <Text style={styles.endDateToggle}>
                + Set an end date (optional)
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}

      {error ? <Text style={taskFormStyles.error}>{error}</Text> : null}
      {message ? <Text style={taskFormStyles.success}>{message}</Text> : null}

      <Pressable
        accessibilityRole="button"
        disabled={isSaving}
        onPress={() => void handleSave()}
        style={({ pressed }) => [
          taskFormStyles.button,
          (pressed || isSaving) && taskFormStyles.pressed,
        ]}>
        <Text style={taskFormStyles.buttonText}>
          {isSaving
            ? 'Saving…'
            : props.mode === 'edit'
              ? 'Save changes'
              : 'Add schedule'}
        </Text>
      </Pressable>
      {props.mode === 'edit' ? (
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={props.onCancel}
          style={({ pressed }) => [
            taskFormStyles.cancelButton,
            (pressed || isSaving) && taskFormStyles.pressed,
          ]}>
          <Text style={taskFormStyles.cancelButtonText}>Cancel</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
