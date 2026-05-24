import type { Metadata } from "next";
import { Inter } from "next/font/google";
import AppNav from "@/components/AppNav";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GigNaukri — AI-Powered Gig Platform",
  description: "Find verified gig work in Bengaluru with AI guidance",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} flex min-h-screen flex-col bg-slate-50`}>
        <AppNav />
        <div className="flex flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
