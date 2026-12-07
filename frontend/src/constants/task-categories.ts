import { type TaskCategory } from '@/lib/tasks';

export const taskCategories: TaskCategory[] = [
  'School',
  'Work',
  'Personal',
  'Health',
  'Other',
];

export const taskCategoryColors: Record<
  TaskCategory,
  { background: string; text: string }
> = {
  School: { background: '#EEF0FF', text: '#102dea' },
  Work: { background: '#E8F3FF', text: '#14aef5' },
  Personal: { background: '#E8F6EF', text: '#17845B' },
  Health: { background: '#FFF2E5', text: '#A85B12' },
  Other: { background: '#F0F1F4', text: '#606878' },
};
