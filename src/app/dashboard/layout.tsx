import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard/shell";

export const metadata: Metadata = {
  title: "Espace de travail",
};

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=/dashboard");
  }

  return (
    <DashboardShell session={session}>{children}</DashboardShell>
  );
}
