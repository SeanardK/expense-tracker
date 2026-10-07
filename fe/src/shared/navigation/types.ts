import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type RootStackParams = {
  Login: undefined;
  Register: undefined;
  Tabs: undefined;
  ExpenseForm: { expenseId?: number } | undefined;
  BudgetForm: { month: string; budgetId?: number };
};

export type TabParams = {
  Home: undefined;
  Expenses: undefined;
  Add: undefined;
  Budgets: undefined;
  Profile: undefined;
};

export const useRootNavigation = () => useNavigation<NativeStackNavigationProp<RootStackParams>>();
