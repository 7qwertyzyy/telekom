import { MainLayout } from "@/components/layout/main-layout";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function PipelinePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <MainLayout title="Pipeline">
      <PipelineBoard userRole={user.role} userId={user.id} />
    </MainLayout>
  );
}
