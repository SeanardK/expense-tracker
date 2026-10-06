import { Pressable, Text, View } from 'react-native';
import { addMonths, monthLabel } from '@/shared/format';
import { colors } from '@/shared/theme';
import { Icon } from './Icon';

export function MonthStepper({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  const step = (delta: number, label: string, icon: 'chevron-left' | 'chevron-right') => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onChange(addMonths(month, delta))}
      className="h-12 w-10 items-center justify-center"
    >
      <Icon name={icon} size={22} color={colors.ink} />
    </Pressable>
  );
  return (
    <View className="flex-row items-center">
      {step(-1, 'Previous month', 'chevron-left')}
      <Text className="text-[13px] text-muted">{monthLabel(month)}</Text>
      {step(1, 'Next month', 'chevron-right')}
    </View>
  );
}
