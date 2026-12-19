import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

function RoutePending() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4" role="status" aria-live="polite">
      <div className="text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        <p className="mt-4 text-sm font-medium text-muted-foreground">Page is loading…</p>
      </div>
    </div>
  );
}

function RouteError({ error, reset }: { error: unknown; reset: () => void }) {
  console.error("Route rendering failed:", error);
  const message = error instanceof Error ? error.message : String(error ?? "");
  return (
    <div className="grid min-h-[60vh] place-items-center px-4">
      <div className="max-w-sm text-center">
        <h2 className="text-lg font-bold text-foreground">এই পেজটি লোড হয়নি</h2>
        <p className="mt-2 break-words text-sm text-muted-foreground">{message || "একটি অপ্রত্যাশিত সমস্যা হয়েছে।"}</p>
        <button type="button" onClick={reset} className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">
          আবার চেষ্টা করো
        </button>
      </div>
    </div>
  );
}

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 30_000,
    defaultPendingComponent: RoutePending,
    defaultPendingMinMs: 100,
    defaultErrorComponent: RouteError,
  });

  return router;
};
