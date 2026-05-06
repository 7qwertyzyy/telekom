import { MainLayout } from "@/components/layout/main-layout";
import { AngeboteList } from "@/components/angebote/angebote-list";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AngebotePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MainLayout title="Angebote">
      <AngeboteList userRole={user.role} />
    </MainLayout>
  );
}
