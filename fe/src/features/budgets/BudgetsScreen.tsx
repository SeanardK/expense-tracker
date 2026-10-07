import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { rupiah, toMonth } from '@/shared/format';
import { useRootNavigation } from '@/shared/navigation/types';
import { useSummary, type BudgetStatus } from '@/shared/summary';
import { BudgetProgress } from '@/shared/ui/BudgetProgress';
import { Button } from '@/shared/ui/Button';
import { MonthStepper } from '@/shared/ui/MonthStepper';
import { Screen } from '@/shared/ui/Screen';
import { Status } from '@/shared/ui/Status';

function totalRemaining(budgets: BudgetStatus[]): string {
  const cents = budgets.reduce((sum, budget) => sum + Math.round(Number(budget.remaining) * 100), 0);
  return (cents / 100).toFixed(2);
}

export function BudgetsScreen() {
  const navigation = useRootNavigation();
  const [month, setMonth] = useState(() => toMonth(new Date()));
  const summary = useSummary(month);
  const budgets = summary.data?.budgets;

  const body = () => {
    if (!budgets) {
      if (summary.isError) {
        return (
          <Status title="Could not load budgets" text={summary.error.message} onRetry={() => void summary.refetch()} />
        );
      }
      return <Status loading />;
    }
    const left = totalRemaining(budgets);
    const over = left.startsWith('-');
    return (
      <>
        {budgets.length === 0 ? (
          <Status title="No budgets for this month" text="Set a limit for a category to track it." />
        ) : (
          <>
            <View className="px-4 pb-4">
              <Text className="text-[13px] text-muted">{over ? 'Over across all budgets' : 'Left across all budgets'}</Text>
              <Text className={`text-4xl font-semibold ${over ? 'text-over' : 'text-ink'}`}>
                {rupiah(over ? left.slice(1) : left)}
              </Text>
            </View>
            {budgets.map((budget) => (
              <BudgetProgress
                key={budget.budgetId}
                budget={budget}
                detailed
                onPress={() => navigation.navigate('BudgetForm', { month, budgetId: budget.budgetId })}
              />
            ))}
          </>
        )}
        <View className="p-4">
          <Button
            label="Add a budget"
            variant="line"
            icon="plus"
            onPress={() => navigation.navigate('BudgetForm', { month })}
          />
        </View>
      </>
    );
  };

  return (
    <Screen title="Budgets" right={<MonthStepper month={month} onChange={setMonth} />}>
      <ScrollView>{body()}</ScrollView>
    </Screen>
  );
}
