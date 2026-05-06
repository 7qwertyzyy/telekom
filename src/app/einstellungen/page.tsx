import { MainLayout } from "@/components/layout/main-layout";
import { EinstellungenView } from "@/components/admin/einstellungen-view";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function EinstellungenPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/dashboard");

  return (
    <MainLayout title="Einstellungen">
      <EinstellungenView />
    </MainLayout>
  );
}
