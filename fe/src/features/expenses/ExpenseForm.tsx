import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { ApiError } from '@/shared/api';
import { useCategories } from '@/shared/categories';
import { amountToTyped, apiAmount, toIsoDate, typedAmount } from '@/shared/format';
import { colors } from '@/shared/theme';
import { Button } from '@/shared/ui/Button';
import { CategoryPicker } from '@/shared/ui/CategoryPicker';
import { DateField } from '@/shared/ui/DateField';
import { ErrorText } from '@/shared/ui/ErrorText';
import { Status } from '@/shared/ui/Status';
import { TextField } from '@/shared/ui/TextField';
import type { ExpenseDraft } from './data';
import { NewCategory } from './NewCategory';

interface ExpenseFormProps {
  initial?: ExpenseDraft;
  pending?: boolean;
  error?: unknown;
  onSubmit: (draft: ExpenseDraft) => void;
}

export function ExpenseForm({ initial, pending, error, onSubmit }: ExpenseFormProps) {
  const categories = useCategories();
  const [amount, setAmount] = useState(initial ? amountToTyped(initial.amount) : '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? null);
  const [date, setDate] = useState(initial?.date ?? toIsoDate(new Date()));
  const [note, setNote] = useState(initial?.note ?? '');
  const [adding, setAdding] = useState(false);

  if (!categories.data) {
    if (categories.isError) {
      return (
        <Status title="Could not load categories" text={categories.error.message} onRetry={() => void categories.refetch()} />
      );
    }
    return <Status loading />;
  }

  const problem = error instanceof ApiError ? error : null;
  const fields = problem?.fields ?? {};
  const general = problem && Object.keys(fields).length === 0 ? problem.message : '';
  const ready = Number(apiAmount(amount)) > 0 && (categoryId !== null || Boolean(initial)) && !pending;

  return (
    <View className="px-4 pb-6">
      <View className="mb-4">
        <Text className="mb-1.5 text-[13px] text-muted">Amount</Text>
        <View
          className={`min-h-[72px] flex-row items-center rounded border px-3 ${fields.amount ? 'border-over' : 'border-field'}`}
        >
          <Text className="mr-2 text-[28px] font-semibold text-muted">Rp</Text>
          <TextInput
            accessibilityLabel="Amount in rupiah"
            accessibilityHint={fields.amount}
            value={amount}
            onChangeText={(text) => setAmount(typedAmount(text))}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.muted}
            autoFocus={!initial}
            className="flex-1 text-[32px] font-semibold text-ink"
          />
        </View>
        <ErrorText message={fields.amount} />
      </View>

      <CategoryPicker
        categories={categories.data}
        selectedId={categoryId}
        error={fields.categoryId}
        onSelect={setCategoryId}
        onNew={() => setAdding(true)}
      />
      {adding && (
        <NewCategory
          onDone={(created) => {
            setAdding(false);
            if (created) setCategoryId(created.id);
          }}
        />
      )}

      <DateField label="Date" value={date} error={fields.date} onChange={setDate} />
      <TextField
        label="Note (optional)"
        icon="text"
        value={note}
        onChangeText={setNote}
        maxLength={500}
        error={fields.note}
      />
      <ErrorText message={general} />
      <Button
        label={pending ? 'Saving' : 'Save expense'}
        icon="check"
        disabled={!ready}
        onPress={() => onSubmit({ categoryId, amount: apiAmount(amount), date, note: note.trim() || null })}
      />
    </View>
  );
}
