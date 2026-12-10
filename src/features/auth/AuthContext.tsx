import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Role } from '@/features/settings/types';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface AuthContextValue {
  session: Session | null;
  user: AuthenticatedUser | null;
  isLoading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const validRoles: Role[] = ['admin', 'leader', 'pic', 'finance', 'viewer'];
const AuthContext = createContext<AuthContextValue | null>(null);

async function getActiveUser(session: Session): Promise<AuthenticatedUser> {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, display_name, email, role, is_active')
    .eq('id', session.user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load your account profile: ${error.message}`);
  }
  if (!profile || !profile.is_active || !validRoles.includes(profile.role as Role)) {
    throw new Error('This account is not active or has no valid role. Contact an administrator.');
  }

  return {
    id: profile.id,
    name: profile.display_name?.trim() || profile.email,
    email: profile.email,
    role: profile.role as Role,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const verifiedUserRef = useRef<AuthenticatedUser | null>(null);

  const applySession = useCallback(async (nextSession: Session | null, event?: string) => {
    const requestId = ++requestIdRef.current;
    setSession(nextSession);
    setError(null);

    if (!nextSession) {
      verifiedUserRef.current = null;
      setUser(null);
      setIsLoading(false);
      return;
    }

    // Avoid unmounting the app on token refresh or duplicate INITIAL_SESSION for the same verified user
    if (
      verifiedUserRef.current &&
      verifiedUserRef.current.id === nextSession.user.id &&
      (event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION' || event === 'SIGNED_IN')
    ) {
      setUser(verifiedUserRef.current);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const activeUser = await getActiveUser(nextSession);
      if (requestId !== requestIdRef.current) return;
      verifiedUserRef.current = activeUser;
      setUser(activeUser);
    } catch (cause) {
      if (requestId !== requestIdRef.current) return;
      verifiedUserRef.current = null;
      setUser(null);
      setError(cause instanceof Error ? cause.message : 'Could not verify your account.');
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (active) void applySession(nextSession, event);
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError(`Could not restore your session: ${sessionError.message}`);
        setIsLoading(false);
        return;
      }
      void applySession(data.session, 'INITIAL_SESSION');
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [applySession]);

  const signIn = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError || !data.session) {
      setIsLoading(false);
      throw new Error('Email or password is incorrect.');
    }

    try {
      const activeUser = await getActiveUser(data.session);
      verifiedUserRef.current = activeUser;
      setSession(data.session);
      setUser(activeUser);
      setError(null);
    } catch (cause) {
      const { error: signOutError } = await supabase.auth.signOut();
      verifiedUserRef.current = null;
      setSession(null);
      setUser(null);
      setIsLoading(false);
      if (signOutError) {
        throw new Error('Account verification failed and sign-out could not be completed. Close this browser session and contact an administrator.');
      }
      throw cause;
    }
    setIsLoading(false);
  }, []);

  const signOut = useCallback(async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      throw new Error(`Could not sign out: ${signOutError.message}`);
    }
    verifiedUserRef.current = null;
    setSession(null);
    setUser(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return (
    <AuthContext.Provider value={{ session, user, isLoading, error, signIn, signOut }}>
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
