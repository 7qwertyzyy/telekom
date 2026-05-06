import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { addDays, subMonths } from "date-fns";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const data = await req.json();
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const contractEnd = data.contractEnd ? new Date(data.contractEnd) : undefined;
  const cancellationDays = data.cancellationPeriodDays ? parseInt(data.cancellationPeriodDays) : 90;

  const updateData = {
    ...data,
    contractStart: data.contractStart ? new Date(data.contractStart) : null,
    contractEnd: contractEnd ?? null,
    cancellationPeriodDays: cancellationDays,
    monthlyPrice: data.monthlyPrice ? parseFloat(data.monthlyPrice) : null,
    oneTimePayment: data.oneTimePayment ? parseFloat(data.oneTimePayment) : null,
    expectedProviderCommission: data.expectedProviderCommission ? parseFloat(data.expectedProviderCommission) : null,
    ...(contractEnd ? {
      cancellationDeadline: addDays(contractEnd, -cancellationDays),
      renewalPossibleFrom: subMonths(contractEnd, 6),
    } : {}),
  };

  await prisma.contract.updateMany({
    where: { id, ...(!isAdmin ? { assignedUserId: session.userId } : {}) },
    data: updateData,
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  await prisma.contract.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
