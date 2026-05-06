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

  const commission = await prisma.commission.update({
    where: { id },
    data: {
      ...data,
      ...(data.payoutStatus === "AUSGEZAHLT" ? { payoutDate: new Date() } : {}),
      receivedProviderCommission: data.receivedProviderCommission
        ? parseFloat(data.receivedProviderCommission)
        : undefined,
      manualAdjustment: data.manualAdjustment
        ? parseFloat(data.manualAdjustment)
        : undefined,
      finalSalesCommission: data.finalSalesCommission
        ? parseFloat(data.finalSalesCommission)
        : undefined,
    },
  });

  return NextResponse.json(commission);
}
