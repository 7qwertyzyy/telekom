import { MainLayout } from "@/components/layout/main-layout";
import { ProdukteView } from "@/components/admin/produkte-view";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminProduktePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/dashboard");

  return (
    <MainLayout title="Produkte & Tarife">
      <ProdukteView />
    </MainLayout>
  );
}
