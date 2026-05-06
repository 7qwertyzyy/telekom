import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rules = await prisma.reminderRule.findMany({ orderBy: { daysOffset: "desc" } });
  return NextResponse.json(rules);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await req.json();

  if (!data.name || !data.triggerType || data.daysOffset == null || !data.taskTitle || !data.taskType) {
    return NextResponse.json({ error: "Pflichtfelder fehlen" }, { status: 400 });
  }

  const rule = await prisma.reminderRule.create({
    data: {
      name: data.name,
      triggerType: data.triggerType,
      daysOffset: parseInt(data.daysOffset),
      taskTitle: data.taskTitle,
      taskType: data.taskType,
      active: data.active !== false,
    },
  });

  return NextResponse.json(rule, { status: 201 });
}
