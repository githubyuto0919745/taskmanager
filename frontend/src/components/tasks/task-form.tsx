import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { createTask, type Task } from '@/lib/tasks';
import { taskFormStyles as styles } from '@/components/tasks/task-form.styles';
import { taskColors } from '@/constants/task-theme';

const priorityLabels: Record<Task['priority'], string> = {
  1: 'High priority',
  2: 'Medium priority',
  3: 'Low priority',
};

type TaskFormProps = {
  accessToken: string;
  onTaskCreated: (task: Task) => void;
};

export function TaskForm({ accessToken, onTaskCreated }: TaskFormProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [priorityInput, setPriorityInput] = useState<Task['priority']>(2);
  const [deadlineInput, setDeadlineInput] = useState('');
  const [durationInput, setDurationInput] = useState('');

  const handleCreateTask = async () => {
    setFormError(null);
    setFormMessage(null);

    const duration = Number(durationInput);
    if (!titleInput.trim()) {
      setFormError('Enter a task title.');
      return;
    }
    if (!deadlineInput.trim() || Number.isNaN(Date.parse(deadlineInput))) {
      setFormError('Enter a valid deadline, such as 2026-12-10T17:00.');
      return;
    }
    if (!Number.isInteger(duration) || duration <= 0) {
      setFormError('Estimated duration must be a positive number of minutes.');
      return;
    }

    setIsCreating(true);
    try {
      const task = await createTask(accessToken, {
        title: titleInput.trim(),
        description: descriptionInput.trim() || null,
        priority: priorityInput,
        deadline: deadlineInput.trim(),
        estimated_duration_minutes: duration,
        status: 'todo',
      });
      onTaskCreated(task);
      setTitleInput('');
      setDescriptionInput('');
      setDeadlineInput('');
      setDurationInput('');
      setFormMessage('Task added to your list.');
    } catch (createError) {
      setFormError(
        createError instanceof Error
          ? createError.message
          : 'Something went wrong while creating the task.',
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Add a task</Text>
      <View>
        <Text style={styles.fieldLabel}>Estimated minutes</Text>
        <TextInput
          accessibilityLabel="Estimated duration in minutes"
          keyboardType="number-pad"
          onChangeText={setDurationInput}
          placeholder="e.g. 45"
          placeholderTextColor={taskColors.placeholder}
          style={styles.input}
          value={durationInput}
        />
      </View>

      <View>
        <Text style={styles.fieldLabel}>Task title</Text>
        <TextInput
          accessibilityLabel="Task title"
          maxLength={200}
          onChangeText={setTitleInput}
          placeholder="What do you need to do?"
          placeholderTextColor={taskColors.placeholder}
          style={styles.input}
          value={titleInput}
        />
      </View>

      <View>
        <Text style={styles.fieldLabel}>Description (optional)</Text>
        <TextInput
          accessibilityLabel="Task description"
          multiline
          onChangeText={setDescriptionInput}
          placeholder="Add a few details"
          placeholderTextColor={taskColors.placeholder}
          style={[styles.input, styles.descriptionInput]}
          textAlignVertical="top"
          value={descriptionInput}
        />
      </View>

      <View>
        <Text style={styles.fieldLabel}>Priority</Text>
        <View style={styles.priorityOptions}>
          {([1, 2, 3] as const).map((priority) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: priorityInput === priority }}
              key={priority}
              onPress={() => setPriorityInput(priority)}
              style={[
                styles.priorityOption,
                priorityInput === priority && styles.priorityOptionSelected,
              ]}>
              <Text
                style={[
                  styles.priorityOptionText,
                  priorityInput === priority && styles.priorityOptionTextSelected,
                ]}>
                {priorityLabels[priority]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View>
        <Text style={styles.fieldLabel}>Deadline</Text>
        <TextInput
          accessibilityLabel="Deadline"
          onChangeText={setDeadlineInput}
          placeholder="2026-12-10T17:00"
          placeholderTextColor={taskColors.placeholder}
          style={styles.input}
          value={deadlineInput}
        />
        <Text style={styles.inputHint}>Format: YYYY-MM-DDTHH:MM</Text>
      </View>

      {formError ? <Text style={styles.error}>{formError}</Text> : null}
      {formMessage ? <Text style={styles.success}>{formMessage}</Text> : null}

      <Pressable
        accessibilityRole="button"
        disabled={isCreating}
        onPress={() => void handleCreateTask()}
        style={({ pressed }) => [styles.button, (pressed || isCreating) && styles.pressed]}>
        <Text style={styles.buttonText}>{isCreating ? 'Adding task…' : 'Add task'}</Text>
      </Pressable>
    </View>
  );
}
