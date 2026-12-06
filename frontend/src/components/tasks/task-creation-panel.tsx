import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AiTaskSuggestions } from '@/components/tasks/ai-task-suggestions';
import { FixedScheduleForm } from '@/components/tasks/fixed-schedule-form';
import { TaskForm } from '@/components/tasks/task-form';
import { taskCreationPanelStyles as styles } from '@/components/tasks/task-creation-panel.styles';
import { type TaskSuggestion } from '@/lib/ai-task-suggestions';
import { type FixedBlock } from '@/lib/fixed-blocks';
import { type Task } from '@/lib/tasks';

type TaskCreationPanelProps = {
  accessToken: string;
  onTaskCreated: (task: Task) => void;
  onFixedScheduleCreated: (block: FixedBlock) => void;
};

type CreationMode = 'task' | 'fixed-schedule';

export function TaskCreationPanel({
  accessToken,
  onTaskCreated,
  onFixedScheduleCreated,
}: TaskCreationPanelProps) {
  const [mode, setMode] = useState<CreationMode>('task');
  const [taskPrefill, setTaskPrefill] = useState<TaskSuggestion | null>(null);

  const handleTaskCreated = (task: Task) => {
    setTaskPrefill(null);
    onTaskCreated(task);
  };

  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.title}>Add</Text>
        <Text style={styles.description}>
          Create a task or add a repeating schedule.
        </Text>
      </View>

      <View style={styles.tabs}>
        {([
          { value: 'task', label: 'Task' },
          { value: 'fixed-schedule', label: 'Fixed schedule' },
        ] as const).map((tab) => {
          const selected = mode === tab.value;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={tab.value}
              onPress={() => setMode(tab.value)}
              style={[
                styles.tab,
                selected && styles.tabSelected,
              ]}>
              <Text
                style={[
                  styles.tabText,
                  selected && styles.tabTextSelected,
                ]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.formContent, mode !== 'task' && styles.hidden]}>
        <AiTaskSuggestions
          accessToken={accessToken}
          onSelectSuggestion={setTaskPrefill}
        />
        <TaskForm
          accessToken={accessToken}
          embedded
          mode="create"
          onTaskCreated={handleTaskCreated}
          prefill={taskPrefill}
        />
      </View>

      <View
        style={[
          styles.formContent,
          mode !== 'fixed-schedule' && styles.hidden,
        ]}>
        <FixedScheduleForm
          accessToken={accessToken}
          onCreated={onFixedScheduleCreated}
        />
      </View>
    </View>
  );
}
