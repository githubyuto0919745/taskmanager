import { StyleSheet } from 'react-native';

import { taskColors } from '@/constants/task-theme';

export const aiTaskSuggestionsStyles = StyleSheet.create({
  inline: {
    gap: 10,
  },
  inlineToggle: {
    minHeight: 38,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D6DCFF',
    backgroundColor: taskColors.accentLight,
    paddingHorizontal: 12,
  },
  inlineToggleText: {
    color: taskColors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: taskColors.accentLight,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D6DCFF',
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
  inputHint: {
    color: taskColors.muted,
    fontSize: 12,
    marginTop: 5,
  },
  button: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: taskColors.accent,
    borderRadius: 13,
    paddingHorizontal: 18,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: taskColors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    color: '#B42318',
    fontSize: 13,
  },
  privacyNote: {
    color: taskColors.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  suggestions: {
    gap: 10,
  },
  suggestionCard: {
    backgroundColor: taskColors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: taskColors.border,
    padding: 14,
    gap: 7,
  },
  suggestionTitle: {
    color: taskColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  suggestionDetail: {
    color: taskColors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  suggestionButton: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    backgroundColor: taskColors.accentLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  suggestionButtonText: {
    color: taskColors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
});
