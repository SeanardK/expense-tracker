import { ActivityIndicator, Text, View } from 'react-native';
import { colors } from '@/shared/theme';
import { Button } from './Button';

interface StatusProps {
  loading?: boolean;
  title?: string;
  text?: string;
  onRetry?: () => void;
}

export function Status({ loading, title, text, onRetry }: StatusProps) {
  if (loading) {
    return (
      <View className="items-center p-8">
        <ActivityIndicator color={colors.accent} accessibilityLabel="Loading" />
      </View>
    );
  }
  return (
    <View className="px-4 py-8">
      {title && <Text className="mb-1 font-semibold text-ink">{title}</Text>}
      {text && <Text className="text-muted">{text}</Text>}
      {onRetry && (
        <View className="mt-4">
          <Button label="Try again" variant="line" icon="refresh" onPress={onRetry} />
        </View>
      )}
    </View>
  );
}
