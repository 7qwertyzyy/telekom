import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";
import { addDays, startOfMonth, endOfMonth } from "date-fns";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";
  let userFilter: Record<string, unknown> = {};
  let commissionFilter: Record<string, unknown> = {};
  let teamMemberIds: string[] = [];

  if (!isAdmin) {
    userFilter = { assignedUserId: session.userId };
    commissionFilter = { userId: session.userId };
  } else if (session.role === "MANAGER") {
    teamMemberIds = await getTeamMemberIds(session.userId);
    userFilter = { assignedUserId: { in: teamMemberIds } };
    commissionFilter = { userId: { in: teamMemberIds } };
  }

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const in180Days = addDays(now, 180);

  const [
    totalCustomers,
    activeCustomers,
    newCustomersThisMonth,
    openTasks,
    overdueTasks,
    expiringSoonContracts,
    openOpportunities,
    wonThisMonth,
    commissionSummary,
    commissionThisMonthAgg,
    hotLeads,
  ] = await Promise.all([
    prisma.customer.count({ where: userFilter }),
    prisma.customer.count({ where: { ...userFilter, status: "AKTIV" } }),
    prisma.customer.count({ where: { ...userFilter, createdAt: { gte: monthStart, lte: monthEnd } } }),
    prisma.task.count({ where: { ...userFilter, status: { in: ["OFFEN", "UEBERFAELLIG"] } } }),
    prisma.task.count({ where: { ...userFilter, status: "UEBERFAELLIG" } }),
    prisma.contract.count({
      where: {
        ...userFilter,
        contractEnd: { gte: now, lte: in180Days },
        status: { in: ["AKTIV", "BALD_VERLAENGERBAR", "VERLAENGERBAR"] },
      },
    }),
    prisma.opportunity.count({
      where: { ...userFilter, status: { notIn: ["GEWONNEN", "VERLOREN", "STORNIERT"] } },
    }),
    prisma.opportunity.count({
      where: { ...userFilter, status: "GEWONNEN", closedAt: { gte: monthStart, lte: monthEnd } },
    }),
    prisma.commission.aggregate({
      where: commissionFilter,
      _sum: { expectedProviderCommission: true, receivedProviderCommission: true, finalSalesCommission: true },
    }),
    prisma.commission.aggregate({
      where: { ...commissionFilter, createdAt: { gte: monthStart, lte: monthEnd } },
      _sum: { finalSalesCommission: true },
    }),
    prisma.customer.findMany({
      where: { ...userFilter, aiLeadScore: { gte: 70 } },
      select: {
        id: true, firstName: true, lastName: true, phone: true, aiLeadScore: true,
        assignedUser: { select: { name: true } },
      },
      orderBy: { aiLeadScore: "desc" },
      take: 6,
    }),
  ]);

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  const [todayTasks, expiringContracts] = await Promise.all([
    prisma.task.findMany({
      where: {
        ...userFilter,
        OR: [
          { dueDate: { gte: todayStart, lte: todayEnd }, status: "OFFEN" },
          { status: "UEBERFAELLIG" },
        ],
      },
      include: { customer: { select: { id: true, firstName: true, lastName: true, phone: true } } },
      orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
      take: 10,
    }),
    prisma.contract.findMany({
      where: {
        ...userFilter,
        contractEnd: { gte: now, lte: in180Days },
        status: { in: ["AKTIV", "BALD_VERLAENGERBAR", "VERLAENGERBAR"] },
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        assignedUser: { select: { id: true, name: true } },
      },
      orderBy: { contractEnd: "asc" },
      take: 12,
    }),
  ]);

  // Team performance — only for admins/managers
  let teamPerformance: Array<{
    id: string; name: string; role: string;
    customers: number; openTasks: number; overdueTasks: number;
    wonThisMonth: number; commissionThisMonth: number;
  }> = [];

  if (isAdmin) {
    const memberScope = session.role === "MANAGER" ? { id: { in: teamMemberIds } } : {};
    const [teamUsers, taskGroups, overdueGroups, wonGroups, commGroups] = await Promise.all([
      prisma.user.findMany({
        where: { active: true, role: { not: "ADMIN" }, ...memberScope },
        select: { id: true, name: true, role: true, _count: { select: { assignedCustomers: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.task.groupBy({
        by: ["assignedUserId"],
        where: { status: { in: ["OFFEN", "UEBERFAELLIG"] }, assignedUserId: { not: null } },
        _count: { _all: true },
      }),
      prisma.task.groupBy({
        by: ["assignedUserId"],
        where: { status: "UEBERFAELLIG", assignedUserId: { not: null } },
        _count: { _all: true },
      }),
      prisma.opportunity.groupBy({
        by: ["assignedUserId"],
        where: { status: "GEWONNEN", closedAt: { gte: monthStart }, assignedUserId: { not: null } },
        _count: { _all: true },
      }),
      prisma.commission.groupBy({
        by: ["userId"],
        where: { createdAt: { gte: monthStart } },
        _sum: { finalSalesCommission: true },
      }),
    ]);

    teamPerformance = teamUsers
      .map(u => ({
        id: u.id,
        name: u.name,
        role: u.role,
        customers: u._count.assignedCustomers,
        openTasks:   taskGroups.find(t => t.assignedUserId === u.id)?._count._all ?? 0,
        overdueTasks: overdueGroups.find(t => t.assignedUserId === u.id)?._count._all ?? 0,
        wonThisMonth: wonGroups.find(o => o.assignedUserId === u.id)?._count._all ?? 0,
        commissionThisMonth: Number(commGroups.find(c => c.userId === u.id)?._sum.finalSalesCommission ?? 0),
      }))
      .sort((a, b) => b.wonThisMonth - a.wonThisMonth || b.commissionThisMonth - a.commissionThisMonth);
  }

  return NextResponse.json({
    stats: {
      totalCustomers,
      activeCustomers,
      newCustomersThisMonth,
      openTasks,
      overdueTasks,
      expiringSoonContracts,
      openOpportunities,
      wonThisMonth,
      expectedCommission:   Number(commissionSummary._sum?.expectedProviderCommission || 0),
      receivedCommission:   Number(commissionSummary._sum?.receivedProviderCommission || 0),
      totalSalesCommission: Number(commissionSummary._sum?.finalSalesCommission || 0),
      commissionThisMonth:  Number(commissionThisMonthAgg._sum?.finalSalesCommission || 0),
    },
    todayTasks,
    expiringContracts,
    hotLeads,
    teamPerformance,
  });
}
