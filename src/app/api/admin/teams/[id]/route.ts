import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { startOfYear } from "date-fns";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const team = await prisma.team.findUnique({
    where: { id },
    include: {
      manager: { select: { id: true, name: true, email: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true, role: true, active: true } } },
      },
    },
  });

  if (!team) return NextResponse.json({ error: "Team nicht gefunden" }, { status: 404 });

  const yearStart = startOfYear(new Date());
  const memberIds = team.members.map((m) => m.userId);

  const [commissionAgg, wonDeals, contractCount] = await Promise.all([
    prisma.commission.aggregate({
      where: { userId: { in: memberIds }, createdAt: { gte: yearStart } },
      _sum: { finalSalesCommission: true, expectedProviderCommission: true },
      _count: true,
    }),
    prisma.opportunity.count({
      where: { assignedUserId: { in: memberIds }, status: "GEWONNEN", closedAt: { gte: yearStart } },
    }),
    prisma.contract.count({
      where: { assignedUserId: { in: memberIds } },
    }),
  ]);

  return NextResponse.json({
    ...team,
    stats: {
      totalSalesCommission: Number(commissionAgg._sum.finalSalesCommission || 0),
      totalProviderCommission: Number(commissionAgg._sum.expectedProviderCommission || 0),
      wonDeals,
      contractCount,
    },
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { name, description, managerId, memberIds } = await req.json();

  const team = await prisma.team.update({
    where: { id },
    data: {
      ...(name && { name }),
      description: description ?? undefined,
      managerId: managerId !== undefined ? managerId || null : undefined,
    },
  });

  if (memberIds !== undefined) {
    await prisma.teamMember.deleteMany({ where: { teamId: id } });
    if (memberIds.length > 0) {
      await prisma.teamMember.createMany({
        data: memberIds.map((userId: string) => ({ teamId: id, userId })),
        skipDuplicates: true,
      });
    }
  }

  const updated = await prisma.team.findUnique({
    where: { id: team.id },
    include: {
      manager: { select: { id: true, name: true, email: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true, role: true, active: true } } },
      },
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  await prisma.team.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
