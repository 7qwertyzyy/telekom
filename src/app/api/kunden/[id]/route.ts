import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const customer = await prisma.customer.findFirst({
    where: {
      id,
      ...(!isAdmin ? { assignedUserId: session.userId } : {}),
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true } },
      contracts: {
        include: { assignedUser: { select: { id: true, name: true } } },
        orderBy: { contractEnd: "asc" },
      },
      opportunities: {
        include: { assignedUser: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
      tasks: {
        include: { assignedUser: { select: { id: true, name: true } } },
        orderBy: { dueDate: "asc" },
      },
      interactions: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      offers: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
      commissions: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!customer) return NextResponse.json({ error: "Kunde nicht gefunden" }, { status: 404 });

  return NextResponse.json(customer);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const data = await req.json();

  // Detect status transitions for reactivation tracking
  let reactivationData: { reactivatedAt?: Date | null } = {};
  if (data.status) {
    const existing = await prisma.customer.findFirst({
      where: { id, ...(!isAdmin ? { assignedUserId: session.userId } : {}) },
      select: { status: true },
    });
    if (existing) {
      if (existing.status === "INAKTIV" && data.status !== "INAKTIV") {
        // Reactivation: record the timestamp
        reactivationData = { reactivatedAt: new Date() };
      } else if (data.status === "INAKTIV") {
        // Going inactive (or back to inactive): clear reactivation marker
        reactivationData = { reactivatedAt: null };
      }
    }
  }

  const updateData = {
    ...data,
    ...reactivationData,
    ...(data.birthDate !== undefined ? { birthDate: data.birthDate ? new Date(data.birthDate as string) : null } : {}),
    ...(data.nextContactAt !== undefined ? { nextContactAt: data.nextContactAt ? new Date(data.nextContactAt as string) : null } : {}),
    ...(data.lastContactAt !== undefined ? { lastContactAt: data.lastContactAt ? new Date(data.lastContactAt as string) : null } : {}),
  };

  const customer = await prisma.customer.updateMany({
    where: {
      id,
      ...(!isAdmin ? { assignedUserId: session.userId } : {}),
    },
    data: updateData,
  });

  if (customer.count === 0) return NextResponse.json({ error: "Nicht gefunden oder keine Berechtigung" }, { status: 404 });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  await prisma.customer.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
