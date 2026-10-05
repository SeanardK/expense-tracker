import { ScrollView, View } from 'react-native';
import { categoryIcon, type Category } from '@/shared/categories';
import { addMonths, monthRange, toIsoDate, toMonth } from '@/shared/format';
import { Chip } from '@/shared/ui/Chip';
import { DateField } from '@/shared/ui/DateField';
import { ErrorText } from '@/shared/ui/ErrorText';

export type Period = 'thisMonth' | 'lastMonth' | 'custom';

export interface Filter {
  period: Period;
  startDate: string;
  endDate: string;
  categoryId: number | null;
}

export function periodRange(period: 'thisMonth' | 'lastMonth', today = new Date()) {
  const month = toMonth(today);
  return monthRange(period === 'thisMonth' ? month : addMonths(month, -1));
}

export const initialFilter = (): Filter => ({ period: 'thisMonth', categoryId: null, ...periodRange('thisMonth') });

interface FiltersProps {
  filter: Filter;
  categories: Category[];
  onChange: (filter: Filter) => void;
}

const row = { gap: 8, paddingHorizontal: 16, paddingBottom: 12 };

export function Filters({ filter, categories, onChange }: FiltersProps) {
  const choose = (period: 'thisMonth' | 'lastMonth') => onChange({ ...filter, period, ...periodRange(period) });
  const backwards = filter.endDate < filter.startDate;

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={row}>
        <Chip label="This month" selected={filter.period === 'thisMonth'} onPress={() => choose('thisMonth')} />
        <Chip label="Last month" selected={filter.period === 'lastMonth'} onPress={() => choose('lastMonth')} />
        <Chip
          label="Pick dates"
          icon="calendar-month-outline"
          selected={filter.period === 'custom'}
          onPress={() => onChange({ ...filter, period: 'custom', endDate: toIsoDate(new Date()) })}
        />
      </ScrollView>
      {filter.period === 'custom' && (
        <View className="flex-row gap-3 px-4">
          <View className="flex-1">
            <DateField label="From" value={filter.startDate} onChange={(startDate) => onChange({ ...filter, startDate })} />
          </View>
          <View className="flex-1">
            <DateField label="To" value={filter.endDate} onChange={(endDate) => onChange({ ...filter, endDate })} />
          </View>
        </View>
      )}
      {backwards && (
        <View className="px-4 pb-2">
          <ErrorText message="Pick an end date after the start date." />
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={row}>
        <Chip
          label="All"
          selected={filter.categoryId === null}
          onPress={() => onChange({ ...filter, categoryId: null })}
        />
        {categories.map((category) => (
          <Chip
            key={category.id}
            label={category.name}
            icon={categoryIcon(category.name)}
            iconColor={category.color}
            selected={filter.categoryId === category.id}
            onPress={() => onChange({ ...filter, categoryId: category.id })}
          />
        ))}
      </ScrollView>
    </View>
  );
}
