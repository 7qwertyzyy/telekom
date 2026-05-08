import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId");
  const status = searchParams.get("status");
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  let scopeFilter: Record<string, unknown> = {};
  if (session.role === "MANAGER") {
    const memberIds = await getTeamMemberIds(session.userId);
    scopeFilter = { assignedUserId: { in: memberIds } };
  } else if (!isAdmin) {
    scopeFilter = { assignedUserId: session.userId };
  }

  const where: Record<string, unknown> = {
    ...scopeFilter,
    ...(customerId ? { customerId } : {}),
    ...(status ? { status } : {}),
  };

  const opportunities = await prisma.opportunity.findMany({
    where,
    include: {
      customer: { select: { id: true, firstName: true, lastName: true, phone: true, aiLeadScore: true } },
      assignedUser: { select: { id: true, name: true } },
      contract: { select: { id: true, tariffName: true } },
      offers: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, productName: true, tariffName: true, monthlyPrice: true, oneTimePayment: true, expectedCommission: true, status: true, followUpDate: true },
      },
    },
    orderBy: [{ priority: "desc" }, { nextActionDate: "asc" }],
  });

  return NextResponse.json(opportunities);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();

  const opportunity = await prisma.opportunity.create({
    data: {
      ...data,
      assignedUserId: data.assignedUserId || session.userId,
      estimatedRevenue: data.estimatedRevenue ? parseFloat(data.estimatedRevenue) : null,
      expectedCommission: data.expectedCommission ? parseFloat(data.expectedCommission) : null,
    },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  return NextResponse.json(opportunity, { status: 201 });
}
