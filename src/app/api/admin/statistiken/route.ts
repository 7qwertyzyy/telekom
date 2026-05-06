import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { startOfMonth, endOfMonth, subMonths, startOfYear } from "date-fns";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(now, 5 - i);
      return {
        start: startOfMonth(d),
        end: endOfMonth(d),
        label: d.toLocaleString("de-DE", { month: "short", year: "2-digit" }),
      };
    });

    const yearStart = startOfYear(now);

    const [
      salesReps,
      contractsByTypeRaw,
      opportunityFunnelRaw,
      recentCommissions,
    ] = await Promise.all([
      prisma.user.findMany({
        where: { role: "SALES", active: true },
        select: {
          id: true,
          name: true,
          _count: {
            select: {
              assignedCustomers: true,
              opportunities: { where: { status: "GEWONNEN", closedAt: { gte: yearStart } } },
            },
          },
          commissions: {
            where: { createdAt: { gte: yearStart } },
            select: { finalSalesCommission: true, expectedProviderCommission: true },
          },
        },
        orderBy: { name: "asc" },
      }),

      prisma.contract.groupBy({
        by: ["contractType"],
        _count: { contractType: true },
        orderBy: { _count: { contractType: "desc" } },
      }),

      prisma.opportunity.groupBy({
        by: ["status"],
        _count: { status: true },
      }),

      prisma.commission.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          user: { select: { name: true } },
          opportunity: {
            select: {
              type: true,
              customer: { select: { firstName: true, lastName: true } },
            },
          },
        },
      }),
    ]);

    // Monthly data (sequential to avoid overwhelming the DB)
    const commissionsByMonth = await Promise.all(
      months.map(async (m) => {
        const agg = await prisma.commission.aggregate({
          where: { createdAt: { gte: m.start, lte: m.end } },
          _sum: { finalSalesCommission: true, expectedProviderCommission: true },
          _count: true,
        });
        return {
          label: m.label,
          salesCommission: Number(agg._sum.finalSalesCommission || 0),
          providerCommission: Number(agg._sum.expectedProviderCommission || 0),
          count: agg._count,
        };
      })
    );

    const wonByMonth = await Promise.all(
      months.map(async (m) => {
        const count = await prisma.opportunity.count({
          where: { status: "GEWONNEN", closedAt: { gte: m.start, lte: m.end } },
        });
        return { label: m.label, count };
      })
    );

    return NextResponse.json({
      salesRepStats: salesReps.map((u) => ({
        id: u.id,
        name: u.name,
        customers: u._count.assignedCustomers,
        wonDeals: u._count.opportunities,
        totalSalesCommission: u.commissions.reduce(
          (s, c) => s + Number(c.finalSalesCommission || 0),
          0
        ),
        totalProviderCommission: u.commissions.reduce(
          (s, c) => s + Number(c.expectedProviderCommission || 0),
          0
        ),
      })),
      commissionsByMonth,
      wonByMonth,
      contractsByType: contractsByTypeRaw.map((r) => ({
        contractType: r.contractType,
        count: r._count.contractType,
      })),
      opportunityFunnel: opportunityFunnelRaw.map((r) => ({
        status: r.status,
        count: r._count.status,
      })),
      topProducts: [],
      recentCommissions,
    });
  } catch (err) {
    console.error("statistiken error:", err);
    return NextResponse.json({ error: "Interner Fehler" }, { status: 500 });
  }
}
