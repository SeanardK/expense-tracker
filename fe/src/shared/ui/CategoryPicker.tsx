import { Text, View } from 'react-native';
import { categoryIcon, type Category } from '@/shared/categories';
import { Chip } from './Chip';
import { ErrorText } from './ErrorText';

interface CategoryPickerProps {
  categories: Category[];
  selectedId: number | null;
  error?: string;
  onSelect: (id: number) => void;
  onNew?: () => void;
}

export function CategoryPicker({ categories, selectedId, error, onSelect, onNew }: CategoryPickerProps) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-[13px] text-muted">Category</Text>
      <View className="flex-row flex-wrap gap-2">
        {categories.map((category) => (
          <Chip
            key={category.id}
            label={category.name}
            icon={categoryIcon(category.name)}
            iconColor={category.color}
            selected={category.id === selectedId}
            onPress={() => onSelect(category.id)}
          />
        ))}
        {onNew && <Chip label="New category" icon="plus" onPress={onNew} />}
      </View>
      <ErrorText message={error} />
    </View>
  );
}
