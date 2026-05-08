import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  const payoutStatus = searchParams.get("payoutStatus");
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  let scopeFilter: Record<string, unknown> = {};
  if (!isAdmin) {
    scopeFilter = { userId: session.userId };
  } else if (session.role === "MANAGER") {
    const memberIds = await getTeamMemberIds(session.userId);
    scopeFilter = { userId: userId && memberIds.includes(userId) ? userId : { in: memberIds } };
  } else if (userId) {
    scopeFilter = { userId };
  }

  const where: Record<string, unknown> = {
    ...scopeFilter,
    ...(payoutStatus ? { payoutStatus } : {}),
  };

  const commissions = await prisma.commission.findMany({
    where,
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
      user: { select: { id: true, name: true } },
      contract: { select: { id: true, tariffName: true, contractType: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const summary = {
    totalExpected: commissions.reduce((sum, c) => sum + Number(c.expectedProviderCommission || 0), 0),
    totalReceived: commissions.reduce((sum, c) => sum + Number(c.receivedProviderCommission || 0), 0),
    totalSalesCommission: commissions.reduce((sum, c) => sum + Number(c.finalSalesCommission || 0), 0),
    openCount: commissions.filter((c) => c.payoutStatus === "OFFEN").length,
    paidCount: commissions.filter((c) => c.payoutStatus === "AUSGEZAHLT").length,
  };

  return NextResponse.json({ commissions, summary });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await req.json();

  const commission = await prisma.commission.create({
    data: {
      ...data,
      expectedProviderCommission: data.expectedProviderCommission
        ? parseFloat(data.expectedProviderCommission)
        : null,
      receivedProviderCommission: data.receivedProviderCommission
        ? parseFloat(data.receivedProviderCommission)
        : null,
      calculatedSalesCommission: data.calculatedSalesCommission
        ? parseFloat(data.calculatedSalesCommission)
        : null,
      finalSalesCommission: data.finalSalesCommission
        ? parseFloat(data.finalSalesCommission)
        : null,
    },
  });

  return NextResponse.json(commission, { status: 201 });
}
