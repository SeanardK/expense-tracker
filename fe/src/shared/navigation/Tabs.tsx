import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { BudgetsScreen } from '@/features/budgets/BudgetsScreen';
import { HomeScreen } from '@/features/dashboard/HomeScreen';
import { ExpensesScreen } from '@/features/expenses/ExpensesScreen';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { colors } from '@/shared/theme';
import type { TabParams } from './types';

const Tab = createBottomTabNavigator<TabParams>();

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const icon = (name: IconName) =>
  function TabIcon({ color }: { color: string }) {
    return <MaterialCommunityIcons name={name} size={22} color={color} />;
  };

const Nothing = () => null;

export function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: icon('home-variant-outline') }} />
      <Tab.Screen
        name="Expenses"
        component={ExpensesScreen}
        options={{ tabBarIcon: icon('format-list-bulleted') }}
      />
      <Tab.Screen
        name="Add"
        component={Nothing}
        options={({ navigation }) => ({
          tabBarButton: () => (
            <View className="flex-1 items-center justify-center">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add expense"
                onPress={() => navigation.getParent()?.navigate('ExpenseForm')}
                className="h-12 w-12 items-center justify-center rounded bg-accent"
              >
                <MaterialCommunityIcons name="plus" size={26} color={colors.onAccent} />
              </Pressable>
            </View>
          ),
        })}
      />
      <Tab.Screen name="Budgets" component={BudgetsScreen} options={{ tabBarIcon: icon('wallet-outline') }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarIcon: icon('account-outline') }} />
    </Tab.Navigator>
  );
}
