import { MainLayout } from "@/components/layout/main-layout";
import { StatistikenView } from "@/components/admin/statistiken-view";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminStatistikenPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/dashboard");

  return (
    <MainLayout title="Statistiken & Auswertungen">
      <StatistikenView />
    </MainLayout>
  );
}
