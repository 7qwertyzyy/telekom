import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";
import { addDays } from "date-fns";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId");
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  // Auto-expire offers whose validUntil has passed and are still in an active status
  await prisma.offer.updateMany({
    where: {
      validUntil: { lt: new Date() },
      status: { in: ["GESENDET", "INTERESSIERT", "WARTET_AUF_ANTWORT"] },
    },
    data: { status: "ABGELAUFEN" },
  });

  let scopeFilter: Record<string, unknown> = {};
  if (session.role === "MANAGER") {
    const memberIds = await getTeamMemberIds(session.userId);
    scopeFilter = { userId: { in: memberIds } };
  } else if (!isAdmin) {
    scopeFilter = { userId: session.userId };
  }

  const offers = await prisma.offer.findMany({
    where: {
      ...scopeFilter,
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
      customerId: data.customerId,
      opportunityId: data.opportunityId || null,
      userId: session.userId,
      productName: data.productName,
      tariffName: data.tariffName || null,
      deviceName: data.deviceName || null,
      monthlyPrice: data.monthlyPrice ? parseFloat(data.monthlyPrice) : null,
      oneTimePayment: data.oneTimePayment ? parseFloat(data.oneTimePayment) : null,
      contractDuration: data.contractDuration ? parseInt(data.contractDuration) : null,
      expectedCommission: data.expectedCommission ? parseFloat(data.expectedCommission) : null,
      validUntil: data.validUntil ? new Date(data.validUntil) : addDays(new Date(), 30),
      followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
      status: "GESENDET",
      notes: data.notes || null,
    },
  });

  // Auto-Nachfass-Aufgabe
  await prisma.task.create({
    data: {
      title: `Angebot nachfassen: ${data.productName}`,
      taskType: "NACHFASSEN",
      customerId: data.customerId,
      opportunityId: data.opportunityId || null,
      assignedUserId: session.userId,
      dueDate: data.followUpDate ? new Date(data.followUpDate) : addDays(new Date(), 7),
      priority: "HOCH",
      autoCreated: true,
      status: "OFFEN",
    },
  });

  // Wenn über Pipeline erstellt → Deal auf ANGEBOT_ERSTELLT setzen
  if (data.opportunityId) {
    await prisma.opportunity.update({
      where: { id: data.opportunityId },
      data: { status: "ANGEBOT_ERSTELLT" },
    });
  }

  return NextResponse.json(offer, { status: 201 });
}
