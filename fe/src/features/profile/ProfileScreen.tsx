import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useCategories, useDeleteCategory, type Category } from '@/shared/categories';
import { confirmDelete } from '@/shared/confirm';
import { fromIsoDate, monthLabel, toMonth } from '@/shared/format';
import { colors } from '@/shared/theme';
import { Button } from '@/shared/ui/Button';
import { CategoryBadge } from '@/shared/ui/CategoryBadge';
import { ErrorText } from '@/shared/ui/ErrorText';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { Status } from '@/shared/ui/Status';
import { useAuth } from '@/shared/useAuth';

export function ProfileScreen() {
  const { state, signOut } = useAuth();
  const categories = useCategories();
  const remove = useDeleteCategory();
  const [leaving, setLeaving] = useState(false);
  if (state.status !== 'signedIn') return null;
  const { user } = state;

  const askToDelete = (category: Category) =>
    confirmDelete(
      `Delete ${category.name}?`,
      'Its expenses stay without a category, and its budgets are removed.',
      () => remove.mutate(category.id),
    );

  return (
    <Screen title="Profile">
      <ScrollView>
        <View className="min-h-14 flex-row items-center gap-3 border-b border-line px-4 py-3">
          <View className="h-9 w-9 items-center justify-center rounded bg-raised">
            <Icon name="account-outline" color={colors.accent} />
          </View>
          <View className="flex-1">
            <Text className="text-ink">{user.email}</Text>
            <Text className="text-[13px] text-muted">
              Joined {monthLabel(toMonth(fromIsoDate(user.createdAt.slice(0, 10))))}
            </Text>
          </View>
        </View>

        <Text accessibilityRole="header" className="px-4 pb-1 pt-5 text-[13px] font-semibold text-muted">
          Your categories
        </Text>
        {categories.isPending && <Status loading />}
        {categories.isError && !categories.data && (
          <Status
            title="Could not load categories"
            text={categories.error.message}
            onRetry={() => void categories.refetch()}
          />
        )}
        {categories.data?.map((category) => (
          <View key={category.id} className="min-h-14 flex-row items-center gap-3 border-b border-line px-4 py-2">
            <CategoryBadge name={category.name} color={category.color} />
            <Text className="flex-1 text-ink">{category.name}</Text>
            {category.isPredefined ? (
              <Text className="text-[13px] text-muted">Built in</Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete ${category.name}`}
                disabled={remove.isPending}
                onPress={() => askToDelete(category)}
                className="h-12 w-12 items-center justify-center"
              >
                <Icon name="trash-can-outline" />
              </Pressable>
            )}
          </View>
        ))}

        <View className="p-4 pt-6">
          <ErrorText message={remove.error?.message} />
          <Button
            label={leaving ? 'Signing out' : 'Sign out'}
            variant="line"
            icon="logout"
            disabled={leaving}
            onPress={() => {
              setLeaving(true);
              void signOut();
            }}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
