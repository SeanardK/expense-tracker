import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ApiError } from '@/shared/api';
import { categoryColors, useCreateCategory, type Category } from '@/shared/categories';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { TextField } from '@/shared/ui/TextField';

const colorNames = ['Orange', 'Blue', 'Pink', 'Yellow', 'Green', 'Grey'];

export function NewCategory({ onDone }: { onDone: (created?: Category) => void }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(categoryColors[0]!);
  const create = useCreateCategory();
  const problem = create.error instanceof ApiError ? create.error : null;

  const save = () => create.mutate({ name, color }, { onSuccess: onDone });

  return (
    <View className="mb-4 rounded border border-line p-3">
      <TextField
        label="Category name"
        icon="tag-outline"
        value={name}
        onChangeText={setName}
        maxLength={100}
        error={problem?.fields.name ?? problem?.message}
      />
      <View className="mb-3 flex-row flex-wrap gap-2">
        {categoryColors.map((value, index) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`${colorNames[index]} colour`}
            accessibilityState={{ selected: value === color }}
            onPress={() => setColor(value)}
            className={`h-12 w-12 items-center justify-center rounded border ${value === color ? 'border-ink' : 'border-transparent'}`}
          >
            <View className="h-7 w-7 items-center justify-center rounded" style={{ backgroundColor: value }}>
              {value === color && <Icon name="check" size={18} color="#000000" />}
            </View>
          </Pressable>
        ))}
      </View>
      <Button label="Add category" icon="plus" onPress={save} disabled={!name.trim() || create.isPending} />
      <Pressable accessibilityRole="button" onPress={() => onDone()} className="min-h-12 items-center justify-center">
        <Text className="text-muted">Cancel</Text>
      </Pressable>
    </View>
  );
}
