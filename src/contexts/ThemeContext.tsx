
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Mirrors the signed-in choice on this device so index.html can apply night before first paint.
const rememberTheme = (theme: 'light' | 'dark') => {
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Storage can be unavailable (private mode); the saved preference still applies after load.
  }
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<'light' | 'dark'>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  );
  const { user } = useAuth();
  const { toast } = useToast();

  const userId = user?.id;
  useEffect(() => {
    // Load theme from user preferences or localStorage
    const loadTheme = async () => {
      if (userId) {
        try {
          const { data } = await supabase
            .from('user_preferences')
            .select('theme')
            .eq('user_id', userId)
            .single();
          
          if (data?.theme) {
            setThemeState(data.theme as 'light' | 'dark');
            document.documentElement.classList.toggle('dark', data.theme === 'dark');
            rememberTheme(data.theme as 'light' | 'dark');
          }
        } catch (error) {
          if (import.meta.env.DEV) {
            console.error('Error loading theme:', error);
          }
        }
      } else {
        const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
        if (savedTheme) {
          setThemeState(savedTheme);
          document.documentElement.classList.toggle('dark', savedTheme === 'dark');
        }
      }
    };

    void loadTheme();
  }, [userId]);

  const setTheme = async (newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
    
    if (user) {
      rememberTheme(newTheme);
      try {
        const { error } = await supabase
          .from('user_preferences')
          .upsert({
            user_id: user.id,
            theme: newTheme
          }, { onConflict: 'user_id' });
        if (error) throw error;
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error('Error saving theme:', error);
        }
        toast({ title: 'Theme could not be saved', description: 'Your current view is updated, but this preference may not persist after reloading.', variant: 'destructive' });
      }
    } else {
      localStorage.setItem('theme', newTheme);
    }
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    void setTheme(newTheme);
  };

  const value = {
    theme,
    toggleTheme,
    setTheme
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
