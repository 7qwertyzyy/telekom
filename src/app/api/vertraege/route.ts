import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";
import { addDays, subMonths } from "date-fns";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId");
  const status = searchParams.get("status");
  const expiringSoon = searchParams.get("expiringSoon");
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  let scopeFilter: Record<string, unknown> = {};
  if (session.role === "MANAGER") {
    const memberIds = await getTeamMemberIds(session.userId);
    scopeFilter = { assignedUserId: { in: memberIds } };
  } else if (!isAdmin) {
    scopeFilter = { assignedUserId: session.userId };
  }

  const where: Record<string, unknown> = {
    ...scopeFilter,
    ...(customerId ? { customerId } : {}),
    ...(status ? { status } : {}),
    ...(expiringSoon === "true"
      ? {
          contractEnd: {
            gte: new Date(),
            lte: addDays(new Date(), 180),
          },
        }
      : {}),
  };

  const contracts = await prisma.contract.findMany({
    where,
    include: {
      customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
      assignedUser: { select: { id: true, name: true } },
    },
    orderBy: { contractEnd: "asc" },
  });

  return NextResponse.json(contracts);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const data = await req.json();

    const contractStart = data.contractStart ? new Date(data.contractStart) : null;
    let contractEnd = data.contractEnd ? new Date(data.contractEnd) : null;
    let cancellationDeadline = null;
    let renewalPossibleFrom = null;

    if (contractEnd) {
      const cancellationDays = data.cancellationPeriodDays ? parseInt(data.cancellationPeriodDays) : 90;
      cancellationDeadline = addDays(contractEnd, -cancellationDays);
      renewalPossibleFrom = subMonths(contractEnd, 6);
    }

    const contract = await prisma.contract.create({
      data: {
        ...data,
        assignedUserId: data.assignedUserId || session.userId,
        contractStart,
        contractEnd,
        cancellationDeadline,
        renewalPossibleFrom,
        cancellationPeriodDays: data.cancellationPeriodDays ? parseInt(data.cancellationPeriodDays) : 90,
        monthlyPrice: data.monthlyPrice ? parseFloat(data.monthlyPrice) : null,
        oneTimePayment: data.oneTimePayment ? parseFloat(data.oneTimePayment) : null,
        expectedProviderCommission: data.expectedProviderCommission
          ? parseFloat(data.expectedProviderCommission)
          : null,
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    // Automatisch Reminder-Aufgaben erstellen
    if (contractEnd) {
      await createContractTasks(contract.id, data.customerId, data.assignedUserId || session.userId, contractEnd);
    }

    return NextResponse.json(contract, { status: 201 });
  } catch (error) {
    console.error("Create contract error:", error);
    return NextResponse.json({ error: "Fehler beim Erstellen des Vertrags" }, { status: 500 });
  }
}

async function createContractTasks(
  contractId: string,
  customerId: string,
  assignedUserId: string,
  contractEnd: Date
) {
  const reminderRules = await prisma.reminderRule.findMany({
    where: { active: true, triggerType: "DAYS_BEFORE_CONTRACT_END" },
  });

  const defaultRules = [
    { days: 180, title: "Vertragsverlängerung Prüfung: Vertrag in 6 Monaten fällig", type: "VERTRAG_PRUEFEN" as const },
    { days: 120, title: "Kunden wegen Vertragsverlängerung kontaktieren", type: "ANRUF" as const },
    { days: 90, title: "Angebot zur Vertragsverlängerung vorbereiten", type: "ANGEBOT_SENDEN" as const },
    { days: 60, title: "Nachfassaktion: Vertragsverlängerung", type: "NACHFASSEN" as const },
    { days: 30, title: "KRITISCH: Vertrag läuft bald aus!", type: "ANRUF" as const },
  ];

  const rules = reminderRules.length > 0
    ? reminderRules.map((r) => ({
        days: r.daysOffset,
        title: r.taskTitle,
        type: r.taskType,
      }))
    : defaultRules;

  for (const rule of rules) {
    const dueDate = addDays(contractEnd, -rule.days);
    if (dueDate > new Date()) {
      await prisma.task.create({
        data: {
          title: rule.title,
          taskType: rule.type,
          contractId,
          customerId,
          assignedUserId,
          dueDate,
          priority: rule.days <= 30 ? "SEHR_HOCH" : rule.days <= 60 ? "HOCH" : "MITTEL",
          autoCreated: true,
          status: "OFFEN",
        },
      });
    }
  }
}
