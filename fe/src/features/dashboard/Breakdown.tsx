import { Text, View } from 'react-native';
import { rupiah } from '@/shared/format';
import type { CategoryTotal } from '@/shared/summary';
import { CategoryBadge } from '@/shared/ui/CategoryBadge';

export function share(part: string, total: string): string {
  const percent = (Number(part) / Number(total)) * 100;
  return percent < 1 ? '<1%' : `${Math.round(percent)}%`;
}

export function Breakdown({ categories, total }: { categories: CategoryTotal[]; total: string }) {
  const label = categories.map((item) => `${item.name} ${share(item.total, total)}`).join(', ');
  return (
    <View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Spending split: ${label}`}
        className="mx-4 mb-2 h-3 flex-row gap-0.5"
      >
        {categories.map((item) => (
          <View key={item.categoryId ?? 'none'} style={{ flex: Number(item.total), backgroundColor: item.color }} />
        ))}
      </View>
      {categories.map((item) => (
        <View
          key={item.categoryId ?? 'none'}
          accessible
          accessibilityLabel={`${item.name}, ${share(item.total, total)}, ${rupiah(item.total)}`}
          className="min-h-14 flex-row items-center gap-3 border-b border-line px-4 py-2"
        >
          <CategoryBadge name={item.name} color={item.color} />
          <Text className="flex-1 text-ink">
            {item.name} <Text className="text-[13px] text-muted">{share(item.total, total)}</Text>
          </Text>
          <Text className="font-semibold text-ink">{rupiah(item.total)}</Text>
        </View>
      ))}
    </View>
  );
}
