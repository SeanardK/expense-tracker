import { useRoute, type RouteProp } from '@react-navigation/native';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ApiError } from '@/shared/api';
import { useCategories, type Category } from '@/shared/categories';
import { confirmDelete } from '@/shared/confirm';
import { amountToTyped, apiAmount, monthLabel } from '@/shared/format';
import { useRootNavigation, type RootStackParams } from '@/shared/navigation/types';
import { useSummary, type BudgetStatus } from '@/shared/summary';
import { AmountField } from '@/shared/ui/AmountField';
import { Button } from '@/shared/ui/Button';
import { CategoryPicker } from '@/shared/ui/CategoryPicker';
import { CloseButton } from '@/shared/ui/CloseButton';
import { ErrorText } from '@/shared/ui/ErrorText';
import { Screen } from '@/shared/ui/Screen';
import { Status } from '@/shared/ui/Status';
import { useCreateBudget, useDeleteBudget, useUpdateBudget } from './data';

interface BudgetFormProps {
  month: string;
  budget?: BudgetStatus;
  available: Category[];
  onDone: () => void;
}

function BudgetForm({ month, budget, available, onDone }: BudgetFormProps) {
  const [amount, setAmount] = useState(budget ? amountToTyped(budget.limitAmount) : '');
  const [categoryId, setCategoryId] = useState<number | null>(budget?.categoryId ?? null);
  const create = useCreateBudget();
  const update = useUpdateBudget();
  const remove = useDeleteBudget();

  const failure = (budget ? update.error : create.error) ?? remove.error;
  const problem = failure instanceof ApiError ? failure : null;
  const fields = problem?.fields ?? {};
  const general = problem && Object.keys(fields).length === 0 ? problem.message : '';
  const pending = create.isPending || update.isPending || remove.isPending;
  const ready = Number(apiAmount(amount)) > 0 && categoryId !== null && !pending;

  const save = () => {
    const limitAmount = apiAmount(amount);
    if (budget) update.mutate({ id: budget.budgetId, limitAmount }, { onSuccess: onDone });
    else if (categoryId !== null) create.mutate({ categoryId, month, limitAmount }, { onSuccess: onDone });
  };

  return (
    <View className="px-4 pb-6">
      {budget ? (
        <Text className="mb-4 text-ink">
          {budget.name}, {monthLabel(month)}
        </Text>
      ) : available.length === 0 ? (
        <Text className="mb-4 text-muted">Every category already has a budget for {monthLabel(month)}.</Text>
      ) : (
        <CategoryPicker
          categories={available}
          selectedId={categoryId}
          error={fields.categoryId}
          onSelect={setCategoryId}
        />
      )}
      <AmountField label="Monthly limit" value={amount} error={fields.limitAmount} onChange={setAmount} />
      <ErrorText message={general} />
      <Button label="Save budget" icon="check" disabled={!ready} onPress={save} />
      {budget && (
        <View className="mt-3">
          <Button
            label="Delete budget"
            variant="danger"
            icon="trash-can-outline"
            disabled={pending}
            onPress={() =>
              confirmDelete('Delete this budget?', 'Your expenses stay as they are.', () =>
                remove.mutate(budget.budgetId, { onSuccess: onDone }),
              )
            }
          />
        </View>
      )}
    </View>
  );
}

export function BudgetFormScreen() {
  const navigation = useRootNavigation();
  const { month, budgetId } = useRoute<RouteProp<RootStackParams, 'BudgetForm'>>().params;
  const summary = useSummary(month);
  const categories = useCategories();
  const close = () => navigation.goBack();

  const body = () => {
    if (!summary.data || !categories.data) {
      const failed = summary.error ?? categories.error;
      if (failed) {
        return (
          <Status
            title="Could not load the form"
            text={failed.message}
            onRetry={() => void Promise.all([summary.refetch(), categories.refetch()])}
          />
        );
      }
      return <Status loading />;
    }
    const budgeted = new Set(summary.data.budgets.map((item) => item.categoryId));
    const budget = summary.data.budgets.find((item) => item.budgetId === budgetId);
    if (budgetId !== undefined && !budget) return <Status title="That budget was not found." />;
    return (
      <BudgetForm
        month={month}
        budget={budget}
        available={categories.data.filter((category) => !budgeted.has(category.id))}
        onDone={close}
      />
    );
  };

  return (
    <Screen title={budgetId === undefined ? 'New budget' : 'Edit budget'} right={<CloseButton onPress={close} />}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {body()}
      </ScrollView>
    </Screen>
  );
}
