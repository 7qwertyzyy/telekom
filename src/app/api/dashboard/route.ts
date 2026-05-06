import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { addDays, startOfMonth, endOfMonth } from "date-fns";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";
  const userFilter = !isAdmin ? { assignedUserId: session.userId } : {};
  const commissionFilter = !isAdmin ? { userId: session.userId } : {};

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
    topSales,
    hotLeads,
  ] = await Promise.all([
    prisma.customer.count({ where: userFilter }),
    prisma.customer.count({ where: { ...userFilter, status: "AKTIV" } }),
    prisma.customer.count({
      where: { ...userFilter, createdAt: { gte: monthStart, lte: monthEnd } },
    }),
    prisma.task.count({ where: { ...userFilter, status: { in: ["OFFEN", "UEBERFAELLIG"] } } }),
    prisma.task.count({
      where: { ...userFilter, status: "UEBERFAELLIG" },
    }),
    prisma.contract.count({
      where: {
        ...userFilter,
        contractEnd: { gte: now, lte: in180Days },
        status: { in: ["AKTIV", "BALD_VERLAENGERBAR", "VERLAENGERBAR"] },
      },
    }),
    prisma.opportunity.count({
      where: {
        ...userFilter,
        status: { notIn: ["GEWONNEN", "VERLOREN", "STORNIERT"] },
      },
    }),
    prisma.opportunity.count({
      where: {
        ...userFilter,
        status: "GEWONNEN",
        closedAt: { gte: monthStart, lte: monthEnd },
      },
    }),
    prisma.commission.aggregate({
      where: commissionFilter,
      _sum: {
        expectedProviderCommission: true,
        receivedProviderCommission: true,
        finalSalesCommission: true,
      },
    }),
    isAdmin
      ? prisma.user.findMany({
          where: { role: "SALES", active: true },
          include: {
            _count: {
              select: {
                commissions: { where: { createdAt: { gte: monthStart } } },
              },
            },
          },
          take: 5,
        })
      : Promise.resolve([]),
    prisma.customer.findMany({
      where: {
        ...userFilter,
        aiLeadScore: { gte: 70 },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        aiLeadScore: true,
        assignedUser: { select: { name: true } },
      },
      orderBy: { aiLeadScore: "desc" },
      take: 5,
    }),
  ]);

  // Today's priority tasks
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  const todayTasks = await prisma.task.findMany({
    where: {
      ...userFilter,
      OR: [
        { dueDate: { gte: todayStart, lte: todayEnd }, status: "OFFEN" },
        { status: "UEBERFAELLIG" },
      ],
    },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
    },
    orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
    take: 10,
  });

  const expiringContracts = await prisma.contract.findMany({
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
    take: 10,
  });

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
      expectedCommission: Number(commissionSummary._sum?.expectedProviderCommission || 0),
      receivedCommission: Number(commissionSummary._sum?.receivedProviderCommission || 0),
      totalSalesCommission: Number(commissionSummary._sum?.finalSalesCommission || 0),
    },
    todayTasks,
    expiringContracts,
    topSales,
    hotLeads,
  });
}
