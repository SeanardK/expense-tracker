import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '@/shared/api';
import { Button } from '@/shared/ui/Button';
import { ErrorText } from '@/shared/ui/ErrorText';
import { Icon } from '@/shared/ui/Icon';
import { TextField } from '@/shared/ui/TextField';
import type { Credentials } from '@/shared/useAuth';

const copy = {
  signIn: { title: 'Sign in', prompt: 'New here?', other: 'Create an account' },
  register: { title: 'Create an account', prompt: 'Already registered?', other: 'Sign in' },
};

interface AuthScreenProps {
  mode: keyof typeof copy;
  onSubmit: (credentials: Credentials) => Promise<void>;
  onSwitch: () => void;
}

export function AuthScreen({ mode, onSubmit, onSwitch }: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<ApiError | null>(null);
  const { title, prompt, other } = copy[mode];

  const wrong = problem?.code === 'ERR_UNAUTHORIZED';
  const taken = problem?.code === 'ERR_CONFLICT';
  const emailError = taken ? problem.message : problem?.fields.email;
  const passwordError = wrong ? problem.message : problem?.fields.password;
  const general = problem && !wrong && !taken && problem.code !== 'ERR_VALIDATION' ? problem.message : '';

  const submit = async () => {
    setPending(true);
    setProblem(null);
    try {
      await onSubmit({ email: email.trim(), password });
    } catch (error) {
      setProblem(error instanceof ApiError ? error : new ApiError(0, 'ERR_INTERNAL', 'Something went wrong.'));
      setPending(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 80 }}>
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 bg-accent" />
            <Text className="text-[17px] font-semibold text-ink">Expenses</Text>
          </View>
          <Text accessibilityRole="header" className="mb-6 mt-4 text-2xl font-semibold text-ink">
            {title}
          </Text>
          <TextField
            label="Email"
            icon="email-outline"
            value={email}
            onChangeText={setEmail}
            error={emailError}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />
          <TextField
            label="Password"
            icon="lock-outline"
            value={password}
            onChangeText={setPassword}
            error={passwordError}
            secureTextEntry={!visible}
            autoCapitalize="none"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            trailing={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={visible ? 'Hide password' : 'Show password'}
                onPress={() => setVisible((value) => !value)}
                className="h-12 w-10 items-center justify-center"
              >
                <Icon name={visible ? 'eye-off-outline' : 'eye-outline'} />
              </Pressable>
            }
          />
          <ErrorText message={general} />
          <View className="mt-2">
            <Button label={pending ? 'Please wait' : title} onPress={submit} disabled={pending} />
          </View>
          <View className="mt-2 flex-row items-center gap-1">
            <Text className="text-[13px] text-muted">{prompt}</Text>
            <Pressable accessibilityRole="button" onPress={onSwitch} className="min-h-12 justify-center">
              <Text className="text-[13px] font-semibold text-accent">{other}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
