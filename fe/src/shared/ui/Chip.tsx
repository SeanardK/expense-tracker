import { Pressable, Text } from 'react-native';
import { colors } from '@/shared/theme';
import { Icon, type IconName } from './Icon';

interface ChipProps {
  label: string;
  selected?: boolean;
  icon?: IconName;
  iconColor?: string;
  onPress: () => void;
}

export function Chip({ label, selected, icon, iconColor, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      className={`min-h-12 flex-row items-center gap-2 rounded border px-3.5 ${selected ? 'border-accent' : 'border-field'}`}
    >
      {icon && <Icon name={icon} size={18} color={iconColor ?? (selected ? colors.accent : colors.ink)} />}
      <Text className={`text-[13px] ${selected ? 'font-semibold text-accent' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}
