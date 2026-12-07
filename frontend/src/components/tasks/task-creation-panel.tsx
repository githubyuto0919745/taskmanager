import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { AiTaskSuggestions } from '@/components/tasks/ai-task-suggestions';
import { TaskForm } from '@/components/tasks/task-form';
import { taskCreationPanelStyles as styles } from '@/components/tasks/task-creation-panel.styles';
import { type TaskSuggestionPrefill } from '@/lib/ai-task-suggestions';
import { type Task } from '@/lib/tasks';

type TaskCreationPanelProps = {
  accessToken: string;
  onTaskCreated: (task: Task) => void;
};

export function TaskCreationPanel({
  accessToken,
  onTaskCreated,
}: TaskCreationPanelProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [taskPrefill, setTaskPrefill] =
    useState<TaskSuggestionPrefill | null>(null);
  const [taskPrefillVersion, setTaskPrefillVersion] = useState(0);

  const handleClose = () => {
    setIsVisible(false);
    setTaskPrefill(null);
    setTaskPrefillVersion((version) => version + 1);
  };

  const handleTaskCreated = (task: Task) => {
    handleClose();
    onTaskCreated(task);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setIsVisible(true)}
        style={({ pressed }) => [
          styles.addButton,
          pressed && styles.pressed,
        ]}>
        <Text style={styles.addButtonText}>+ Add task</Text>
      </Pressable>

      <Modal
        animationType="slide"
        onRequestClose={handleClose}
        transparent
        visible={isVisible}>
        <View style={styles.modalBackdrop}>
          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled">
            <View style={styles.modalPanel}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeading}>
                  <Text style={styles.title}>Create a task</Text>
                  <Text style={styles.description}>
                    Add a task or start with an AI suggestion.
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close task form"
                  onPress={handleClose}
                  style={({ pressed }) => [
                    styles.closeButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.closeButtonText}>Close</Text>
                </Pressable>
              </View>

              <AiTaskSuggestions
                accessToken={accessToken}
                onSelectSuggestion={(suggestion) => {
                  setTaskPrefill(suggestion);
                  setTaskPrefillVersion((version) => version + 1);
                }}
              />
              <TaskForm
                accessToken={accessToken}
                embedded
                key={taskPrefillVersion}
                mode="create"
                onTaskCreated={handleTaskCreated}
                prefill={taskPrefill}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
