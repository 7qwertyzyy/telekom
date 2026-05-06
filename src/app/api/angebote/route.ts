import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { addDays } from "date-fns";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId");
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const offers = await prisma.offer.findMany({
    where: {
      ...(!isAdmin ? { userId: session.userId } : {}),
      ...(customerId ? { customerId } : {}),
    },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
      user: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(offers);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();

  const offer = await prisma.offer.create({
    data: {
      ...data,
      userId: session.userId,
      monthlyPrice: data.monthlyPrice ? parseFloat(data.monthlyPrice) : null,
      oneTimePayment: data.oneTimePayment ? parseFloat(data.oneTimePayment) : null,
      expectedCommission: data.expectedCommission ? parseFloat(data.expectedCommission) : null,
      validUntil: data.validUntil ? new Date(data.validUntil) : addDays(new Date(), 30),
    },
  });

  // Wenn Angebot gesendet → Auto-Nachfass-Aufgabe
  if (data.status === "GESENDET") {
    await prisma.task.create({
      data: {
        title: `Angebot nachfassen: ${data.productName}`,
        taskType: "NACHFASSEN",
        customerId: data.customerId,
        assignedUserId: session.userId,
        dueDate: addDays(new Date(), 7),
        priority: "HOCH",
        autoCreated: true,
        status: "OFFEN",
      },
    });
  }

  return NextResponse.json(offer, { status: 201 });
}
