import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signUp: (email: string, password: string, metadata?: { first_name?: string; last_name?: string; phone?: string; invited_org_id?: string | null; invited_role?: string }) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const isPasswordRecoveryFlow = () => {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      return window.location.pathname === "/reset-password" || hashParams.get("type") === "recovery" || hashParams.has("access_token");
    };

    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY") {
          sessionStorage.setItem("pls_session_active", "true");
        }
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        const rememberMe = localStorage.getItem("pls_remember_me");
        const sessionActive = sessionStorage.getItem("pls_session_active");
        const recoveryFlow = isPasswordRecoveryFlow();

        if (!rememberMe && !sessionActive && !recoveryFlow) {
          supabase.auth.signOut();
          return;
        }

        sessionStorage.setItem("pls_session_active", "true");
      }
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (
    email: string, 
    password: string, 
    metadata?: { first_name?: string; last_name?: string; phone?: string; invited_org_id?: string | null; invited_role?: string }
  ) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: metadata,
      },
    });
    
    return { error };
  };

  const signIn = async (email: string, password: string, rememberMe: boolean = true) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (!error) {
      if (rememberMe) {
        localStorage.setItem("pls_remember_me", "true");
        sessionStorage.setItem("pls_session_active", "true");
      } else {
        localStorage.removeItem("pls_remember_me");
        sessionStorage.setItem("pls_session_active", "true");
      }
    }
    
    return { error };
  };

  const signOut = async () => {
    localStorage.removeItem("pls_remember_me");
    sessionStorage.removeItem("pls_session_active");
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
