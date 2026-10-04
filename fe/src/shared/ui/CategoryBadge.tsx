import { View } from 'react-native';
import { categoryIcon } from '@/shared/categories';
import { Icon } from './Icon';

export function CategoryBadge({ name, color }: { name: string; color: string }) {
  return (
    <View className="h-9 w-9 items-center justify-center rounded bg-raised">
      <Icon name={categoryIcon(name)} color={color} />
    </View>
  );
}
