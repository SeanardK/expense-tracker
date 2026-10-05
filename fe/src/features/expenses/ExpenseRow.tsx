import { Pressable, Text, View } from 'react-native';
import { uncategorized, type Category } from '@/shared/categories';
import { rupiah } from '@/shared/format';
import { CategoryBadge } from '@/shared/ui/CategoryBadge';
import type { Expense } from './data';

interface ExpenseRowProps {
  expense: Expense;
  category?: Category;
  onPress?: () => void;
}

export function ExpenseRow({ expense, category, onPress }: ExpenseRowProps) {
  const { name, color } = category ?? uncategorized;
  const title = expense.note ?? name;
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${title}, ${name}, ${rupiah(expense.amount)}`}
      onPress={onPress}
      disabled={!onPress}
      className="min-h-14 flex-row items-center gap-3 border-b border-line px-4 py-2"
    >
      <CategoryBadge name={name} color={color} />
      <View className="flex-1">
        <Text numberOfLines={1} className="text-ink">
          {title}
        </Text>
        <Text className="text-[13px] text-muted">{name}</Text>
      </View>
      <Text className="font-semibold text-ink">{rupiah(expense.amount)}</Text>
    </Pressable>
  );
}
