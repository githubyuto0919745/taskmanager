import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { taskFormStyles as styles } from '@/components/tasks/task-form.styles';
import { taskCategories, taskCategoryColors } from '@/constants/task-categories';
import { type TaskCategory } from '@/lib/tasks';

type CategoryPickerProps = {
  label?: string;
  onChange: (category: TaskCategory) => void;
  value: TaskCategory;
};

export function CategoryPicker({
  label = 'Category',
  onChange,
  value,
}: CategoryPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const currentColor = taskCategoryColors[value];

  return (
    <View
      style={[
        styles.categoryPicker,
        isOpen && styles.categoryPickerOpen,
      ]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.categoryDropdown,
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value}`}
          accessibilityState={{ expanded: isOpen }}
          onPress={() => setIsOpen((open) => !open)}
          style={[
            styles.categoryTrigger,
            {
              backgroundColor: currentColor.background,
              borderColor: currentColor.text,
            },
          ]}>
          <View style={styles.categorySelection}>
            <View
              style={[
                styles.categoryDot,
                { backgroundColor: currentColor.text },
              ]}
            />
            <Text
              style={[
                styles.categoryOptionText,
                { color: currentColor.text },
              ]}>
              {value}
            </Text>
          </View>
          <Text
            style={[
              styles.categoryChevron,
              { color: currentColor.text },
            ]}>
            {isOpen ? '⌃' : '⌄'}
          </Text>
        </Pressable>
        {isOpen ? (
          <View style={styles.categoryMenu}>
            {taskCategories.map((category) => {
              const selected = value === category;
              const categoryColor = taskCategoryColors[category];
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${category} category`}
                  accessibilityState={{ selected }}
                  key={category}
                  onPress={() => {
                    onChange(category);
                    setIsOpen(false);
                  }}
                  style={[
                    styles.categoryMenuOption,
                    selected && {
                      backgroundColor: categoryColor.background,
                    },
                  ]}>
                  <View
                    style={[
                      styles.categoryDot,
                      { backgroundColor: categoryColor.text },
                    ]}
                  />
                  <Text
                    style={[
                      styles.categoryOptionText,
                      { color: categoryColor.text },
                    ]}>
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}
