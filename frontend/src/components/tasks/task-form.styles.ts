import { StyleSheet } from 'react-native';

import { taskColors } from '@/constants/task-theme';

export const taskFormStyles = StyleSheet.create({
  card: {
    backgroundColor: taskColors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: taskColors.border,
    padding: 18,
    gap: 14,
  },
  title: {
    color: taskColors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  fieldLabel: {
    color: taskColors.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: taskColors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: taskColors.text,
    backgroundColor: taskColors.surface,
    fontSize: 14,
  },
  descriptionInput: {
    minHeight: 76,
  },
  inputHint: {
    color: taskColors.muted,
    fontSize: 11,
    marginTop: 5,
  },
  priorityOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 6,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: taskColors.border,
    backgroundColor: taskColors.surface,
  },
  priorityOptionSelected: {
    borderColor: taskColors.accent,
    backgroundColor: taskColors.accentLight,
  },
  priorityOptionText: {
    color: taskColors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  priorityOptionTextSelected: {
    color: taskColors.accent,
  },
  error: {
    color: '#B42318',
    fontSize: 13,
  },
  success: {
    color: taskColors.green,
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: taskColors.accent,
    borderRadius: 13,
    paddingHorizontal: 18,
  },
  buttonText: {
    color: taskColors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
