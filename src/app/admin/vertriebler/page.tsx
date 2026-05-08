import { MainLayout } from "@/components/layout/main-layout";
import { VertrieblerverwaltungView } from "@/components/admin/vertrieblerverwaltung";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminVertriebler() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/dashboard");

  return (
    <MainLayout title="Mitarbeiterverwaltung">
      <VertrieblerverwaltungView userRole={user.role} />
    </MainLayout>
  );
}
