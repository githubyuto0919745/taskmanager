import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import {
  DateTimeInput,
  dateTimeInputHint,
  isCompleteDateTime,
} from '@/components/date-time-input';
import { aiTaskSuggestionsStyles as styles } from '@/components/tasks/ai-task-suggestions.styles';
import { taskColors } from '@/constants/task-theme';
import {
  suggestTasks,
  type TaskSuggestion,
  type TaskSuggestionPrefill,
} from '@/lib/ai-task-suggestions';

type AiTaskSuggestionsProps = {
  accessToken: string;
  onSelectSuggestion: (suggestion: TaskSuggestionPrefill) => void;
};

const priorityLabels: Record<TaskSuggestion['priority'], string> = {
  1: 'High priority',
  2: 'Medium priority',
  3: 'Low priority',
};

function formatDeadline(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AiTaskSuggestions({
  accessToken,
  onSelectSuggestion,
}: AiTaskSuggestionsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [goal, setGoal] = useState('');
  const [targetDeadline, setTargetDeadline] = useState('');
  const [suggestions, setSuggestions] = useState<TaskSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSuggest = async () => {
    setError(null);
    if (goal.trim().length < 3) {
      setError('Describe your goal in a little more detail.');
      return;
    }
    if (!isCompleteDateTime(targetDeadline)) {
      setError('Enter a valid target deadline, such as 2026-12-10T17:00.');
      return;
    }

    setIsLoading(true);
    setSuggestions([]);
    try {
      const generatedSuggestions = await suggestTasks(
        accessToken,
        goal.trim(),
        new Date(targetDeadline).toISOString(),
      );
      setSuggestions(generatedSuggestions);
    } catch (suggestionError) {
      setError(
        suggestionError instanceof Error
          ? suggestionError.message
          : 'Something went wrong while generating suggestions.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.inline}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        onPress={() => setIsExpanded((expanded) => !expanded)}
        style={({ pressed }) => [
          styles.inlineToggle,
          pressed && styles.buttonDisabled,
        ]}>
        <Text style={styles.inlineToggleText}>
          {isExpanded ? 'Hide AI help' : 'Fill this task with AI'}
        </Text>
      </Pressable>

      {isExpanded ? (
        <View style={styles.card}>
          <View>
            <Text style={styles.title}>Turn a goal into task ideas</Text>
            <Text style={styles.description}>
              Choose an idea to fill in the task form, then review and save it.
            </Text>
          </View>

          <View>
            <Text style={styles.fieldLabel}>What do you want to accomplish?</Text>
            <TextInput
              accessibilityLabel="Goal for AI task suggestions"
              maxLength={1000}
              multiline
              onChangeText={setGoal}
              placeholder="e.g. Prepare for my biology exam"
              placeholderTextColor={taskColors.placeholder}
              style={styles.input}
              textAlignVertical="top"
              value={goal}
            />
          </View>

          <View>
            <Text style={styles.fieldLabel}>Target deadline</Text>
            <DateTimeInput
              accessibilityLabel="Target deadline for AI task suggestions"
              onChangeText={setTargetDeadline}
              placeholder="2026-12-10T17:00"
              value={targetDeadline}
            />
            <Text style={styles.inputHint}>{dateTimeInputHint}</Text>
          </View>

          <Text style={styles.privacyNote}>
            Your goal and deadline are sent to OpenAI to generate ideas.
            Suggestions are not saved until you add the task.
          </Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            accessibilityRole="button"
            disabled={isLoading}
            onPress={() => void handleSuggest()}
            style={({ pressed }) => [
              styles.button,
              (pressed || isLoading) && styles.buttonDisabled,
            ]}>
            <Text style={styles.buttonText}>
              {isLoading ? 'Generating suggestions…' : 'Suggest tasks'}
            </Text>
          </Pressable>

          {suggestions.length > 0 ? (
            <View style={styles.suggestions}>
              <Text style={styles.fieldLabel}>Choose a suggestion to fill the form</Text>
              {suggestions.map((suggestion, index) => (
                <View
                  key={`${suggestion.title}-${index}`}
                  style={styles.suggestionCard}>
                  <Text style={styles.suggestionTitle}>{suggestion.title}</Text>
                  <Text style={styles.suggestionDetail}>{suggestion.description}</Text>
                  <Text style={styles.suggestionDetail}>
                    {priorityLabels[suggestion.priority]} ·{' '}
                    {suggestion.estimated_duration_minutes} min · Due{' '}
                    {formatDeadline(suggestion.deadline)}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      onSelectSuggestion({
                        ...suggestion,
                        target_deadline: targetDeadline.slice(0, 10),
                      });
                      setIsExpanded(false);
                    }}
                    style={({ pressed }) => [
                      styles.suggestionButton,
                      pressed && styles.buttonDisabled,
                    ]}>
                    <Text style={styles.suggestionButtonText}>Fill task form</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
