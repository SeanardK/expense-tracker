import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { endSession, onSessionEnd, renewSession, request, startSession, type Session, type User } from './api';

export type AuthState =
  | { status: 'loading' }
  | { status: 'unreachable' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: User };

export interface Credentials {
  email: string;
  password: string;
}

interface Auth {
  state: AuthState;
  signIn: (credentials: Credentials) => Promise<void>;
  register: (credentials: Credentials) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    renewSession().then(
      (user) => {
        if (active) setState(user ? { status: 'signedIn', user } : { status: 'signedOut' });
      },
      () => {
        if (active) setState({ status: 'unreachable' });
      },
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(
    () =>
      onSessionEnd(() => {
        setState({ status: 'signedOut' });
        queryClient.clear();
      }),
    [queryClient],
  );

  const open = useCallback(async (path: string, credentials: Credentials) => {
    const { data } = await request<Session>(path, { method: 'POST', body: credentials, anonymous: true });
    await startSession(data);
    setState({ status: 'signedIn', user: data.user });
  }, []);

  const signOut = useCallback(async () => {
    await endSession();
    queryClient.clear();
    setState({ status: 'signedOut' });
  }, [queryClient]);

  const auth = useMemo<Auth>(
    () => ({
      state,
      signIn: (credentials) => open('/auth/login', credentials),
      register: (credentials) => open('/auth/register', credentials),
      signOut,
      retry: () => {
        setState({ status: 'loading' });
        setAttempt((value) => value + 1);
      },
    }),
    [state, open, signOut],
  );

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is missing.');
  return auth;
}
