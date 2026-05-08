import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";
import { startOfYear } from "date-fns";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  if (session.role === "MANAGER") {
    const memberIds = await getTeamMemberIds(session.userId);
    if (!memberIds.includes(id)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
  }

  const yearStart = startOfYear(new Date());

  const [user, tasks, opportunities, interactions, commissions] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, email: true, phone: true, role: true, active: true, createdAt: true,
        managedTeams: { select: { id: true, name: true, description: true, members: { select: { user: { select: { id: true, name: true } } } } } },
        teamMemberships: { include: { team: { select: { id: true, name: true, manager: { select: { id: true, name: true } } } } } },
      },
    }),
    prisma.task.findMany({
      where: { assignedUserId: id },
      include: { customer: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { dueDate: "asc" },
      take: 50,
    }),
    prisma.opportunity.findMany({
      where: { assignedUserId: id },
      include: { customer: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { updatedAt: "desc" },
      take: 30,
    }),
    prisma.interaction.findMany({
      where: { userId: id },
      include: { customer: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.commission.findMany({
      where: { userId: id, createdAt: { gte: yearStart } },
      include: { customer: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const wonDeals        = opportunities.filter(o => o.status === "GEWONNEN").length;
  const activeDeals     = opportunities.filter(o => !["GEWONNEN","VERLOREN","STORNIERT"].includes(o.status)).length;
  const openTasks       = tasks.filter(t => t.status === "OFFEN" || t.status === "UEBERFAELLIG").length;
  const overdueTasks    = tasks.filter(t => t.status === "UEBERFAELLIG").length;
  const totalCommission = commissions.reduce((s, c) => s + Number(c.finalSalesCommission || 0), 0);

  return NextResponse.json({
    user,
    stats: { wonDeals, activeDeals, openTasks, overdueTasks, totalCommission },
    tasks,
    opportunities,
    interactions,
    commissions,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();

  const updateData: Record<string, unknown> = {};

  if (typeof body.active === "boolean") {
    updateData.active = body.active;
  }

  if (typeof body.password === "string" && body.password.length >= 6) {
    updateData.passwordHash = await hashPassword(body.password);
  } else if (typeof body.password === "string") {
    return NextResponse.json({ error: "Passwort muss mindestens 6 Zeichen haben" }, { status: 400 });
  }

  if (typeof body.name === "string") updateData.name = body.name;
  if (typeof body.phone === "string") updateData.phone = body.phone || null;
  if (typeof body.role === "string" && ["SALES", "MANAGER"].includes(body.role)) updateData.role = body.role;

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: "Keine Änderungen" }, { status: 400 });
  }

  const user = await prisma.user.update({ where: { id }, data: updateData });
  return NextResponse.json({ id: user.id, name: user.name, active: user.active });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Selbst-Löschung verhindern
  if (session.userId === id) {
    return NextResponse.json({ error: "Eigenen Account kann man nicht löschen" }, { status: 400 });
  }

  try {
    // Nullable Referenzen auf null setzen
    await Promise.all([
      prisma.customer.updateMany({ where: { assignedUserId: id }, data: { assignedUserId: null } }),
      prisma.contract.updateMany({ where: { assignedUserId: id }, data: { assignedUserId: null } }),
      prisma.task.updateMany({ where: { assignedUserId: id }, data: { assignedUserId: null } }),
      prisma.opportunity.updateMany({ where: { assignedUserId: id }, data: { assignedUserId: null } }),
    ]);

    // AI-Logs löschen (kein kritischer Datenverlust)
    await prisma.aiLog.deleteMany({ where: { userId: id } });

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2003" || code === "P2014") {
      return NextResponse.json({
        error: "Account hat noch Provisionen, Interaktionen oder Angebote und kann nicht gelöscht werden. Bitte stattdessen deaktivieren.",
      }, { status: 409 });
    }
    console.error("delete vertriebler error:", err);
    return NextResponse.json({ error: "Interner Fehler" }, { status: 500 });
  }
}
