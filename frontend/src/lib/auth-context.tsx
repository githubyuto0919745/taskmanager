import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';

import { createLocalDemoSession, type AuthSession } from '@/lib/auth';

type AuthContextValue = {
  session: AuthSession | null;
  setSession: (session: AuthSession | null) => void;
  isDemoLoginLoading: boolean;
  demoLoginError: string | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isDemoLoginLoading, setIsDemoLoginLoading] = useState(__DEV__);
  const [demoLoginError, setDemoLoginError] = useState<string | null>(null);

  useEffect(() => {
    if (!__DEV__) {
      return;
    }

    let isActive = true;
    async function loginToDemoAccount() {
      try {
        const demoSession = await createLocalDemoSession();
        if (isActive) {
          setSession(demoSession);
        }
      } catch (loginError) {
        if (isActive) {
          setDemoLoginError(
            loginError instanceof Error
              ? loginError.message
              : 'Local demo sign-in failed.',
          );
        }
      } finally {
        if (isActive) {
          setIsDemoLoginLoading(false);
        }
      }
    }

    void loginToDemoAccount();
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{ session, setSession, isDemoLoginLoading, demoLoginError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
