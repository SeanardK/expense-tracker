import { Pressable, Text } from 'react-native';
import { colors } from '@/shared/theme';
import { Icon, type IconName } from './Icon';

const variants = {
  primary: { box: 'bg-accent', text: 'text-onAccent', icon: colors.onAccent },
  line: { box: 'border border-field', text: 'text-ink', icon: colors.ink },
  danger: { box: 'border border-over', text: 'text-over', icon: colors.over },
};

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: keyof typeof variants;
  disabled?: boolean;
}

export function Button({ label, onPress, icon, variant = 'primary', disabled }: ButtonProps) {
  const style = variants[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded px-4 ${style.box} ${disabled ? 'opacity-50' : ''}`}
    >
      {icon && <Icon name={icon} color={style.icon} />}
      <Text className={`font-semibold ${style.text}`}>{label}</Text>
    </Pressable>
  );
}
