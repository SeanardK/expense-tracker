import type { ReactNode } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors } from '@/shared/theme';
import { ErrorText } from './ErrorText';
import { Icon, type IconName } from './Icon';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  icon?: IconName;
  trailing?: ReactNode;
}

export function TextField({ label, error, icon, trailing, ...input }: TextFieldProps) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-[13px] text-muted">{label}</Text>
      <View
        className={`min-h-12 flex-row items-center gap-2.5 rounded border px-3 ${error ? 'border-over' : 'border-field'}`}
      >
        {icon && <Icon name={icon} />}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.muted}
          className="flex-1 py-2 text-[15px] text-ink"
          {...input}
        />
        {trailing}
      </View>
      <ErrorText message={error} />
    </View>
  );
}
