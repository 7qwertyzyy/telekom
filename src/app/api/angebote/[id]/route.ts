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

  const existingOffer = await prisma.offer.findFirst({
    where: { id, ...(!isAdmin ? { userId: session.userId } : {}) },
  });
  if (!existingOffer) return NextResponse.json({ error: "Nicht gefunden oder keine Berechtigung" }, { status: 404 });

  const updated = await prisma.offer.update({ where: { id }, data });

  // Status-Kaskade auf verknüpften Deal
  if (data.status && data.status !== existingOffer.status && existingOffer.opportunityId) {
    const oppId = existingOffer.opportunityId;

    if (data.status === "ANGENOMMEN") {
      const opp = await prisma.opportunity.findUnique({ where: { id: oppId } });
      if (opp && opp.status !== "GEWONNEN") {
        await prisma.opportunity.update({ where: { id: oppId }, data: { status: "GEWONNEN", closedAt: new Date() } });

        // Provision automatisch erstellen
        const oppUserId = opp.assignedUserId || session.userId;
        const commissionRules = await prisma.commissionRule.findMany({
          where: { userId: oppUserId, active: true },
          orderBy: { createdAt: "desc" },
        });
        if (commissionRules.length > 0 && opp.customerId) {
          const typeMap: Record<string, ContractType> = {
            VERTRAGSVERLAENGERUNG: "MOBILFUNK", NEUVERTRAG: "MOBILFUNK", GLASFASER: "GLASFASER",
            FESTNETZ: "FESTNETZ", MAGENTA_TV: "MAGENTA_TV", ZUSATZKARTE: "ZUSATZKARTE",
            GERAETEVERKAUF: "GERAET", ZUBEHOERVERKAUF: "ZUBEHOER", VERSICHERUNG: "VERSICHERUNG",
            BUSINESS_TARIF: "BUSINESS_MOBILFUNK", TARIFWECHSEL: "MOBILFUNK", WINBACK: "MOBILFUNK",
            EMPFEHLUNG: "MOBILFUNK", SONSTIGER_UPSELL: "SONSTIGES",
          };
          const productType: ContractType = typeMap[opp.type] || "MOBILFUNK";
          const rule = commissionRules.find(r => r.ruleType === "PRODUCT_PERCENTAGE" && r.productType === productType)
            || commissionRules[0];
          let calc = 0;
          if (rule.ruleType === "FIXED" && rule.fixedAmount) {
            calc = Number(rule.fixedAmount);
          } else if ((rule.ruleType === "PERCENTAGE" || rule.ruleType === "PRODUCT_PERCENTAGE") && rule.percentage && opp.expectedCommission) {
            calc = (Number(opp.expectedCommission) * Number(rule.percentage)) / 100;
          }
          await prisma.commission.create({
            data: {
              customerId: opp.customerId, opportunityId: oppId, userId: oppUserId,
              productType, dealDate: new Date(),
              expectedProviderCommission: opp.expectedCommission,
              appliedRuleType: rule.ruleType,
              calculatedSalesCommission: calc, finalSalesCommission: calc,
              payoutStatus: "OFFEN", chargebackUntil: addDays(new Date(), 180),
            },
          });
        }
        await prisma.task.create({
          data: {
            title: "Provision prüfen nach Abschluss",
            taskType: "PROVISION_PRUEFEN",
            customerId: opp.customerId,
            opportunityId: oppId,
            assignedUserId: oppUserId,
            dueDate: addDays(new Date(), 30),
            priority: "MITTEL",
            autoCreated: true,
            status: "OFFEN",
          },
        });
      }
    } else if (data.status === "ABGELEHNT") {
      await prisma.opportunity.update({ where: { id: oppId }, data: { status: "VERLOREN" } });
    } else if (data.status === "INTERESSIERT") {
      await prisma.opportunity.update({ where: { id: oppId }, data: { status: "WARTET_AUF_ANTWORT" } });
    } else if (data.status === "WARTET_AUF_ANTWORT") {
      await prisma.opportunity.update({ where: { id: oppId }, data: { status: "NACHFASSEN_NOETIG" } });
    }
  }

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  const existing = await prisma.offer.findFirst({
    where: { id, ...(!isAdmin ? { userId: session.userId } : {}) },
  });
  if (!existing) return NextResponse.json({ error: "Nicht gefunden oder keine Berechtigung" }, { status: 404 });

  await prisma.offer.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
