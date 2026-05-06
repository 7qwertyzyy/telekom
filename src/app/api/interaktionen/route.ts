import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { customerId, type, summary, result, nextStep } = await req.json();

  if (!customerId || !type || !summary) {
    return NextResponse.json({ error: "customerId, type, summary erforderlich" }, { status: 400 });
  }

  const interaction = await prisma.interaction.create({
    data: {
      customerId,
      userId: session.userId,
      type,
      summary,
      result,
      nextStep,
    },
  });

  // Letzten Kontakt aktualisieren
  await prisma.customer.update({
    where: { id: customerId },
    data: { lastContactAt: new Date() },
  });

  return NextResponse.json(interaction, { status: 201 });
}
