import { useRootNavigation } from '@/shared/navigation/types';
import { useAuth } from '@/shared/useAuth';
import { AuthScreen } from './AuthScreen';

export function LoginScreen() {
  const navigation = useRootNavigation();
  const { signIn } = useAuth();
  return <AuthScreen mode="signIn" onSubmit={signIn} onSwitch={() => navigation.navigate('Register')} />;
}
