import { Text, View } from 'react-native';
import { colors } from '@/shared/theme';
import { Icon } from './Icon';

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View className="mt-1 flex-row items-center gap-1" accessibilityLiveRegion="polite">
      <Icon name="alert-circle-outline" size={16} color={colors.over} />
      <Text className="flex-1 text-[13px] text-over">{message}</Text>
    </View>
  );
}
