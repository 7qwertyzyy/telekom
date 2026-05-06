import { MainLayout } from "@/components/layout/main-layout";
import { AufgabenAdminView } from "@/components/admin/aufgaben-admin-view";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminAufgabenPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "MANAGER")) redirect("/dashboard");
  return (
    <MainLayout title="Aufgaben-Verwaltung">
      <AufgabenAdminView />
    </MainLayout>
  );
}
