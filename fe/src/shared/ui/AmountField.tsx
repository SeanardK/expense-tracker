import { Text, TextInput, View } from 'react-native';
import { typedAmount } from '@/shared/format';
import { colors } from '@/shared/theme';
import { ErrorText } from './ErrorText';

interface AmountFieldProps {
  label: string;
  value: string;
  error?: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

export function AmountField({ label, value, error, autoFocus, onChange }: AmountFieldProps) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-[13px] text-muted">{label}</Text>
      <View className={`min-h-[72px] flex-row items-center rounded border px-3 ${error ? 'border-over' : 'border-field'}`}>
        <Text className="mr-2 text-[28px] font-semibold text-muted">Rp</Text>
        <TextInput
          accessibilityLabel={`${label} in rupiah`}
          accessibilityHint={error}
          value={value}
          onChangeText={(text) => onChange(typedAmount(text))}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.muted}
          autoFocus={autoFocus}
          className="flex-1 text-[32px] font-semibold text-ink"
        />
      </View>
      <ErrorText message={error} />
    </View>
  );
}
