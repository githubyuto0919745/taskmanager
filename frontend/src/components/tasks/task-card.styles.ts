import { StyleSheet } from 'react-native';

import { taskColors as colors } from '@/constants/task-theme';

export const taskCardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 11,
    gap: 7,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  selectionCheckbox: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectionCheckboxSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  selectionCheckmark: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 16,
  },
  statusBadge: {
    backgroundColor: colors.accentLight,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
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
    fontSize: 12,
    lineHeight: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '700',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  repeatBadge: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    backgroundColor: colors.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  repeatBadgeText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '700',
  },
  details: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 7,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  hidden: {
    display: 'none',
  },
  completeButton: {
    borderRadius: 8,
    backgroundColor: colors.greenLight,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  completeButtonText: {
    color: colors.green,
    fontSize: 11,
    fontWeight: '700',
  },
  secondaryButton: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  secondaryButtonText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  deleteButton: {
    borderRadius: 8,
    backgroundColor: '#FEF3F2',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  deleteButtonText: {
    color: '#B42318',
    fontSize: 11,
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
  repeatConfirmation: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    borderRadius: 12,
    backgroundColor: colors.accentLight,
    padding: 10,
  },
  repeatConfirmationText: {
    flexBasis: '100%',
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  stopRepeatButton: {
    borderRadius: 10,
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pressed: {
    opacity: 0.72,
  },
  priorityText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
});
