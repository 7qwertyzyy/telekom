import { MainLayout } from "@/components/layout/main-layout";
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MainLayout title="Dashboard">
      <DashboardContent userRole={user.role} userId={user.id} userName={user.name} />
    </MainLayout>
  );
}
