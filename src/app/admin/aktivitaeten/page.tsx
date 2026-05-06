import { MainLayout } from "@/components/layout/main-layout";
import { AktivitaetenAdminView } from "@/components/admin/aktivitaeten-admin-view";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminAktivitaetenPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MANAGER")) redirect("/dashboard");
  return (
    <MainLayout title="Team-Aktivitäten">
      <AktivitaetenAdminView />
    </MainLayout>
  );
}
