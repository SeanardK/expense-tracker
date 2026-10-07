import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View } from 'react-native';
import { LoginScreen } from '@/features/auth/LoginScreen';
import { RegisterScreen } from '@/features/auth/RegisterScreen';
import { BudgetFormScreen } from '@/features/budgets/BudgetFormScreen';
import { ExpenseFormScreen } from '@/features/expenses/ExpenseFormScreen';
import { colors } from '@/shared/theme';
import { Status } from '@/shared/ui/Status';
import { useAuth } from '@/shared/useAuth';
import { Tabs } from './Tabs';
import type { RootStackParams } from './types';

const Stack = createNativeStackNavigator<RootStackParams>();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, border: colors.line },
};

export function RootNavigator() {
  const { state, retry } = useAuth();

  if (state.status === 'loading' || state.status === 'unreachable') {
    return (
      <View className="flex-1 justify-center bg-bg">
        {state.status === 'loading' ? (
          <Status loading />
        ) : (
          <Status title="Cannot reach the server" text="Check your connection." onRetry={retry} />
        )}
      </View>
    );
  }

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {state.status === 'signedIn' ? (
          <>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="ExpenseForm" component={ExpenseFormScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="BudgetForm" component={BudgetFormScreen} options={{ presentation: 'modal' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
