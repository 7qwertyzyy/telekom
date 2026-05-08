import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const today = searchParams.get("today");
  const overdue = searchParams.get("overdue");
  const allOpen = searchParams.get("allOpen");
  const customerId = searchParams.get("customerId");
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const now = new Date();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

  let scopeFilter: Record<string, unknown> = {};
  if (!isAdmin) {
    scopeFilter = { assignedUserId: session.userId };
  } else if (session.role === "MANAGER") {
    const memberIds = await getTeamMemberIds(session.userId);
    scopeFilter = { assignedUserId: { in: memberIds } };
  }

  const where: Record<string, unknown> = {
    ...scopeFilter,
    ...(customerId ? { customerId } : {}),
    ...(today === "true"
      ? {
          OR: [
            { status: "OFFEN", dueDate: { gte: todayStart, lte: todayEnd } },
            { status: "UEBERFAELLIG" },
          ],
        }
      : overdue === "true"
      ? { status: "UEBERFAELLIG" }
      : allOpen === "true"
      ? { status: { in: ["OFFEN", "UEBERFAELLIG"] } }
      : status
      ? { status }
      : {}),
  };

  // Auto-update overdue tasks before fetching so returned data has correct status
  await prisma.task.updateMany({
    where: {
      status: "OFFEN",
      dueDate: { lt: todayStart },
    },
    data: { status: "UEBERFAELLIG" },
  });

  const tasks = await prisma.task.findMany({
    where,
    include: {
      customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
      assignedUser: { select: { id: true, name: true } },
      contract: { select: { id: true, tariffName: true, contractType: true } },
    },
    orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
    take: 100,
  });

  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();

  const task = await prisma.task.create({
    data: {
      ...data,
      assignedUserId: data.assignedUserId || session.userId,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      dueTime: data.dueTime || null,
      resultNote: data.resultNote || null,
    },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  return NextResponse.json(task, { status: 201 });
}
