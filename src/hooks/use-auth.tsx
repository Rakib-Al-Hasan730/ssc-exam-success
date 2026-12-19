import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { btn, card } from "@/components/site-shell";

type Auth = { user: User | null; isAdmin: boolean; loading: boolean };
const Ctx = createContext<Auth>({ user: null, isAdmin: false, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Auth>({ user: null, isAdmin: false, loading: true });
  const requestVersion = useRef(0);

  useEffect(() => {
    let active = true;

    const load = async (user: User | null) => {
      const version = ++requestVersion.current;
      if (!user) {
        if (active && version === requestVersion.current) {
          setState({ user: null, isAdmin: false, loading: false });
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id);

        // A late role lookup for an earlier session must never overwrite a newer
        // sign-in/sign-out event. Missing/error role data fails closed for admin.
        if (!active || version !== requestVersion.current) return;
        setState({
          user,
          isAdmin: !error && !!data?.some((row) => row.role === "admin"),
          loading: false,
        });
      } catch {
        if (!active || version !== requestVersion.current) return;
        setState({ user, isAdmin: false, loading: false });
      }
    };

    void supabase.auth.getUser().then(({ data, error }) => {
      if (error) {
        if (active && requestVersion.current === 0) {
          setState({ user: null, isAdmin: false, loading: false });
        }
        return;
      }
      if (active && requestVersion.current === 0) void load(data.user);
    }).catch(() => {
      if (active && requestVersion.current === 0) {
        setState({ user: null, isAdmin: false, loading: false });
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer Supabase role queries until the auth callback has returned; this
      // avoids re-entering the Supabase client from inside its auth event handler.
      void Promise.resolve().then(() => {
        if (active) void load(session?.user ?? null);
      });
    });

    return () => {
      active = false;
      requestVersion.current += 1;
      sub.subscription.unsubscribe();
    };
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** Shows a sign-in prompt instead of the page when nobody is logged in (data itself is protected by the database). */
export function RequireAuth({ children, admin }: { children: ReactNode; admin?: boolean }) {
  const { user, isAdmin, loading } = useAuth();
  const { t } = useLang();
  if (loading) return <div className="py-20 text-center text-sm text-muted-foreground">{t("Loading…", "লোড হচ্ছে…")}</div>;
  if (!user || (admin && !isAdmin))
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className={`${card} text-center`}>
          <h1 className="font-semibold text-foreground">{!user ? t("Please log in to continue", "চালিয়ে যেতে লগইন করো") : t("Admins only", "শুধু অ্যাডমিনদের জন্য")}</h1>
          {!user && <Link to="/login" className={`${btn} mt-4`}>{t("Login", "লগইন")}</Link>}
        </div>
      </div>
    );
  return <>{children}</>;
}
