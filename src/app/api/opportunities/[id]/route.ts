import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { addDays } from "date-fns";
import type { ContractType } from "@/generated/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const data = await req.json();
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const existingOpp = await prisma.opportunity.findFirst({
    where: { id, ...(!isAdmin ? { assignedUserId: session.userId } : {}) },
  });

  if (!existingOpp) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });

  const updated = await prisma.opportunity.update({
    where: { id },
    data: {
      ...data,
      ...(data.status === "GEWONNEN" ? { closedAt: new Date() } : {}),
    },
  });

  // Automation: Wenn gewonnen → Provision erstellen
  if (data.status === "GEWONNEN" && existingOpp.status !== "GEWONNEN") {
    const oppProductType = opportunityTypeToContractType(existingOpp.type);
    const commissionRules = await prisma.commissionRule.findMany({
      where: { userId: existingOpp.assignedUserId || "", active: true },
      orderBy: { createdAt: "desc" },
    });

    if (commissionRules.length > 0 && existingOpp.customerId) {
      // Prefer product-specific rule, then general PERCENTAGE/FIXED
      const productRule = commissionRules.find(
        (r) => r.ruleType === "PRODUCT_PERCENTAGE" && r.productType === oppProductType
      );
      const rule = productRule || commissionRules[0];
      let calcCommission = 0;

      if (rule.ruleType === "FIXED" && rule.fixedAmount) {
        calcCommission = Number(rule.fixedAmount);
      } else if (
        (rule.ruleType === "PERCENTAGE" || rule.ruleType === "PRODUCT_PERCENTAGE") &&
        rule.percentage &&
        existingOpp.expectedCommission
      ) {
        calcCommission = (Number(existingOpp.expectedCommission) * Number(rule.percentage)) / 100;
      }

      await prisma.commission.create({
        data: {
          customerId: existingOpp.customerId,
          opportunityId: existingOpp.id,
          userId: existingOpp.assignedUserId || session.userId,
          productType: oppProductType,
          dealDate: new Date(),
          expectedProviderCommission: existingOpp.expectedCommission,
          appliedRuleType: rule.ruleType,
          calculatedSalesCommission: calcCommission,
          finalSalesCommission: calcCommission,
          payoutStatus: "OFFEN",
          chargebackUntil: addDays(new Date(), 180),
        },
      });
    }

    // Provision-Prüf-Aufgabe erstellen
    await prisma.task.create({
      data: {
        title: "Provision prüfen nach Abschluss",
        taskType: "PROVISION_PRUEFEN",
        customerId: existingOpp.customerId,
        opportunityId: existingOpp.id,
        assignedUserId: existingOpp.assignedUserId || session.userId,
        dueDate: addDays(new Date(), 30),
        priority: "MITTEL",
        autoCreated: true,
        status: "OFFEN",
      },
    });
  }

  return NextResponse.json(updated);
}

function opportunityTypeToContractType(type: string): ContractType {
  const map: Record<string, ContractType> = {
    VERTRAGSVERLAENGERUNG: "MOBILFUNK",
    NEUVERTRAG: "MOBILFUNK",
    GLASFASER: "GLASFASER",
    FESTNETZ: "FESTNETZ",
    MAGENTA_TV: "MAGENTA_TV",
    ZUSATZKARTE: "ZUSATZKARTE",
    GERAETEVERKAUF: "GERAET",
    ZUBEHOERVERKAUF: "ZUBEHOER",
    VERSICHERUNG: "VERSICHERUNG",
    BUSINESS_TARIF: "BUSINESS_MOBILFUNK",
    TARIFWECHSEL: "MOBILFUNK",
    WINBACK: "MOBILFUNK",
    EMPFEHLUNG: "MOBILFUNK",
    SONSTIGER_UPSELL: "SONSTIGES",
  };
  return map[type] || "MOBILFUNK";
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  await prisma.opportunity.deleteMany({
    where: { id, ...(!isAdmin ? { assignedUserId: session.userId } : {}) },
  });

  return NextResponse.json({ success: true });
}
