"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BriefcaseBusiness,
  ChevronDown,
  FileText,
  Globe2,
  LayoutDashboard,
  LogOut,
  UserRound,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type SessionRole = "guest" | "worker" | "employer";

function Skeleton() {
  return <div className="h-8 w-8 animate-pulse rounded-full bg-slate-200" />;
}

function Avatar({ user }: { user: User }) {
  const src = user.user_metadata?.avatar_url as string | undefined;
  const initials = ((user.user_metadata?.full_name as string | undefined) ?? user.email ?? "U")
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt="Your avatar"
        referrerPolicy="no-referrer"
        className="h-8 w-8 rounded-full object-cover ring-2 ring-white shadow-sm"
      />
    );
  }

  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-teal-500 text-xs font-bold text-white ring-2 ring-white shadow-sm">
      {initials}
    </span>
  );
}

function UserMenu({ user, onClose }: { user: User; onClose: () => void }) {
  const router = useRouter();
  const role = (user.user_metadata?.role as string | undefined) ?? "worker";
  const isEmployer = role === "employer";
  const name =
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    user.email ??
    "User";
  const email = user.email ?? "";

  const dashboardHref = isEmployer ? "/employer" : "/worker/dashboard";
  const profileHref = isEmployer ? "/employer/profile" : "/worker/profile";
  const resumeHref = !isEmployer ? `/resume/${user.id}` : null;

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    onClose();
    router.refresh();
    router.push("/");
  };

  return (
    <div
      className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60"
      role="menu"
    >
      <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-sky-50 to-white px-4 py-4">
        <Avatar user={user} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
          <p className="truncate text-xs text-slate-500">{email}</p>
          <span className="mt-1 inline-block rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-medium capitalize text-blue-700">
            {role}
          </span>
        </div>
      </div>

      <div className="p-1.5">
        {isEmployer ? (
          <Link
            href="/employer"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
            role="menuitem"
          >
            <Users className="h-4 w-4 text-violet-600" />
            Browse profiles
          </Link>
        ) : (
          <Link
            href="/jobs"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
            role="menuitem"
          >
            <Globe2 className="h-4 w-4 text-sky-600" />
            Browse jobs
          </Link>
        )}
        <Link
          href={dashboardHref}
          onClick={onClose}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
          role="menuitem"
        >
          <LayoutDashboard className="h-4 w-4 text-blue-600" />
          Dashboard
        </Link>
        <Link
          href={profileHref}
          onClick={onClose}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
          role="menuitem"
        >
          <UserRound className="h-4 w-4 text-teal-600" />
          {isEmployer ? "Hiring profile" : "Build Profile"}
        </Link>
        {resumeHref && (
          <Link
            href={resumeHref}
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
            role="menuitem"
          >
            <FileText className="h-4 w-4 text-blue-600" />
            My Resume
          </Link>
        )}
        <Link
          href="/auth?type=employer&tab=signup"
          onClick={onClose}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
          role="menuitem"
        >
          <BriefcaseBusiness className="h-4 w-4 text-purple-600" />
          {isEmployer ? "Worker Search" : "Switch to Employer"}
        </Link>
      </div>

      <div className="border-t border-slate-100 p-1.5">
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50"
          role="menuitem"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}

function sessionRoleFromUser(user: User | null): SessionRole {
  if (!user) return "guest";
  return user.user_metadata?.role === "employer" ? "employer" : "worker";
}

export default function AppNav() {
  const [user, setUser] = useState<User | null | "loading">("loading");
  const [navRole, setNavRole] = useState<SessionRole>("guest");
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      setNavRole(sessionRoleFromUser(u));
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      setNavRole(sessionRoleFromUser(u));
      setOpen(false);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const browseHref = navRole === "employer" ? "/employer" : "/jobs";
  const browseLabel = navRole === "employer" ? "Browse profiles" : "Browse jobs";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold tracking-tight text-slate-900"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-teal-500 text-sm font-bold text-white shadow-sm">
            G
          </span>
          GigNaukri
        </Link>

        <nav className="relative flex items-center gap-3 sm:gap-4" aria-label="Main">
          <Link
            href={browseHref}
            className="rounded-lg px-2 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 sm:px-3"
          >
            {browseLabel}
          </Link>
          {user === "loading" ? (
            <Skeleton />
          ) : user === null ? (
            <>
              <Link
                href="/auth?type=worker&tab=login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Log in
              </Link>
              <Link
                href="/auth?type=worker&tab=signup"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-500"
              >
                Sign up
              </Link>
            </>
          ) : (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-full p-0.5 transition hover:ring-2 hover:ring-blue-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                aria-haspopup="true"
                aria-expanded={open}
                aria-label="Open account menu"
              >
                <Avatar user={user} />
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
                />
              </button>

              {open && <UserMenu user={user} onClose={() => setOpen(false)} />}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
