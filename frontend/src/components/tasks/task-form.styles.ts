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
  embeddedForm: {
    gap: 14,
  },
  title: {
    color: taskColors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    color: taskColors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: -8,
  },
  fieldLabel: {
    color: taskColors.text,
    fontSize: 13,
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
    fontSize: 12,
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
  categoryDropdown: {
    position: 'relative',
  },
  categoryDropdownOpen: {
    zIndex: 10,
  },
  categoryTrigger: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  categorySelection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  categoryDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  categoryChevron: {
    fontSize: 17,
    fontWeight: '700',
  },
  categoryMenu: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 8,
    backgroundColor: taskColors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: taskColors.border,
    padding: 5,
    shadowColor: '#182230',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
  },
  categoryMenuOption: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  categoryOptionText: {
    fontSize: 13,
    fontWeight: '700',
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
  cancelButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: taskColors.border,
    paddingHorizontal: 18,
  },
  cancelButtonText: {
    color: taskColors.muted,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
