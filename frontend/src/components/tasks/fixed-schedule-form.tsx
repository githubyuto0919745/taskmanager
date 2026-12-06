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
import { fixedScheduleFormStyles as styles } from '@/components/tasks/fixed-schedule-form.styles';
import { taskFormStyles } from '@/components/tasks/task-form.styles';
import {
  createFixedBlock,
  type FixedBlock,
  type RepeatFrequency,
} from '@/lib/fixed-blocks';
import { taskColors } from '@/constants/task-theme';

type FixedScheduleFormProps = {
  accessToken: string;
  onCreated: (block: FixedBlock) => void;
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

export function FixedScheduleForm({
  accessToken,
  onCreated,
}: FixedScheduleFormProps) {
  const [title, setTitle] = useState('');
  const [startDateTime, setStartDateTime] = useState('');
  const [endDateTime, setEndDateTime] = useState('');
  const [repeatFrequency, setRepeatFrequency] =
    useState<RepeatFrequency>('none');
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [repeatUntil, setRepeatUntil] = useState('');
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
    if (repeatFrequency === 'weekly' && repeatDays.length === 0) {
      setError('Choose at least one weekday for a weekly schedule.');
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
      const createdBlock = await createFixedBlock(accessToken, {
        title: title.trim(),
        start_datetime: startDateTime,
        end_datetime: endDateTime,
        repeat_frequency: repeatFrequency,
        repeat_days: repeatFrequency === 'weekly' ? repeatDays : [],
        repeat_until: repeatFrequency === 'none' || !repeatUntil
          ? null
          : repeatUntil,
      });
      onCreated(createdBlock);
      setTitle('');
      setStartDateTime('');
      setEndDateTime('');
      setRepeatFrequency('none');
      setRepeatDays([]);
      setRepeatUntil('');
      setMessage('Schedule added to your calendar.');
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
        <View>
          <Text style={taskFormStyles.fieldLabel}>Repeat until (optional)</Text>
          <DateInput
            accessibilityLabel="Repeat until date"
            onChangeText={setRepeatUntil}
            value={repeatUntil}
          />
          <Text style={styles.hint}>
            {repeatFrequency === 'weekly'
              ? 'Choose one or more days to repeat each week.'
              : 'Leave blank to repeat daily without an end date.'}{' '}
            {dateInputHint}
          </Text>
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
          {isSaving ? 'Saving…' : 'Add schedule'}
        </Text>
      </Pressable>
    </View>
  );
}
