import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import OpenAI from "openai";
import { addDays } from "date-fns";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { type, customerId, input, customerData } = await req.json();

  let prompt = "";
  const systemPrompt = "Du bist ein KI-Assistent für Telekom-Vertriebler. Antworte auf Deutsch, präzise und verkaufsorientiert.";
  const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

  switch (type) {
    case "daily_briefing": {
      const now = new Date();
      const in30Days = addDays(now, 30);
      const [hotLeadsData, dueTasks, expiringContractsData, openDeals] = await Promise.all([
        prisma.customer.findMany({
          where: {
            aiLeadScore: { gte: 70 },
            ...(!isAdmin ? { assignedUserId: session.userId } : {}),
          },
          select: { firstName: true, lastName: true, aiLeadScore: true },
          orderBy: { aiLeadScore: "desc" },
          take: 5,
        }),
        prisma.task.count({
          where: {
            status: { in: ["OFFEN", "UEBERFAELLIG"] },
            dueDate: { lte: now },
            ...(!isAdmin ? { assignedUserId: session.userId } : {}),
          },
        }),
        prisma.contract.findMany({
          where: {
            contractEnd: { lte: in30Days, gte: now },
            status: { in: ["AKTIV", "BALD_VERLAENGERBAR", "VERLAENGERBAR"] },
            ...(!isAdmin ? { assignedUserId: session.userId } : {}),
          },
          select: {
            tariffName: true,
            contractEnd: true,
            customer: { select: { firstName: true, lastName: true } },
          },
          take: 5,
        }),
        prisma.opportunity.count({
          where: {
            status: { notIn: ["GEWONNEN", "VERLOREN", "STORNIERT"] },
            ...(!isAdmin ? { assignedUserId: session.userId } : {}),
          },
        }),
      ]);
      const hotLeadsList = hotLeadsData.length
        ? hotLeadsData.map((h) => `${h.firstName} ${h.lastName} (Score: ${h.aiLeadScore}/100)`).join(", ")
        : "Keine";
      const expiringList = expiringContractsData.length
        ? expiringContractsData.map((c) => `${c.customer.firstName} ${c.customer.lastName} (bis ${new Date(c.contractEnd!).toLocaleDateString("de-DE")})`).join(", ")
        : "Keine";
      prompt = `Erstelle ein motivierendes Tages-Briefing für einen Telekom-Vertriebler.

Aktuelle Situation:
- Hot Leads (KI-Score ≥ 70): ${hotLeadsList}
- Fällige/überfällige Aufgaben: ${dueTasks}
- VVL-Verträge in 30 Tagen: ${expiringList}
- Offene Deals in Pipeline: ${openDeals}

Erstelle 3-4 priorisierte Handlungspunkte für heute. Format: nummerierte Liste, jeder Punkt max. 1-2 Sätze. Beginne direkt mit "1."`;
      break;
    }
    case "churn_risk": {
      prompt = `Bewerte das Abwanderungsrisiko (Churn-Risiko) für diesen Telekom-Kunden:
${JSON.stringify(customerData, null, 2)}

Format: Risiko: HOCH/MITTEL/NIEDRIG
Begründung in 2-3 Sätzen. Was kann der Vertriebler konkret tun um den Kunden zu halten?`;
      break;
    }
    case "whatsapp_text":
      prompt = `Erstelle einen professionellen WhatsApp-Text für einen Telekom-Vertriebler an diesen Kunden:
Name: ${customerData?.name}
Situation: ${input}
Produkte: Telekom-Tarife, Smartphones, MagentaTV, Glasfaser
Der Text soll freundlich, kurz (max. 3 Sätze) und mit konkretem Angebot sein.`;
      break;

    case "next_action":
      prompt = `Analysiere folgende Kundensituation und empfehle die nächste beste Verkaufsaktion:
${JSON.stringify(customerData, null, 2)}
Gib eine konkrete, priorisierte Empfehlung in 2-3 Sätzen.`;
      break;

    case "upsell_analysis":
      prompt = `Analysiere diesen Kunden auf Upsell-Potenzial:
${JSON.stringify(customerData, null, 2)}
Liste max. 3 konkrete Upsell-Möglichkeiten mit kurzer Begründung.`;
      break;

    case "objection_handling":
      prompt = `Ein Telekom-Kunde hat folgenden Einwand: "${input}"
Gib 3 kurze, professionelle Antworten/Argumente für den Vertriebler.`;
      break;

    case "summarize_notes":
      prompt = `Fasse folgende Gesprächsnotizen professionell zusammen (2-3 Sätze, CRM-geeignet):
"${input}"`;
      break;

    case "lead_score":
      prompt = `Berechne einen Lead-Score (0-100) für diesen Kunden und erkläre kurz warum:
${JSON.stringify(customerData, null, 2)}
Format: Score: XX/100 - [Begründung in 1-2 Sätzen]`;
      break;

    default:
      prompt = input;
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      max_tokens: type === "daily_briefing" ? 700 : 500,
    });

    const response = completion.choices[0]?.message?.content || "";

    // Log speichern
    if (customerId) {
      await prisma.aiLog.create({
        data: {
          userId: session.userId,
          customerId,
          type,
          prompt,
          response,
        },
      });
    }

    // Wenn lead_score berechnet → Score in Kundendatenbank speichern
    if (type === "lead_score" && customerId) {
      const scoreMatch = response.match(/Score:\s*(\d+)/i);
      if (scoreMatch) {
        const score = parseInt(scoreMatch[1]);
        if (score >= 0 && score <= 100) {
          await prisma.customer.update({
            where: { id: customerId },
            data: { aiLeadScore: score, aiLeadScoreUpdatedAt: new Date() },
          });
        }
      }
    }

    return NextResponse.json({ response });
  } catch (error: unknown) {
    console.error("OpenAI error:", error);
    // Fallback wenn kein API-Key
    const fallbackResponse = getFallbackResponse(type, customerData, input);
    return NextResponse.json({ response: fallbackResponse });
  }
}

