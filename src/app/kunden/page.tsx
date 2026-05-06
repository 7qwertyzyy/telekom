import { Suspense } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { KundenList } from "@/components/kunden/kunden-list";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function KundenPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MainLayout title="Kunden">
      <Suspense fallback={<div className="text-center py-12 text-gray-400">Lade...</div>}>
        <KundenList userRole={user.role} userId={user.id} />
      </Suspense>
    </MainLayout>
  );
}
