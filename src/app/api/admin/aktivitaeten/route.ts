import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";
import type { InteractionType } from "@/generated/prisma";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") || undefined;
  const type   = searchParams.get("type")   || undefined;
  const days   = parseInt(searchParams.get("days") || "30");

  const since = new Date();
  since.setDate(since.getDate() - days);

  let userIdFilter: Record<string, unknown> = userId ? { userId } : {};
  if (session.role === "MANAGER") {
    const memberIds = await getTeamMemberIds(session.userId);
    userIdFilter = { userId: userId && memberIds.includes(userId) ? userId : { in: memberIds } };
  }

  const interactions = await prisma.interaction.findMany({
    where: {
      ...userIdFilter,
      ...(type ? { type: type as InteractionType } : {}),
      createdAt: { gte: since },
    },
    include: {
      user:     { select: { id: true, name: true } },
      customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  return NextResponse.json(interactions);
}
