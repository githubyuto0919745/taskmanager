import { StyleSheet } from 'react-native';

import { taskColors as colors } from '@/constants/task-theme';

export const taskCardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 17,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  statusBadge: {
    backgroundColor: colors.accentLight,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  completedBadge: {
    backgroundColor: colors.greenLight,
  },
  statusText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  completedStatusText: {
    color: colors.green,
  },
  description: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  details: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  completeButton: {
    borderRadius: 10,
    backgroundColor: colors.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  completeButtonText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
  priorityText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
});
