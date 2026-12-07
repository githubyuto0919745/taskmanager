import { createElement, type CSSProperties } from 'react';
import { Platform, StyleSheet, TextInput } from 'react-native';

import { taskColors } from '@/constants/task-theme';

export const dateTimeInputHint =
  Platform.OS === 'web'
    ? 'Choose a date and time; the picker closes after you select.'
    : 'Enter as YYYY-MM-DDTHH:MM.';

export const dateInputHint =
  Platform.OS === 'web'
    ? 'Choose a date or leave it blank for no end date.'
    : 'Enter as YYYY-MM-DD, or leave blank for no end date.';

type DateTimeInputProps = {
  accessibilityLabel: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  value: string;
};

type DateInputProps = {
  accessibilityLabel: string;
  onChangeText: (value: string) => void;
  value: string;
};

const webInputStyle: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  minHeight: 44,
  border: `1px solid ${taskColors.border}`,
  borderRadius: 12,
  padding: '9px 10px',
  color: taskColors.text,
  backgroundColor: taskColors.surface,
  fontSize: 14,
  fontFamily: 'inherit',
};

const nativeStyles = StyleSheet.create({
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: taskColors.border,
    paddingHorizontal: 10,
    paddingVertical: 9,
    color: taskColors.text,
    backgroundColor: taskColors.surface,
    fontSize: 14,
  },
});

export function isCompleteDateTime(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

export function isCompleteDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }

  const [, yearText, monthText, dayText] = match;
  const date = new Date(Number(yearText), Number(monthText) - 1, Number(dayText));
  return (
    date.getFullYear() === Number(yearText) &&
    date.getMonth() === Number(monthText) - 1 &&
    date.getDate() === Number(dayText)
  );
}

export function DateInput({
  accessibilityLabel,
  onChangeText,
  value,
}: DateInputProps) {
  if (Platform.OS === 'web') {
    return createElement('input', {
      type: 'date',
      'aria-label': accessibilityLabel,
      onChange: (event) => onChangeText(event.currentTarget.value),
      style: webInputStyle,
      value,
    });
  }

  return (
    <TextInput
      accessibilityLabel={accessibilityLabel}
      onChangeText={onChangeText}
      placeholder="YYYY-MM-DD"
      placeholderTextColor={taskColors.placeholder}
      style={nativeStyles.input}
      value={value}
    />
  );
}

export function DateTimeInput({
  accessibilityLabel,
  onChangeText,
  placeholder,
  value,
}: DateTimeInputProps) {
  if (Platform.OS === 'web') {
    return createElement('input', {
      type: 'datetime-local',
      'aria-label': accessibilityLabel,
      onChange: (event) => onChangeText(event.currentTarget.value),
      style: webInputStyle,
      value,
    });
  }

  return (
    <TextInput
      accessibilityLabel={accessibilityLabel}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={taskColors.placeholder}
      style={nativeStyles.input}
      value={value}
    />
  );
}