function getFallbackResponse(type: string, customerData: Record<string, unknown>, input: string): string {
  switch (type) {
    case "whatsapp_text":
      return `Hallo ${customerData?.name || ""},\n\nich habe gesehen, dass Ihr Vertrag bald verlängerbar ist. Ich kann Ihnen ein attraktives Angebot mit aktuellem Smartphone und MagentaEINS-Vorteil zusammenstellen. Darf ich Ihnen kurz etwas vorbereiten?\n\nViele Grüße`;
    case "next_action":
      return "Empfehlung: Kunden telefonisch kontaktieren und VVL-Angebot besprechen. Prüfen Sie ob Glasfaser oder Zusatzkarte sinnvoll wäre.";
    case "upsell_analysis":
      return "1. Glasfaser-Anschluss prüfen (falls verfügbar)\n2. MagentaTV zum Paket hinzufügen\n3. Zusatzkarte für Familienmitglieder anbieten";
    case "objection_handling":
      return `Antwort auf "${input}":\n1. Günstigeren Tarif ohne Komfortverlust prüfen\n2. MagentaEINS-Bundle für mehr Leistung zum selben Preis\n3. Gerät ohne hohe Anzahlung mit monatlicher Rate anbieten`;
    case "summarize_notes":
      return `Zusammenfassung: ${input}. Nächster Schritt: Rückruf und Angebotserstellung.`;
    case "lead_score":
      return "Score: 75/100 - Kunde hat kurzfristiges VVL-Potenzial und zeigt Interesse an Zusatzprodukten.";
    case "daily_briefing":
      return "1. Hot Leads heute kontaktieren – Kunden mit hohem KI-Score sind kaufbereit.\n2. VVL-Verträge prüfen – Kunden mit auslaufenden Verträgen proaktiv ansprechen.\n3. Überfällige Aufgaben abarbeiten – Offene Punkte heute schließen.\n4. Pipeline-Deals nachfassen – Angebote im Status 'Wartet auf Antwort' erinnern.";
    case "churn_risk":
      return "Risiko: MITTEL\nDer Kunde zeigt erste Anzeichen von Unzufriedenheit. Empfehlung: Proaktives Gespräch über Tarifoptimierung und Treue-Angebot führen.";
    default:
      return "KI-Assistent: Bitte OpenAI API-Key in den Einstellungen hinterlegen für erweiterte Funktionen.";
  }
}
