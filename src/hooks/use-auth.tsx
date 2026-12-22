import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { btn, card } from "@/components/site-shell";

type Auth = { user: User | null; isAdmin: boolean; loading: boolean; adminLoading: boolean };
const Ctx = createContext<Auth>({ user: null, isAdmin: false, loading: true, adminLoading: true });

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Authentication request timed out")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Auth>({ user: null, isAdmin: false, loading: true, adminLoading: true });

  useEffect(() => {
    let active = true;
    let authRevision = 0;

    const loadUser = (user: User | null) => {
      if (!active) return;
      if (!user) {
        setState({ user: null, isAdmin: false, loading: false, adminLoading: false });
        return;
      }

      // Release student pages immediately; admin-role lookup must not block the whole app.
      setState({ user, isAdmin: false, loading: false, adminLoading: true });
      void withTimeout(
        Promise.resolve().then(() =>
          supabase.from("user_roles").select("role").eq("user_id", user.id),
        ),
        8000,
      )
        .then(({ data }) => {
          if (!active) return;
          setState((current) =>
            current.user?.id === user.id
              ? { ...current, isAdmin: !!data?.some((row) => row.role === "admin"), adminLoading: false }
              : current,
          );
        })
        .catch(() => {
          if (!active) return;
          setState((current) =>
            current.user?.id === user.id ? { ...current, isAdmin: false, adminLoading: false } : current,
          );
        });
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      authRevision += 1;
      loadUser(session?.user ?? null);
    });

    const initialRevision = authRevision;
    void withTimeout(supabase.auth.getSession(), 8000)
      .then(({ data }) => {
        if (active && authRevision === initialRevision) loadUser(data.session?.user ?? null);
      })
      .catch(() => {
        // A failed or stalled auth request must never leave every protected page on Loading forever.
        if (active && authRevision === initialRevision) loadUser(null);
      });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** Shows a sign-in prompt instead of the page when nobody is logged in (data itself is protected by the database). */
export function RequireAuth({ children, admin }: { children: ReactNode; admin?: boolean }) {
  const { user, isAdmin, loading, adminLoading } = useAuth();
  const { t } = useLang();
  if (loading || (admin && adminLoading)) return <div className="py-20 text-center text-sm text-muted-foreground">{t("Loading…", "লোড হচ্ছে…")}</div>;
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
