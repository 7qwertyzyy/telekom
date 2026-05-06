import { MainLayout } from "@/components/layout/main-layout";
import { KundenDetail } from "@/components/kunden/kunden-detail";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function KundeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;

  return (
    <MainLayout title="Kundenakte">
      <KundenDetail customerId={id} userRole={user.role} userId={user.id} />
    </MainLayout>
  );
}
