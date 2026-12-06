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
  categoryBadge: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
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
    flexWrap: 'wrap',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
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
  secondaryButton: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  secondaryButtonText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  deleteButton: {
    borderRadius: 10,
    backgroundColor: '#FEF3F2',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  deleteButtonText: {
    color: '#B42318',
    fontSize: 12,
    fontWeight: '700',
  },
  deleteConfirmation: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    borderRadius: 12,
    backgroundColor: '#FEF3F2',
    padding: 10,
  },
  deleteConfirmationText: {
    color: '#B42318',
    fontSize: 12,
    fontWeight: '700',
    marginRight: 'auto',
  },
  deleteConfirmButton: {
    borderRadius: 10,
    backgroundColor: '#B42318',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  deleteConfirmButtonText: {
    color: colors.surface,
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
