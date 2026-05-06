import { MainLayout } from "@/components/layout/main-layout";
import { ProvisionenView } from "@/components/provisionen/provisionen-view";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ProvisionenPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MainLayout title="Provisionen">
      <ProvisionenView userRole={user.role} userId={user.id} />
    </MainLayout>
  );
}
