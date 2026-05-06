import { MainLayout } from "@/components/layout/main-layout";
import { VertraegeList } from "@/components/vertraege/vertraege-list";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function VertraegePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MainLayout title="Verträge">
      <VertraegeList userRole={user.role} />
    </MainLayout>
  );
}
