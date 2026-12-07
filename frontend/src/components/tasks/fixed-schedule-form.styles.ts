import { StyleSheet } from 'react-native';

import { taskColors } from '@/constants/task-theme';

export const fixedScheduleFormStyles = StyleSheet.create({
  form: {
    gap: 14,
  },
  repeatOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  repeatOption: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: taskColors.border,
    backgroundColor: taskColors.surface,
    paddingHorizontal: 6,
  },
  repeatOptionSelected: {
    borderColor: taskColors.accent,
    backgroundColor: taskColors.accentLight,
  },
  repeatOptionText: {
    color: taskColors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  repeatOptionTextSelected: {
    color: taskColors.accent,
  },
  repeatDays: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 10,
  },
  repeatEnd: {
    gap: 8,
    marginTop: 10,
  },
  endDateToggle: {
    color: taskColors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  repeatDay: {
    minWidth: 42,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: taskColors.border,
    backgroundColor: taskColors.surface,
    paddingHorizontal: 8,
  },
  repeatDaySelected: {
    borderColor: taskColors.accent,
    backgroundColor: taskColors.accentLight,
  },
  repeatDayText: {
    color: taskColors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  repeatDayTextSelected: {
    color: taskColors.accent,
  },
  hint: {
    color: taskColors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
});
