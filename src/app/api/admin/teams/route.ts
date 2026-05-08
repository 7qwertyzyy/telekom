import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const teamFilter = session.role === "MANAGER" ? { managerId: session.userId } : {};

  const teams = await prisma.team.findMany({
    where: teamFilter,
    include: {
      manager: { select: { id: true, name: true, email: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true, role: true, active: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(teams);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, description, managerId } = await req.json();
  if (!name) return NextResponse.json({ error: "Name erforderlich" }, { status: 400 });

  const team = await prisma.team.create({
    data: { name, description, managerId: managerId || null },
    include: {
      manager: { select: { id: true, name: true, email: true } },
      members: { include: { user: { select: { id: true, name: true, email: true, role: true, active: true } } } },
    },
  });

  return NextResponse.json(team, { status: 201 });
}
