import { MainLayout } from "@/components/layout/main-layout";
import { TeamsView } from "@/components/admin/teams-view";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminTeams() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/dashboard");

  return (
    <MainLayout title="Teams">
      <TeamsView userRole={user.role} />
    </MainLayout>
  );
}
