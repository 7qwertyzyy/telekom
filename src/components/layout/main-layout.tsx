import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

interface MainLayoutProps {
  children: React.ReactNode;
  title: string;
}

export async function MainLayout({ children, title }: MainLayoutProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const overdueTasks = await prisma.task.count({
    where: {
      status: "UEBERFAELLIG",
      ...(user.role === "SALES" ? { assignedUserId: user.id } : {}),
    },
  });

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <Sidebar
        userRole={user.role}
        userName={user.name}
        userEmail={user.email}
      />
      <div className="pl-64">
        <Header title={title} overdueTasks={overdueTasks} />
        <main className="min-h-screen px-6 pb-8 pt-24">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
