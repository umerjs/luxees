import { createContext, useContext, useEffect, useState, useCallback, ReactNode, useRef } from 'react';
import { User, Session, AuthChangeEvent } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Session storage keys for backup persistence
const SESSION_BACKUP_KEY = 'auth_session_backup';
const SESSION_TIMESTAMP_KEY = 'auth_session_timestamp';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const initializationComplete = useRef(false);
  const refreshAttempted = useRef(false);

  // Backup session to sessionStorage as fallback
  const backupSession = useCallback((sess: Session | null) => {
    try {
      if (sess) {
        sessionStorage.setItem(SESSION_BACKUP_KEY, JSON.stringify({
          access_token: sess.access_token,
          refresh_token: sess.refresh_token,
          expires_at: sess.expires_at,
        }));
        sessionStorage.setItem(SESSION_TIMESTAMP_KEY, Date.now().toString());
      } else {
        sessionStorage.removeItem(SESSION_BACKUP_KEY);
        sessionStorage.removeItem(SESSION_TIMESTAMP_KEY);
      }
    } catch (e) {
      // SessionStorage might not be available
      logger.warn('Could not backup session', e);
    }
  }, []);

  // Try to recover session from backup
  const tryRecoverSession = useCallback(async (): Promise<boolean> => {
    try {
      const backup = sessionStorage.getItem(SESSION_BACKUP_KEY);
      const timestamp = sessionStorage.getItem(SESSION_TIMESTAMP_KEY);
      
      if (!backup || !timestamp) return false;
      
      // Only use backup if it's less than 5 minutes old
      const age = Date.now() - parseInt(timestamp, 10);
      if (age > 5 * 60 * 1000) {
        sessionStorage.removeItem(SESSION_BACKUP_KEY);
        sessionStorage.removeItem(SESSION_TIMESTAMP_KEY);
        return false;
      }

      const { refresh_token } = JSON.parse(backup);
      if (refresh_token) {
        const { data, error } = await supabase.auth.refreshSession({ refresh_token });
        if (!error && data.session) {
          logger.info('Session recovered from backup');
          return true;
        }
      }
    } catch (e) {
      logger.warn('Failed to recover session from backup', e);
    }
    return false;
  }, []);

  // Handle session updates from auth state changes
  const handleSessionUpdate = useCallback((newSession: Session | null, event?: AuthChangeEvent) => {
    const previousUser = user;
    
    setSession(newSession);
    setUser(newSession?.user ?? null);
    backupSession(newSession);
    
    // Log session changes for debugging
    if (event) {
      if (event === 'SIGNED_IN') {
        logger.info('User signed in', { userId: newSession?.user?.id });
      } else if (event === 'SIGNED_OUT') {
        logger.info('User signed out', { previousUserId: previousUser?.id });
      } else if (event === 'TOKEN_REFRESHED') {
        logger.info('Token refreshed successfully', { userId: newSession?.user?.id });
      }
    }
  }, [user, backupSession]);

  // Refresh session manually
  const refreshSession = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        logger.error('Manual session refresh failed', error);
        // If refresh fails, try to get a new session
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          handleSessionUpdate(null);
        }
      } else if (data.session) {
        handleSessionUpdate(data.session, 'TOKEN_REFRESHED');
      }
    } catch (error) {
      logger.error('Error refreshing session', error);
    }
  }, [handleSessionUpdate]);

  // Sign out function
  const signOut = useCallback(async () => {
    try {
      // Clear backup before signing out
      sessionStorage.removeItem(SESSION_BACKUP_KEY);
      sessionStorage.removeItem(SESSION_TIMESTAMP_KEY);
      
      await supabase.auth.signOut();
      handleSessionUpdate(null, 'SIGNED_OUT');
    } catch (error) {
      logger.error('Error signing out', error);
      // Force clear state even if signOut fails
      handleSessionUpdate(null);
    }
  }, [handleSessionUpdate]);

  useEffect(() => {
    // Prevent multiple initialization
    if (initializationComplete.current) return;

    let isMounted = true;

    const initializeAuth = async () => {
      try {
        // 1. Set up auth state listener FIRST (critical for proper event handling)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (event: AuthChangeEvent, currentSession: Session | null) => {
            if (!isMounted) return;

            // Handle the auth state change synchronously first
            handleSessionUpdate(currentSession, event);
            
            // For certain events, we might want to do additional work
            if (event === 'SIGNED_OUT') {
              // Clear any cached data
              sessionStorage.removeItem(SESSION_BACKUP_KEY);
              sessionStorage.removeItem(SESSION_TIMESTAMP_KEY);
            }
            
            setIsLoading(false);
            initializationComplete.current = true;
          }
        );

        // 2. THEN check for existing session
        const { data: { session: existingSession }, error: sessionError } = await supabase.auth.getSession();

        if (!isMounted) {
          subscription.unsubscribe();
          return;
        }

        if (sessionError) {
          logger.error('Error getting initial session', sessionError);
          
          // Try to recover from backup if available
          if (!refreshAttempted.current) {
            refreshAttempted.current = true;
            const recovered = await tryRecoverSession();
            if (!recovered) {
              setIsLoading(false);
            }
            // If recovered, the auth state change listener will handle the update
          } else {
            setIsLoading(false);
          }
        } else if (existingSession) {
          // Session exists, update state
          handleSessionUpdate(existingSession);
          
          // Check if token is close to expiring (within 5 minutes)
          if (existingSession.expires_at) {
            const expiresAt = existingSession.expires_at * 1000;
            const fiveMinutes = 5 * 60 * 1000;
            
            if (expiresAt - Date.now() < fiveMinutes) {
              // Token is close to expiring, refresh it
              logger.info('Token close to expiry, refreshing...');
              const { data: refreshData } = await supabase.auth.refreshSession();
              if (refreshData.session && isMounted) {
                handleSessionUpdate(refreshData.session, 'TOKEN_REFRESHED');
              }
            }
          }
          setIsLoading(false);
          initializationComplete.current = true;
        } else {
          // No session, try recovery
          if (!refreshAttempted.current) {
            refreshAttempted.current = true;
            const recovered = await tryRecoverSession();
            if (!recovered && isMounted) {
              setIsLoading(false);
              initializationComplete.current = true;
            }
          } else {
            setIsLoading(false);
            initializationComplete.current = true;
          }
        }

        // Set up periodic token refresh check (every 4 minutes)
        const refreshInterval = setInterval(async () => {
          if (!isMounted) return;
          
          const { data: { session: currentSession } } = await supabase.auth.getSession();
          if (currentSession?.expires_at) {
            const expiresAt = currentSession.expires_at * 1000;
            const fiveMinutes = 5 * 60 * 1000;
            
            if (expiresAt - Date.now() < fiveMinutes) {
              logger.info('Proactive token refresh');
              await supabase.auth.refreshSession();
            }
          }
        }, 4 * 60 * 1000); // Check every 4 minutes

        return () => {
          isMounted = false;
          subscription.unsubscribe();
          clearInterval(refreshInterval);
        };
      } catch (error) {
        logger.error('Auth initialization error', error);
        if (isMounted) {
          setIsLoading(false);
          initializationComplete.current = true;
        }
      }
    };

    initializeAuth();

    return () => {
      isMounted = false;
    };
  }, [handleSessionUpdate, tryRecoverSession]);

  // Handle visibility change - refresh session when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'visible' && session) {
        // Check if session needs refresh when user returns to tab
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        
        if (!currentSession && session) {
          // Session was lost, try to recover
          logger.warn('Session lost while tab was hidden, attempting recovery');
          const recovered = await tryRecoverSession();
          if (!recovered) {
            handleSessionUpdate(null, 'SIGNED_OUT');
          }
        } else if (currentSession?.expires_at) {
          const expiresAt = currentSession.expires_at * 1000;
          const tenMinutes = 10 * 60 * 1000;
          
          if (expiresAt - Date.now() < tenMinutes) {
            await supabase.auth.refreshSession();
          }
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [session, handleSessionUpdate, tryRecoverSession]);

  // Handle online/offline - refresh session when coming back online
  useEffect(() => {
    const handleOnline = async () => {
      if (session) {
        logger.info('Network restored, checking session');
        await refreshSession();
      }
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [session, refreshSession]);

  const value: AuthContextType = {
    user,
    session,
    isLoading,
    isAuthenticated: !!session,
    signOut,
    refreshSession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
