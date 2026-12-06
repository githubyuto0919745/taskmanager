import { createElement, type CSSProperties } from 'react';
import { Platform, StyleSheet, TextInput } from 'react-native';

import { taskColors } from '@/constants/task-theme';

export const dateTimeInputHint =
  Platform.OS === 'web'
    ? 'Choose with the calendar and time controls, or type a date and time.'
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

const webRowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 10,
  width: '100%',
};

const webFieldStyle: CSSProperties = {
  display: 'flex',
  flex: '1 1 130px',
  flexDirection: 'column',
  gap: 5,
  minWidth: 0,
};

const webLabelStyle: CSSProperties = {
  color: taskColors.muted,
  fontSize: 12,
  fontWeight: 600,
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
    const [date = '', time = ''] = value.split('T', 2);
    const updateDateTime = (nextDate: string, nextTime: string) => {
      onChangeText(nextDate || nextTime ? `${nextDate}T${nextTime}` : '');
    };

    return createElement(
      'div',
      { style: webRowStyle },
      createElement(
        'label',
        { style: webFieldStyle },
        createElement('span', { style: webLabelStyle }, 'Date'),
        createElement('input', {
          type: 'date',
          'aria-label': `${accessibilityLabel} date`,
          onChange: (event) =>
            updateDateTime(event.currentTarget.value, time),
          style: webInputStyle,
          value: date,
        }),
      ),
      createElement(
        'label',
        { style: webFieldStyle },
        createElement('span', { style: webLabelStyle }, 'Time'),
        createElement('input', {
          type: 'time',
          'aria-label': `${accessibilityLabel} time`,
          onChange: (event) =>
            updateDateTime(date, event.currentTarget.value),
          style: webInputStyle,
          value: time,
        }),
      ),
    );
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
