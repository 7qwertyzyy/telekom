import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  const rules = await prisma.commissionRule.findMany({
    where: { ...(userId ? { userId } : {}) },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(rules);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await req.json();

  const rule = await prisma.commissionRule.create({
    data: {
      ...data,
      fixedAmount: data.fixedAmount ? parseFloat(data.fixedAmount) : null,
      percentage: data.percentage ? parseFloat(data.percentage) : null,
    },
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json(rule, { status: 201 });
}
