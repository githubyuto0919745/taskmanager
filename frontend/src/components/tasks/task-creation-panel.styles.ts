import { StyleSheet } from 'react-native';

import { taskColors } from '@/constants/task-theme';

export const taskCreationPanelStyles = StyleSheet.create({
  addButton: {
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: taskColors.accent,
    paddingHorizontal: 14,
  },
  addButtonText: {
    color: taskColors.surface,
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(24, 34, 51, 0.48)',
    padding: 16,
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  modalPanel: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: taskColors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalHeading: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: taskColors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  description: {
    color: taskColors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  closeButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: taskColors.border,
    paddingHorizontal: 12,
  },
  closeButtonText: {
    color: taskColors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
