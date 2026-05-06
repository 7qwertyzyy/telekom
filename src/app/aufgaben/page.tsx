import { MainLayout } from "@/components/layout/main-layout";
import { AufgabenList } from "@/components/aufgaben/aufgaben-list";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AufgabenPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MainLayout title="Aufgaben">
      <AufgabenList userRole={user.role} userId={user.id} />
    </MainLayout>
  );
}
