import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { rupiah, toMonth } from '@/shared/format';
import { useSummary } from '@/shared/summary';
import { colors } from '@/shared/theme';
import { BudgetProgress } from '@/shared/ui/BudgetProgress';
import { MonthStepper } from '@/shared/ui/MonthStepper';
import { Screen } from '@/shared/ui/Screen';
import { Status } from '@/shared/ui/Status';
import { Breakdown } from './Breakdown';

export function HomeScreen() {
  const [month, setMonth] = useState(() => toMonth(new Date()));
  const summary = useSummary(month);
  const data = summary.data;

  const body = () => {
    if (!data) {
      if (summary.isError) {
        return (
          <Status title="Could not load the overview" text={summary.error.message} onRetry={() => void summary.refetch()} />
        );
      }
      return <Status loading />;
    }
    return (
      <>
        <View className="px-4 pb-4">
          <Text className="text-[13px] text-muted">Spent this month</Text>
          <Text className="text-4xl font-semibold text-ink">{rupiah(data.total)}</Text>
        </View>
        {data.byCategory.length === 0 ? (
          <Status title="No spending yet" text="Add an expense with the plus button." />
        ) : (
          <Breakdown categories={data.byCategory} total={data.total} />
        )}
        {data.budgets.length > 0 && (
          <>
            <Text accessibilityRole="header" className="px-4 pb-1 pt-5 text-[13px] font-semibold text-muted">
              Budgets
            </Text>
            {data.budgets.map((budget) => (
              <BudgetProgress key={budget.budgetId} budget={budget} />
            ))}
          </>
        )}
      </>
    );
  };

  return (
    <Screen title="Overview" right={<MonthStepper month={month} onChange={setMonth} />}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={summary.isRefetching}
            onRefresh={() => void summary.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.raised}
          />
        }
      >
        {body()}
      </ScrollView>
    </Screen>
  );
}
