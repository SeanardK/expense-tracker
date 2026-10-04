import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fromIsoDate, longDate, toIsoDate } from '@/shared/format';
import { ErrorText } from './ErrorText';
import { Icon } from './Icon';

interface DateFieldProps {
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

export function DateField({ label, value, error, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-[13px] text-muted">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${longDate(value)}`}
        onPress={() => setOpen(true)}
        className={`min-h-12 flex-row items-center gap-2.5 rounded border px-3 ${error ? 'border-over' : 'border-field'}`}
      >
        <Icon name="calendar-month-outline" />
        <Text className="flex-1 text-[15px] text-ink">{longDate(value)}</Text>
        <Icon name="chevron-right" />
      </Pressable>
      <ErrorText message={error} />
      {open && (
        <DateTimePicker
          testID={`date-picker-${label}`}
          mode="date"
          value={fromIsoDate(value)}
          onValueChange={(_, date) => {
            setOpen(false);
            onChange(toIsoDate(date));
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </View>
  );
}
