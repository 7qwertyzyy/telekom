import { MainLayout } from "@/components/layout/main-layout";
import { KiAssistentPage } from "@/components/ki/ki-assistent-page";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function KiPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MainLayout title="KI-Sales-Assistent">
      <KiAssistentPage />
    </MainLayout>
  );
}
