import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { addDays } from "date-fns";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const data = await req.json();
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const existingOffer = await prisma.offer.findFirst({
    where: { id, ...(!isAdmin ? { userId: session.userId } : {}) },
  });

  if (!existingOffer) return NextResponse.json({ error: "Nicht gefunden oder keine Berechtigung" }, { status: 404 });

  await prisma.offer.update({ where: { id }, data });

  // Auto follow-up nur wenn Status von etwas anderem auf GESENDET wechselt
  if (data.status === "GESENDET" && existingOffer.status !== "GESENDET") {
    await prisma.task.create({
      data: {
        title: `Angebot nachfassen: ${existingOffer.productName}`,
        taskType: "NACHFASSEN",
        customerId: existingOffer.customerId,
        assignedUserId: session.userId,
        dueDate: addDays(new Date(), 7),
        priority: "HOCH",
        autoCreated: true,
        status: "OFFEN",
      },
    });
  }

  return NextResponse.json({ success: true });
}
