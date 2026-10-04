import { Pressable, ScrollView } from 'react-native';
import { useRootNavigation } from '@/shared/navigation/types';
import { colors } from '@/shared/theme';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { useCreateExpense } from './data';
import { ExpenseForm } from './ExpenseForm';

export function ExpenseFormScreen() {
  const navigation = useRootNavigation();
  const create = useCreateExpense();

  return (
    <Screen
      title="New expense"
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => navigation.goBack()}
          className="h-12 w-12 items-center justify-center"
        >
          <Icon name="close" size={22} color={colors.ink} />
        </Pressable>
      }
    >
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <ExpenseForm
          pending={create.isPending}
          error={create.error}
          onSubmit={(draft) => create.mutate(draft, { onSuccess: () => navigation.goBack() })}
        />
      </ScrollView>
    </Screen>
  );
}
