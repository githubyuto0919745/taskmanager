import { createElement, useState, type CSSProperties } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { taskColors } from '@/constants/task-theme';

export const dateTimeInputHint =
  Platform.OS === 'web'
    ? 'Choose a date and time, then select Done.'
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

const webStyles = StyleSheet.create({
  picker: {
    gap: 8,
  },
  trigger: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    borderColor: taskColors.border,
    borderRadius: 14,
    backgroundColor: taskColors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  triggerPressed: {
    borderColor: taskColors.accent,
    backgroundColor: taskColors.accentLight,
  },
  triggerCopy: {
    flex: 1,
    gap: 3,
  },
  triggerEyebrow: {
    color: taskColors.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  triggerDate: {
    color: taskColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  triggerTime: {
    color: taskColors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  triggerChevron: {
    color: taskColors.muted,
    fontSize: 18,
    fontWeight: '700',
  },
  panel: {
    gap: 12,
    borderWidth: 1,
    borderColor: taskColors.border,
    borderRadius: 16,
    backgroundColor: taskColors.surface,
    padding: 14,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  panelTitle: {
    color: taskColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  monthControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthLabel: {
    minWidth: 116,
    color: taskColors.text,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  monthButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: taskColors.background,
  },
  monthButtonText: {
    color: taskColors.muted,
    fontSize: 18,
    fontWeight: '700',
  },
  calendar: {
    gap: 3,
  },
  calendarRow: {
    flexDirection: 'row',
    gap: 3,
  },
  weekday: {
    flex: 1,
    color: taskColors.muted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 6,
  },
  day: {
    flex: 1,
    minWidth: 0,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  dayOutsideMonth: {
    opacity: 0.45,
  },
  dayToday: {
    borderWidth: 1,
    borderColor: taskColors.accent,
  },
  daySelected: {
    backgroundColor: taskColors.accent,
  },
  dayText: {
    color: taskColors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  dayTextSelected: {
    color: taskColors.surface,
    fontWeight: '700',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: taskColors.border,
    paddingTop: 12,
  },
  timeLabel: {
    color: taskColors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  timeHint: {
    color: taskColors.muted,
    fontSize: 11,
    marginTop: 2,
  },
  panelFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  todayButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  todayText: {
    color: taskColors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  doneButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: taskColors.accent,
    paddingHorizontal: 16,
  },
  doneText: {
    color: taskColors.surface,
    fontSize: 12,
    fontWeight: '700',
  },
});

const webTimeInputStyle: CSSProperties = {
  boxSizing: 'border-box',
  minHeight: 38,
  width: 116,
  border: `1px solid ${taskColors.border}`,
  borderRadius: 10,
  padding: '7px 9px',
  color: taskColors.text,
  backgroundColor: taskColors.surface,
  fontSize: 13,
  fontFamily: 'inherit',
};

const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toDateString(date: Date) {
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateString(value: string) {
  if (!isCompleteDate(value)) {
    return null;
  }
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatTime(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    return 'Choose a time';
  }
  const date = new Date(2000, 0, 1, Number(match[1]), Number(match[2]));
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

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
  const [isOpen, setIsOpen] = useState(false);
  const [dateValue = '', timeValue = ''] = value.split('T', 2);
  const selectedDate = parseDateString(dateValue);
  const selectedTime = /^\d{2}:\d{2}$/.test(timeValue) ? timeValue : '';
  const [displayMonth, setDisplayMonth] = useState(
    () =>
      selectedDate ??
      new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );

  if (Platform.OS === 'web') {
    const firstDay = new Date(
      displayMonth.getFullYear(),
      displayMonth.getMonth(),
      1,
    );
    const calendarStart = new Date(
      firstDay.getFullYear(),
      firstDay.getMonth(),
      -firstDay.getDay() + 1,
    );
    const calendarDays = Array.from({ length: 42 }, (_, index) => {
      const date = new Date(calendarStart);
      date.setDate(calendarStart.getDate() + index);
      return date;
    });
    const today = toDateString(new Date());
    const dateLabel = selectedDate
      ? new Intl.DateTimeFormat(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(selectedDate)
      : 'Choose a date';

    const updateDateTime = (date: string, time: string) => {
      onChangeText(date || time ? `${date}T${time}` : '');
    };

    return (
      <View style={webStyles.picker}>
        <Pressable
          accessibilityLabel={`${accessibilityLabel}, ${dateLabel}, ${formatTime(selectedTime)}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          onPress={() => {
            if (!isOpen && selectedDate) {
              setDisplayMonth(selectedDate);
            }
            setIsOpen((open) => !open);
          }}
          style={({ pressed }) => [
            webStyles.trigger,
            pressed && webStyles.triggerPressed,
          ]}>
          <View style={webStyles.triggerCopy}>
            <Text style={webStyles.triggerEyebrow}>DATE &amp; TIME</Text>
            <Text style={webStyles.triggerDate}>{dateLabel}</Text>
          </View>
          <Text style={webStyles.triggerTime}>{formatTime(selectedTime)}</Text>
          <Text style={webStyles.triggerChevron}>{isOpen ? '⌃' : '⌄'}</Text>
        </Pressable>

        {isOpen ? (
          <View style={webStyles.panel}>
            <View style={webStyles.panelHeader}>
              <Text style={webStyles.panelTitle}>Choose a date</Text>
              <View style={webStyles.monthControls}>
                <Pressable
                  accessibilityLabel="Previous month"
                  accessibilityRole="button"
                  onPress={() =>
                    setDisplayMonth(
                      new Date(
                        displayMonth.getFullYear(),
                        displayMonth.getMonth() - 1,
                        1,
                      ),
                    )
                  }
                  style={webStyles.monthButton}>
                  <Text style={webStyles.monthButtonText}>‹</Text>
                </Pressable>
                <Text style={webStyles.monthLabel}>
                  {new Intl.DateTimeFormat(undefined, {
                    month: 'long',
                    year: 'numeric',
                  }).format(displayMonth)}
                </Text>
                <Pressable
                  accessibilityLabel="Next month"
                  accessibilityRole="button"
                  onPress={() =>
                    setDisplayMonth(
                      new Date(
                        displayMonth.getFullYear(),
                        displayMonth.getMonth() + 1,
                        1,
                      ),
                    )
                  }
                  style={webStyles.monthButton}>
                  <Text style={webStyles.monthButtonText}>›</Text>
                </Pressable>
              </View>
            </View>

            <View style={webStyles.calendar}>
              <View style={webStyles.calendarRow}>
                {weekDays.map((day) => (
                  <Text key={day} style={webStyles.weekday}>
                    {day}
                  </Text>
                ))}
              </View>
              {Array.from({ length: 6 }, (_, weekIndex) => (
                <View key={weekIndex} style={webStyles.calendarRow}>
                  {calendarDays
                    .slice(weekIndex * 7, weekIndex * 7 + 7)
                    .map((date) => {
                      const dateString = toDateString(date);
                      const isSelected = dateString === dateValue;
                      const isCurrentMonth =
                        date.getMonth() === displayMonth.getMonth();
                      return (
                        <Pressable
                          accessibilityLabel={new Intl.DateTimeFormat(
                            undefined,
                            {
                              weekday: 'long',
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric',
                            },
                          ).format(date)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isSelected }}
                          key={dateString}
                          onPress={() => {
                            updateDateTime(dateString, selectedTime);
                            if (!isCurrentMonth) {
                              setDisplayMonth(
                                new Date(
                                  date.getFullYear(),
                                  date.getMonth(),
                                  1,
                                ),
                              );
                            }
                          }}
                          style={[
                            webStyles.day,
                            !isCurrentMonth && webStyles.dayOutsideMonth,
                            dateString === today && webStyles.dayToday,
                            isSelected && webStyles.daySelected,
                          ]}>
                          <Text
                            style={[
                              webStyles.dayText,
                              isSelected && webStyles.dayTextSelected,
                            ]}>
                            {date.getDate()}
                          </Text>
                        </Pressable>
                      );
                    })}
                </View>
              ))}
            </View>

            <View style={webStyles.timeRow}>
              <View>
                <Text style={webStyles.timeLabel}>Time</Text>
                <Text style={webStyles.timeHint}>Your local time</Text>
              </View>
              {createElement('input', {
                type: 'time',
                'aria-label': `${accessibilityLabel} time`,
                onChange: (event) =>
                  updateDateTime(dateValue, event.currentTarget.value),
                style: webTimeInputStyle,
                value: selectedTime,
              })}
            </View>

            <View style={webStyles.panelFooter}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const now = new Date();
                  const date = toDateString(now);
                  updateDateTime(date, selectedTime);
                  setDisplayMonth(
                    new Date(now.getFullYear(), now.getMonth(), 1),
                  );
                }}
                style={webStyles.todayButton}>
                <Text style={webStyles.todayText}>Today</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsOpen(false)}
                style={webStyles.doneButton}>
                <Text style={webStyles.doneText}>Done</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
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
