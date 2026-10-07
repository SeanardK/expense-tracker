import { useRoute, type RouteProp } from '@react-navigation/native';
import { ScrollView, View } from 'react-native';
import { confirmDelete } from '@/shared/confirm';
import { useRootNavigation, type RootStackParams } from '@/shared/navigation/types';
import { Button } from '@/shared/ui/Button';
import { CloseButton } from '@/shared/ui/CloseButton';
import { ErrorText } from '@/shared/ui/ErrorText';
import { Screen } from '@/shared/ui/Screen';
import { Status } from '@/shared/ui/Status';
import { useCreateExpense, useDeleteExpense, useExpense, useUpdateExpense } from './data';
import { ExpenseForm } from './ExpenseForm';

export function ExpenseFormScreen() {
  const navigation = useRootNavigation();
  const expenseId = useRoute<RouteProp<RootStackParams, 'ExpenseForm'>>().params?.expenseId;
  const expense = useExpense(expenseId);
  const create = useCreateExpense();
  const update = useUpdateExpense();
  const remove = useDeleteExpense();
  const editing = expenseId !== undefined;
  const save = editing ? update : create;
  const close = () => navigation.goBack();

  const body = () => {
    if (editing && !expense.data) {
      if (expense.isError) {
        return (
          <Status title="Could not load this expense" text={expense.error.message} onRetry={() => void expense.refetch()} />
        );
      }
      return <Status loading />;
    }
    return (
      <>
        <ExpenseForm
          initial={expense.data}
          pending={save.isPending}
          error={save.error}
          onSubmit={(draft) =>
            editing
              ? update.mutate({ id: expenseId, draft }, { onSuccess: close })
              : create.mutate(draft, { onSuccess: close })
          }
        />
        {editing && (
          <View className="px-4 pb-6">
            <Button
              label="Delete expense"
              variant="danger"
              icon="trash-can-outline"
              disabled={remove.isPending}
              onPress={() =>
                confirmDelete('Delete this expense?', 'This cannot be undone.', () =>
                  remove.mutate(expenseId, { onSuccess: close }),
                )
              }
            />
            <ErrorText message={remove.error?.message} />
          </View>
        )}
      </>
    );
  };

  return (
    <Screen
      title={editing ? 'Edit expense' : 'New expense'}
      right={<CloseButton onPress={close} />}
    >
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {body()}
      </ScrollView>
    </Screen>
  );
}
