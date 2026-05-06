import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { TaskStatus, TaskPriority, TaskType } from "@/generated/prisma";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const userId    = searchParams.get("userId")   || undefined;
  const status    = searchParams.get("status")   || undefined;
  const priority  = searchParams.get("priority") || undefined;
  const taskType  = searchParams.get("taskType") || undefined;

  const tasks = await prisma.task.findMany({
    where: {
      ...(userId   ? { assignedUserId: userId }             : {}),
      ...(status   ? { status: status as TaskStatus }       : {}),
      ...(priority ? { priority: priority as TaskPriority } : {}),
      ...(taskType ? { taskType: taskType as TaskType }     : {}),
    },
    include: {
      customer:     { select: { id: true, firstName: true, lastName: true, phone: true } },
      assignedUser: { select: { id: true, name: true } },
      contract:     { select: { id: true, tariffName: true } },
    },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }],
    take: 200,
  });

  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await req.json();

  if (!data.title || !data.assignedUserId || !data.customerId) {
    return NextResponse.json({ error: "title, assignedUserId, customerId erforderlich" }, { status: 400 });
  }

  const task = await prisma.task.create({
    data: {
      title:          data.title,
      taskType:       data.taskType       || "SONSTIGES",
      priority:       data.priority       || "MITTEL",
      status:         "OFFEN",
      assignedUserId: data.assignedUserId,
      customerId:     data.customerId,
      contractId:     data.contractId     || null,
      opportunityId:  data.opportunityId  || null,
      dueDate:        data.dueDate ? new Date(data.dueDate) : null,
      resultNote:     data.resultNote     || null,
      autoCreated:    false,
    },
    include: {
      customer:     { select: { id: true, firstName: true, lastName: true } },
      assignedUser: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(task, { status: 201 });
}
