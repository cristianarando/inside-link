import React from "react";
import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { LazyCommandPalette } from "@/components/admin/lazy-command-palette";
import { requireAdminSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin Console",
    template: "%s — Admin Console",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionData = await requireAdminSession();

  return (
    <div className="bg-obsidian-glow flex min-h-screen flex-col text-zinc-100">
      <AdminNav userEmail={sessionData.user.email} />
      <LazyCommandPalette />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
