import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { generateInternalNumber } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  const { customers } = await req.json();

  if (!Array.isArray(customers)) {
    return NextResponse.json({ error: "Ungültiges Format" }, { status: 400 });
  }

  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const row of customers) {
    try {
      const email = row.email || row["E-Mail"] || row["email"];
      const firstName = row.firstName || row["Vorname"] || row["first_name"];
      const lastName = row.lastName || row["Nachname"] || row["last_name"];

      if (!firstName || !lastName) {
        skipped++;
        continue;
      }

      // Check for duplicate
      if (email) {
        const existing = await prisma.customer.findFirst({
          where: { email },
        });
        if (existing) {
          skipped++;
          continue;
        }
      }

      await prisma.customer.create({
        data: {
          internalNumber: generateInternalNumber(),
          firstName,
          lastName,
          email: email || null,
          phone: row.phone || row["Telefon"] || row["Telefonnummer"] || null,
          city: row.city || row["Stadt"] || null,
          zip: row.zip || row["PLZ"] || null,
          address: row.address || row["Adresse"] || null,
          companyName: row.companyName || row["Firma"] || null,
          assignedUserId: session.userId,
          status: "AKTIV",
          source: "SONSTIGE",
        },
      });

      imported++;
    } catch (err) {
      errors.push(`Fehler bei Zeile: ${JSON.stringify(row)}`);
    }
  }

  return NextResponse.json({ imported, skipped, errors });
}
