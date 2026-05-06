import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const data = await req.json();

  const rule = await prisma.commissionRule.update({
    where: { id },
    data: {
      ...(data.active != null ? { active: Boolean(data.active) } : {}),
      ...(data.fixedAmount != null ? { fixedAmount: parseFloat(data.fixedAmount) } : {}),
      ...(data.percentage != null ? { percentage: parseFloat(data.percentage) } : {}),
    },
  });

  return NextResponse.json(rule);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  await prisma.commissionRule.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
