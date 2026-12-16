"use client";
import { Suspense, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import SideNavigation from "@/components/SideNavigation";
import QueryErrorBanner from "@/components/QueryErrorBanner";
import GlobalSearch from "@/components/GlobalSearch";
import { ImpersonationContext } from "@/lib/ImpersonationContext";
import ViewAsPlayerControl from "@/components/ViewAsPlayerControl";
import { useViewAsPlayer } from "@/lib/viewAs";
import { useStoredString } from "@/hooks/useStoredString";

const ImpersonationToolbarWrapper = dynamic(() => import("@/components/ImpersonationToolbarWrapper"), { ssr: false });

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  // null until changed here; until then it is whatever this tab saved.
  const [chosenUserId, setImpersonatedUserId] = useState<string | undefined | null>(null);
  const stored = useStoredString("sessionStorage", "impersonatedUserId");
  if (stored.error) throw new Error(`Could not restore impersonation: ${stored.error}`);
  const impersonatedUserId = chosenUserId === null ? stored.value || undefined : chosenUserId;
  const [realUserId, setRealUserId] = useState<string | undefined>(undefined);
  const viewAsPlayer = useViewAsPlayer();
  useEffect(() => {
    if (typeof window === 'undefined') return;
    import("@/firebase/client").then(({ auth }) => {
      import("firebase/auth").then(({ onAuthStateChanged }) => {
        if (auth) {
          onAuthStateChanged(auth, (user) => {
            setRealUserId(user?.uid || undefined);
          });
        }
      });
    });
  }, []);
  const contextValue = {
    impersonatedUserId,
    setImpersonatedUserId: (uid?: string) => {
      setImpersonatedUserId(uid);
      if (typeof window !== 'undefined') {
        if (uid) sessionStorage.setItem("impersonatedUserId", uid);
        else sessionStorage.removeItem("impersonatedUserId");
      }
    },
  };
  const effectiveKey = `${realUserId || "nouser"}-${impersonatedUserId || "noimpersonation"}-${viewAsPlayer ? "player" : "gm"}`;
  return (
    <QueryClientProvider client={queryClient}>
      <ImpersonationContext.Provider value={contextValue}>
        <ImpersonationToolbarWrapper />
        <QueryErrorBanner />
        <GlobalSearch />
        <ViewAsPlayerControl />
        <div key={effectiveKey} className="grim-screen">
          <SideNavigation />
          <main className="grim-main p-0">
            <Suspense>{children}</Suspense>
          </main>
        </div>
      </ImpersonationContext.Provider>
    </QueryClientProvider>
  );
}
