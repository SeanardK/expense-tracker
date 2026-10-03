export type RootStackParams = {
  Tabs: undefined;
  ExpenseForm: { expenseId?: number } | undefined;
};

export type TabParams = {
  Home: undefined;
  Expenses: undefined;
  Add: undefined;
  Budgets: undefined;
  Profile: undefined;
};

declare module '@react-navigation/native' {
  interface Register {
    RootParamList: RootStackParams;
  }
}
