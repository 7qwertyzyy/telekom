import { MainLayout } from "@/components/layout/main-layout";
import { ProvisionenAdminView } from "@/components/admin/provisionen-admin-view";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminProvisionenPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MANAGER")) redirect("/dashboard");
  return (
    <MainLayout title="Provisionen verwalten">
      <ProvisionenAdminView />
    </MainLayout>
  );
}
