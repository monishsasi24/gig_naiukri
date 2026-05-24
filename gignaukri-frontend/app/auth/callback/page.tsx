"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { upsertAuthProfile } from "@/lib/profiles";
import type { UserRole } from "@/lib/profiles";

function AuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("Completing sign-in…");

  useEffect(() => {
    const run = async () => {
      const role: UserRole = searchParams.get("type") === "employer" ? "employer" : "worker";
      const dest = role === "worker" ? "/worker/profile" : "/employer";

      try {
        const code = searchParams.get("code");
        if (code) {
          const seenKey = `oauth_code_${code}`;
          if (!sessionStorage.getItem(seenKey)) {
            const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
            if (exchangeError) throw exchangeError;
            sessionStorage.setItem(seenKey, "1");
          }
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session?.user) {
          setStatus("Session not ready — redirecting…");
          router.replace(`/auth?type=${role}&tab=login`);
          return;
        }

        await upsertAuthProfile(session.user, role);
        router.replace(dest);
      } catch {
        setStatus("Could not finish sign-in.");
        router.replace(`/auth?type=${role}&tab=login`);
      }
    };

    void run();
  }, [router, searchParams]);

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-slate-600">
      <Loader2 className="h-8 w-8 animate-spin text-blue-600" aria-hidden />
      <p className="text-sm">{status}</p>
    </main>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[60vh] items-center justify-center text-slate-600">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </main>
      }
    >
      <AuthCallbackInner />
    </Suspense>
  );
}
