import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { btn, card } from "@/components/site-shell";

type Auth = { user: User | null; isAdmin: boolean; loading: boolean };
const Ctx = createContext<Auth>({ user: null, isAdmin: false, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Auth>({ user: null, isAdmin: false, loading: true });
  useEffect(() => {
    const load = async (user: User | null) => {
      if (!user) return setState({ user: null, isAdmin: false, loading: false });
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      setState({ user, isAdmin: user.email?.toLowerCase() === "rakin55tt@gmail.com" && !!data?.some((r) => r.role === "admin"), loading: false });
    };
    supabase.auth.getUser().then(({ data }) => load(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") void load(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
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
          <p className="font-semibold text-primary">{!user ? t("Please log in to continue", "চালিয়ে যেতে লগইন করো") : t("Admins only", "শুধু অ্যাডমিনদের জন্য")}</p>
          {!user && <Link to="/login" className={`${btn} mt-4`}>{t("Login", "লগইন")}</Link>}
        </div>
      </div>
    );
  return <>{children}</>;
}
