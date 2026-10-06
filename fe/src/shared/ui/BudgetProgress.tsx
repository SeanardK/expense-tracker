import { Pressable, Text, View } from 'react-native';
import { rupiah } from '@/shared/format';
import type { BudgetStatus } from '@/shared/summary';
import { colors } from '@/shared/theme';
import { CategoryBadge } from './CategoryBadge';
import { Icon } from './Icon';

interface BudgetProgressProps {
  budget: BudgetStatus;
  detailed?: boolean;
  onPress?: () => void;
}

export function budgetNote({ remaining }: BudgetStatus): string {
  return remaining.startsWith('-') ? `${rupiah(remaining.slice(1))} over` : `${rupiah(remaining)} left`;
}

export function BudgetProgress({ budget, detailed, onPress }: BudgetProgressProps) {
  const over = budget.remaining.startsWith('-');
  const used = Math.min(100, (Number(budget.spent) / Number(budget.limitAmount)) * 100);
  const spentOf = `${rupiah(budget.spent)} of ${rupiah(budget.limitAmount)}`;
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${budget.name} budget, ${budgetNote(budget)}, spent ${spentOf}`}
      onPress={onPress}
      disabled={!onPress}
      className="min-h-14 border-b border-line px-4 py-3"
    >
      <View className="flex-row items-center gap-2">
        <CategoryBadge name={budget.name} color={budget.color} />
        <Text className="flex-1 text-ink">{budget.name}</Text>
        {over && <Icon name="alert-circle-outline" size={16} color={colors.over} />}
        <Text className={`text-[13px] ${over ? 'text-over' : 'text-muted'}`}>{budgetNote(budget)}</Text>
      </View>
      <View className="mt-2 h-1.5 bg-line">
        <View className={`h-full ${over ? 'bg-over' : 'bg-accent'}`} style={{ width: `${used}%` }} />
      </View>
      {detailed && <Text className="mt-1.5 text-[13px] text-muted">{spentOf}</Text>}
    </Pressable>
  );
}
