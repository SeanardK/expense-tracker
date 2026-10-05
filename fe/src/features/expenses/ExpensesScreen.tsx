import { useState } from 'react';
import { RefreshControl, SectionList, Text, View } from 'react-native';
import { useCategories } from '@/shared/categories';
import { rupiah } from '@/shared/format';
import { useRootNavigation } from '@/shared/navigation/types';
import { colors } from '@/shared/theme';
import { Screen } from '@/shared/ui/Screen';
import { Status } from '@/shared/ui/Status';
import { useExpenseList } from './data';
import { ExpenseRow } from './ExpenseRow';
import { Filters, initialFilter } from './Filters';
import { groupByDay } from './group';

export function ExpensesScreen() {
  const navigation = useRootNavigation();
  const [filter, setFilter] = useState(initialFilter);
  const categories = useCategories();
  const list = useExpenseList(filter, filter.endDate >= filter.startDate);

  const expenses = list.data?.pages.flatMap((page) => page.data) ?? [];
  const meta = list.data?.pages[0]?.meta;
  const byId = new Map(categories.data?.map((category) => [category.id, category]));

  return (
    <Screen
      title="Expenses"
      right={meta && <Text className="text-[13px] text-muted">{meta.total === 1 ? '1 item' : `${meta.total} items`}</Text>}
    >
      <SectionList
        testID="expense-list"
        sections={groupByDay(expenses)}
        keyExtractor={(expense) => String(expense.id)}
        stickySectionHeadersEnabled={false}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching && !list.isFetchingNextPage}
            onRefresh={() => void list.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.raised}
          />
        }
        ListHeaderComponent={
          <View>
            <Filters filter={filter} categories={categories.data ?? []} onChange={setFilter} />
            {meta && (
              <View className="px-4">
                <Text className="text-[13px] text-muted">Total for these filters</Text>
                <Text className="text-[22px] font-semibold text-ink">{rupiah(meta.totalAmount)}</Text>
              </View>
            )}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View className="flex-row justify-between px-4 pb-2 pt-5">
            <Text accessibilityRole="header" className="text-[13px] font-semibold text-muted">
              {section.title}
            </Text>
            <Text className="text-[13px] font-semibold text-muted">{rupiah(section.total)}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <ExpenseRow
            expense={item}
            category={item.categoryId ? byId.get(item.categoryId) : undefined}
            onPress={() => navigation.navigate('ExpenseForm', { expenseId: item.id })}
          />
        )}
        ListEmptyComponent={
          list.isPending ? (
            <Status loading />
          ) : list.isError ? (
            <Status title="Could not load expenses" text={list.error.message} onRetry={() => void list.refetch()} />
          ) : (
            <Status title="Nothing here" text="No expenses match these filters." />
          )
        }
        ListFooterComponent={list.isFetchingNextPage ? <Status loading /> : undefined}
      />
    </Screen>
  );
}
