import { StyleSheet } from 'react-native';

import { taskColors } from '@/constants/task-theme';

export const taskCreationPanelStyles = StyleSheet.create({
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
    fontSize: 20,
    fontWeight: '700',
  },
  description: {
    color: taskColors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    padding: 4,
    borderRadius: 13,
    backgroundColor: taskColors.background,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  tabSelected: {
    backgroundColor: taskColors.surface,
    borderWidth: 1,
    borderColor: taskColors.border,
  },
  tabText: {
    color: taskColors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  tabTextSelected: {
    color: taskColors.accent,
  },
  formContent: {
    gap: 14,
  },
  hidden: {
    display: 'none',
  },
  pressed: {
    opacity: 0.72,
  },
});
