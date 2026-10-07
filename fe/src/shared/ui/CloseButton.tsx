import { Pressable } from 'react-native';
import { colors } from '@/shared/theme';
import { Icon } from './Icon';

export function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      onPress={onPress}
      className="h-12 w-12 items-center justify-center"
    >
      <Icon name="close" size={22} color={colors.ink} />
    </Pressable>
  );
}
