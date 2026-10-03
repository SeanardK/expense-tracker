import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ScreenProps {
  title: string;
  right?: ReactNode;
  children?: ReactNode;
}

export function Screen({ title, right, children }: ScreenProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
      <View className="flex-1 bg-bg">
        <View className="min-h-14 flex-row items-center justify-between px-4 py-2">
          <Text accessibilityRole="header" className="text-[17px] font-semibold text-ink">
            {title}
          </Text>
          {right}
        </View>
        {children}
      </View>
    </SafeAreaView>
  );
}
