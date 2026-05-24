"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { upsertAuthProfile } from "@/lib/profiles";

type RoleType = "worker" | "employer";
type AuthTab = "signup" | "login";
type ContactMode = "email" | "phone";

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const role: RoleType = searchParams.get("type") === "employer" ? "employer" : "worker";
  const [tab, setTab] = useState<AuthTab>("signup");
  const [contactMode, setContactMode] = useState<ContactMode>("email");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState("");

  const headerStyles = useMemo(
    () =>
      role === "worker"
        ? {
            title: "Join as a Gig Worker",
            className:
              "bg-gradient-to-r from-blue-600/80 via-blue-500/70 to-teal-500/70",
          }
        : {
            title: "Join as an Employer",
            className:
              "bg-gradient-to-r from-purple-600/80 via-purple-500/70 to-indigo-500/70",
          },
    [role]
  );

  const signupRedirect = role === "worker" ? "/worker/profile" : "/employer/profile";
  const loginRedirect = role === "worker" ? "/worker/dashboard" : "/employer";

  useEffect(() => {
    const tabQuery = searchParams.get("tab");
    if (tabQuery === "login") setTab("login");
    if (tabQuery === "signup") setTab("signup");
  }, [searchParams]);

  const handleSignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (contactMode === "email") {
        if (!email.trim()) {
          throw new Error("Please enter your email.");
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              role,
              name: fullName.trim(),
            },
          },
        });

        if (signUpError) throw signUpError;

        if (data.user) {
          const { error: updateError } = await supabase.auth.updateUser({
            data: { role, name: fullName.trim() },
          });
          if (updateError) throw updateError;
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          await upsertAuthProfile(session.user, role);
        }
      } else {
        if (!phone.trim()) {
          throw new Error("Please enter your phone number.");
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          phone: phone.trim(),
          password,
          options: {
            data: {
              role,
              name: fullName.trim(),
            },
          },
        });

        if (signUpError) throw signUpError;

        if (data.user) {
          const { error: updateError } = await supabase.auth.updateUser({
            data: { role, name: fullName.trim() },
          });
          if (updateError) throw updateError;
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          await upsertAuthProfile(session.user, role);
        }
      }

      router.push(signupRedirect);
    } catch (signupError) {
      setError(signupError instanceof Error ? signupError.message : "Could not sign up.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const identifier = loginIdentifier.trim();
      if (!identifier) {
        throw new Error("Please enter your email or phone number.");
      }

      const payload =
        identifier.includes("@")
          ? { email: identifier, password }
          : { phone: identifier, password };

      const { data, error: loginError } = await supabase.auth.signInWithPassword(payload);
      if (loginError) throw loginError;

      if (data.user) {
        const { error: updateError } = await supabase.auth.updateUser({
          data: { ...data.user.user_metadata, role },
        });
        if (updateError) throw updateError;

        const {
          data: { user: refreshed },
        } = await supabase.auth.getUser();
        if (refreshed) {
          await upsertAuthProfile(refreshed, role);
        }
      }

      router.push(loginRedirect);
    } catch (loginCatchError) {
      setError(
        loginCatchError instanceof Error ? loginCatchError.message : "Could not log in."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError("");
    setOauthLoading(true);

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?type=${role}`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (oauthError) throw oauthError;
    } catch (oauthCatchError) {
      setError(
        oauthCatchError instanceof Error
          ? oauthCatchError.message
          : "Google sign-in failed."
      );
      setOauthLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen bg-gradient-to-b from-sky-50 to-white px-4 py-10 text-slate-900 sm:px-6">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_80%_25%,rgba(168,85,247,0.12),transparent_35%),radial-gradient(circle_at_45%_90%,rgba(45,212,191,0.12),transparent_40%)]"
        aria-hidden
      />

      <div className="relative mx-auto w-full max-w-xl">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50">
          <div className={`px-6 py-6 ${headerStyles.className}`}>
            <p className="text-sm uppercase tracking-wide text-white/90">GigNaukri Access</p>
            <h1 className="mt-1 text-2xl font-bold">{headerStyles.title}</h1>
          </div>

          <div className="border-b border-slate-200 bg-slate-50/80 p-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab("signup");
                  setError("");
                }}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  tab === "signup"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-white text-slate-600 shadow-sm hover:bg-slate-100"
                }`}
              >
                Sign Up
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  setError("");
                }}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  tab === "login"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "bg-white text-slate-600 shadow-sm hover:bg-slate-100"
                }`}
              >
                Log In
              </button>
            </div>
          </div>

          <div className="space-y-5 p-6">
            {tab === "signup" ? (
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm text-slate-700">Full Name</label>
                  <input
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500"
                    placeholder="Your full name"
                  />
                </div>

                <div className="space-y-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => setContactMode("email")}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                        contactMode === "email"
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-slate-600 hover:bg-white"
                      }`}
                    >
                      Email
                    </button>
                    <button
                      type="button"
                      onClick={() => setContactMode("phone")}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                        contactMode === "phone"
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-slate-600 hover:bg-white"
                      }`}
                    >
                      Phone Number
                    </button>
                  </div>

                  {contactMode === "email" ? (
                    <div className="space-y-1.5">
                      <label className="text-sm text-slate-700">Email</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500"
                        placeholder="you@example.com"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="text-sm text-slate-700">Phone Number</label>
                      <input
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        required
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500"
                        placeholder="+91XXXXXXXXXX"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm text-slate-700">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500"
                    placeholder="Minimum 6 characters"
                  />
                </div>

                {error ? <p className="text-sm text-red-400">{error}</p> : null}

                <button
                  type="submit"
                  disabled={loading || oauthLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold transition hover:bg-blue-500 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm text-slate-700">Email / Phone</label>
                  <input
                    value={loginIdentifier}
                    onChange={(event) => setLoginIdentifier(event.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-purple-500"
                    placeholder="you@example.com or +91XXXXXXXXXX"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm text-slate-700">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-purple-500"
                    placeholder="Enter your password"
                  />
                </div>

                {error ? <p className="text-sm text-red-400">{error}</p> : null}

                <button
                  type="submit"
                  disabled={loading || oauthLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-3 font-semibold transition hover:bg-purple-500 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Logging in...
                    </>
                  ) : (
                    "Log In"
                  )}
                </button>
              </form>
            )}

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs uppercase tracking-wider text-slate-500">or</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={loading || oauthLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              {oauthLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Redirecting to Google...
                </>
              ) : (
                "Continue with Google"
              )}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-sky-50 to-white px-4">
          <div className="flex items-center gap-3 text-slate-600">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            <span>Loading…</span>
          </div>
        </main>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
