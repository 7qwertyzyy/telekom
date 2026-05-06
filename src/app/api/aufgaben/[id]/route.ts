import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const data = await req.json();
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const task = await prisma.task.updateMany({
    where: {
      id,
      ...(!isAdmin ? { assignedUserId: session.userId } : {}),
    },
    data: {
      ...data,
      ...(data.dueDate !== undefined ? { dueDate: data.dueDate ? new Date(data.dueDate) : null } : {}),
      ...(data.status === "ERLEDIGT" ? { completedAt: new Date() } : {}),
    },
  });

  if (task.count === 0) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const deleted = await prisma.task.deleteMany({
    where: {
      id,
      ...(!isAdmin ? { assignedUserId: session.userId } : {}),
    },
  });

  if (deleted.count === 0) return NextResponse.json({ error: "Nicht gefunden oder keine Berechtigung" }, { status: 404 });

  return NextResponse.json({ success: true });
}
