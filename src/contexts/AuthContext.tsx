
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AuthError, Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { toast } from '@/hooks/use-toast';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  signUp: (email: string, password: string, metadata?: Record<string, Json>) => Promise<{ error: AuthError | null }>;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const loggedInUserId = useRef<string | null>(null);

  const logActivity = useCallback(async (
    userId: string,
    action: string,
    description: string,
    category: string,
    metadata?: Json
  ) => {
    try {
      await supabase.rpc('log_activity', {
        p_user_id: userId,
        p_action: action,
        p_description: description,
        p_category: category,
        p_metadata: metadata ?? null
      });
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error logging activity:', error);
    }
  }, []);

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT') queryClient.clear();
        setSession(session);
        setUser(session?.user ?? null);

        if (event === 'INITIAL_SESSION') {
          loggedInUserId.current = session?.user.id ?? null;
        } else if (event === 'SIGNED_OUT') {
          loggedInUserId.current = null;
        } else if (event === 'SIGNED_IN' && session?.user && loggedInUserId.current !== session.user.id) {
          loggedInUserId.current = session.user.id;
          setTimeout(() => {
            void logActivity(session.user.id, 'user_login', 'User logged in', 'authentication');
          }, 0);
        }
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [logActivity, queryClient]);

  const signUp = async (email: string, password: string, metadata?: Record<string, Json>) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: metadata
      }
    });

    if (error) {
      toast({
        title: "Sign Up Failed",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Sign Up Successful",
        description: "Please check your email to verify your account.",
      });
    }

    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      toast({
        title: "Sign In Failed",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Welcome Back!",
        description: "You have successfully signed in.",
      });
    }

    return { error };
  };

  const signOut = async () => {
    if (user) {
      await logActivity(user.id, 'user_logout', 'User logged out', 'authentication');
    }
    
    await supabase.auth.signOut();
    toast({
      title: "Signed Out",
      description: "You have been successfully signed out.",
    });
  };

  const value = {
    user,
    session,
    signUp,
    signIn,
    signOut,
    loading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
