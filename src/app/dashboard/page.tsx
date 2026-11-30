import { DashboardOverview } from "@/components/dashboard/overview";
import { getSession } from "@/lib/auth";

export default async function DashboardPage() {
  const session = await getSession();
  return <DashboardOverview userName={session?.name ?? "créateur"} />;
}
