import { useRootNavigation } from '@/shared/navigation/types';
import { useAuth } from '@/shared/useAuth';
import { AuthScreen } from './AuthScreen';

export function RegisterScreen() {
  const navigation = useRootNavigation();
  const { register } = useAuth();
  return <AuthScreen mode="register" onSubmit={register} onSwitch={() => navigation.navigate('Login')} />;
}
