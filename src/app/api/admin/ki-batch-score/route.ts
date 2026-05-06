import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { force = false } = await req.json().catch(() => ({}));

  const customers = await prisma.customer.findMany({
    where: force ? {} : { aiLeadScore: null },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      customerType: true,
      status: true,
      businessPotential: true,
      lastContactAt: true,
      nextContactAt: true,
      tags: true,
      _count: {
        select: {
          contracts: true,
          opportunities: { where: { status: { notIn: ["GEWONNEN", "VERLOREN", "STORNIERT"] } } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 15,
  });

  let processed = 0;
  let failed = 0;

  for (const customer of customers) {
    try {
      const prompt = `Berechne einen Lead-Score (0-100) für diesen Kunden und erkläre kurz warum:
${JSON.stringify({
  name: `${customer.firstName} ${customer.lastName}`,
  type: customer.customerType,
  status: customer.status,
  businessPotential: customer.businessPotential,
  lastContact: customer.lastContactAt,
  nextContact: customer.nextContactAt,
  tags: customer.tags,
  openDeals: customer._count.opportunities,
  contracts: customer._count.contracts,
}, null, 2)}
Format: Score: XX/100 - [Begründung in 1-2 Sätzen]`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "Du bist ein KI-Assistent für Telekom-Vertriebler. Antworte auf Deutsch, präzise und verkaufsorientiert." },
          { role: "user", content: prompt },
        ],
        max_tokens: 150,
      });

      const response = completion.choices[0]?.message?.content || "";
      const match = response.match(/Score:\s*(\d+)/i);
      if (match) {
        const score = parseInt(match[1]);
        if (score >= 0 && score <= 100) {
          await prisma.customer.update({
            where: { id: customer.id },
            data: { aiLeadScore: score, aiLeadScoreUpdatedAt: new Date() },
          });
          processed++;
        }
      }
    } catch {
      failed++;
    }
  }

  return NextResponse.json({ processed, failed, total: customers.length });
}
