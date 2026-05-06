import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { addDays, addMonths, subMonths, subDays } from "date-fns";
import * as dotenv from "dotenv";
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  console.log("🌱 Seeding Datenbank...");

  // Admin anlegen
  const adminHash = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.de" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@demo.de",
      passwordHash: adminHash,
      role: "ADMIN",
      phone: "+49 30 12345678",
    },
  });

  // Vertriebler anlegen
  const salesHash = await bcrypt.hash("sales123", 12);
  const sales1 = await prisma.user.upsert({
    where: { email: "mueller@demo.de" },
    update: {},
    create: {
      name: "Thomas Müller",
      email: "mueller@demo.de",
      passwordHash: salesHash,
      role: "SALES",
      phone: "+49 171 1234567",
    },
  });

  const sales2 = await prisma.user.upsert({
    where: { email: "schmidt@demo.de" },
    update: {},
    create: {
      name: "Sandra Schmidt",
      email: "schmidt@demo.de",
      passwordHash: salesHash,
      role: "SALES",
      phone: "+49 172 9876543",
    },
  });

  // Provisionsregeln
  await prisma.commissionRule.upsert({
    where: { id: "rule-1" },
    update: {},
    create: {
      id: "rule-1",
      userId: sales1.id,
      ruleName: "Standard Mobilfunk",
      ruleType: "FIXED",
      productType: "MOBILFUNK",
      fixedAmount: 40,
    },
  });

  await prisma.commissionRule.upsert({
    where: { id: "rule-2" },
    update: {},
    create: {
      id: "rule-2",
      userId: sales1.id,
      ruleName: "Glasfaser Provision",
      ruleType: "FIXED",
      productType: "GLASFASER",
      fixedAmount: 100,
    },
  });

  await prisma.commissionRule.upsert({
    where: { id: "rule-3" },
    update: {},
    create: {
      id: "rule-3",
      userId: sales2.id,
      ruleName: "30% Anteil Gesamtprovision",
      ruleType: "PERCENTAGE",
      percentage: 30,
    },
  });

  // Kunden anlegen
  const kunden = [
    {
      id: "kunde-1",
      firstName: "Max",
      lastName: "Müller",
      phone: "+49 171 1111111",
      email: "max.mueller@gmail.com",
      city: "Berlin",
      zip: "10115",
      customerType: "PRIVATKUNDE",
      status: "AKTIV",
      source: "BESTANDSKUNDE",
      assignedUserId: sales1.id,
      internalNumber: "KD-10001",
      gdprConsent: true,
      tags: ["Familie", "VVL-bald"],
      hasChildren: true,
      currentMobileProvider: "Vodafone",
      interestedInGlasfaser: true,
      aiLeadScore: 87,
    },
    {
      id: "kunde-2",
      firstName: "Julia",
      lastName: "Becker",
      phone: "+49 172 2222222",
      email: "julia.becker@web.de",
      city: "Hamburg",
      zip: "20095",
      customerType: "FAMILIE",
      status: "AKTIV",
      source: "EMPFEHLUNG",
      assignedUserId: sales1.id,
      internalNumber: "KD-10002",
      gdprConsent: true,
      tags: ["Familie", "MagentaTV"],
      interestedInMagentaTV: true,
      aiLeadScore: 72,
    },
    {
      id: "kunde-3",
      firstName: "Firma",
      lastName: "ABC GmbH",
      companyName: "ABC GmbH",
      phone: "+49 30 9999999",
      email: "info@abc-gmbh.de",
      city: "München",
      zip: "80331",
      customerType: "FIRMA",
      status: "AKTIV",
      source: "AUSSENDIENST",
      assignedUserId: sales2.id,
      internalNumber: "KD-10003",
      gdprConsent: true,
      tags: ["Business", "High-Potenzial"],
      businessPotential: "HOCH",
      employeeCount: 25,
      possibleSimCards: 20,
      aiLeadScore: 91,
    },
    {
      id: "kunde-4",
      firstName: "Ali",
      lastName: "Yilmaz",
      phone: "+49 176 4444444",
      email: "ali.y@outlook.com",
      city: "Köln",
      zip: "50667",
      customerType: "PRIVATKUNDE",
      status: "AKTIV",
      source: "SHOP",
      assignedUserId: sales2.id,
      internalNumber: "KD-10004",
      gdprConsent: false,
      tags: ["Glasfaser"],
      interestedInGlasfaser: true,
      aiLeadScore: 65,
    },
    {
      id: "kunde-5",
      firstName: "Lisa",
      lastName: "Hoffmann",
      phone: "+49 151 5555555",
      email: "lisa.hoffmann@gmx.de",
      city: "Frankfurt",
      zip: "60311",
      customerType: "PRIVATKUNDE",
      status: "POTENZIELL",
      source: "WEBSITE",
      assignedUserId: sales1.id,
      internalNumber: "KD-10005",
      gdprConsent: true,
      tags: ["Neukunde"],
      aiLeadScore: 55,
    },
  ];

  for (const kunde of kunden) {
    await prisma.customer.upsert({
      where: { id: kunde.id },
      update: {},
      create: kunde as Parameters<typeof prisma.customer.create>[0]["data"],
    });
  }

  // Verträge anlegen
  const now = new Date();
  const vertraege = [
    {
      id: "vertrag-1",
      customerId: "kunde-1",
      assignedUserId: sales1.id,
      contractType: "MOBILFUNK",
      tariffName: "MagentaMobil M",
      contractStart: subMonths(now, 18),
      contractEnd: addDays(now, 62),
      cancellationPeriodDays: 90,
      cancellationDeadline: subDays(addDays(now, 62), 90),
      renewalPossibleFrom: subMonths(addDays(now, 62), 6),
      monthlyPrice: 39.99,
      devicePurchased: true,
      deviceName: "iPhone 14",
      status: "VERLAENGERBAR",
      expectedProviderCommission: 200,
      commissionStatus: "ERWARTET",
    },
    {
      id: "vertrag-2",
      customerId: "kunde-2",
      assignedUserId: sales1.id,
      contractType: "MAGENTA_TV",
      tariffName: "MagentaTV S",
      contractStart: subMonths(now, 12),
      contractEnd: addDays(now, 365),
      cancellationPeriodDays: 90,
      monthlyPrice: 10.00,
      status: "AKTIV",
      expectedProviderCommission: 50,
      commissionStatus: "ERHALTEN",
    },
    {
      id: "vertrag-3",
      customerId: "kunde-3",
      assignedUserId: sales2.id,
      contractType: "BUSINESS_MOBILFUNK",
      tariffName: "MagentaBusiness M 10-Karten",
      contractStart: subMonths(now, 6),
      contractEnd: addDays(now, 548),
      cancellationPeriodDays: 90,
      monthlyPrice: 299.90,
      status: "AKTIV",
      expectedProviderCommission: 800,
      commissionStatus: "ERHALTEN",
      receivedProviderCommission: 800,
    },
    {
      id: "vertrag-4",
      customerId: "kunde-4",
      assignedUserId: sales2.id,
      contractType: "MOBILFUNK",
      tariffName: "MagentaMobil L",
      contractStart: subMonths(now, 22),
      contractEnd: addDays(now, 28),
      cancellationPeriodDays: 90,
      monthlyPrice: 49.99,
      devicePurchased: true,
      deviceName: "Samsung Galaxy S23",
      status: "BALD_VERLAENGERBAR",
      expectedProviderCommission: 180,
      commissionStatus: "OFFEN",
    },
  ];

  for (const v of vertraege) {
    await prisma.contract.upsert({
      where: { id: v.id },
      update: {},
      create: v as Parameters<typeof prisma.contract.create>[0]["data"],
    });
  }

  // Aufgaben anlegen
  const aufgaben = [
    {
      id: "task-1",
      customerId: "kunde-1",
      contractId: "vertrag-1",
      assignedUserId: sales1.id,
      title: "KRITISCH: Vertrag läuft in 62 Tagen aus!",
      taskType: "ANRUF",
      dueDate: addDays(now, 1),
      priority: "SEHR_HOCH",
      status: "OFFEN",
      autoCreated: true,
    },
    {
      id: "task-2",
      customerId: "kunde-4",
      contractId: "vertrag-4",
      assignedUserId: sales2.id,
      title: "KRITISCH: Vertrag von Yilmaz läuft in 28 Tagen aus!",
      taskType: "ANRUF",
      dueDate: subDays(now, 3),
      priority: "SEHR_HOCH",
      status: "UEBERFAELLIG",
      autoCreated: true,
    },
    {
      id: "task-3",
      customerId: "kunde-2",
      assignedUserId: sales1.id,
      title: "Glasfaser-Angebot für Familie Becker anfragen",
      taskType: "EMAIL",
      dueDate: addDays(now, 0),
      priority: "HOCH",
      status: "OFFEN",
    },
    {
      id: "task-4",
      customerId: "kunde-3",
      assignedUserId: sales2.id,
      title: "Business-Erweiterung ABC GmbH besprechen",
      taskType: "SONSTIGES",
      dueDate: addDays(now, 7),
      priority: "HOCH",
      status: "OFFEN",
    },
    {
      id: "task-5",
      customerId: "kunde-5",
      assignedUserId: sales1.id,
      title: "Neukunden-Angebot nachfassen",
      taskType: "WHATSAPP",
      dueDate: subDays(now, 2),
      priority: "MITTEL",
      status: "UEBERFAELLIG",
      autoCreated: true,
    },
  ];

  for (const t of aufgaben) {
    await prisma.task.upsert({
      where: { id: t.id },
      update: {},
      create: t as Parameters<typeof prisma.task.create>[0]["data"],
    });
  }

  // Opportunities anlegen
  const opps = [
    {
      id: "opp-1",
      customerId: "kunde-1",
      contractId: "vertrag-1",
      assignedUserId: sales1.id,
      type: "VERTRAGSVERLAENGERUNG",
      estimatedRevenue: 39.99 * 24,
      expectedCommission: 200,
      probability: 80,
      priority: "SEHR_HOCH",
      status: "KONTAKTIERT",
      nextStep: "Angebot mit iPhone 16 vorbereiten",
      nextActionDate: addDays(now, 2),
    },
    {
      id: "opp-2",
      customerId: "kunde-1",
      assignedUserId: sales1.id,
      type: "GLASFASER",
      estimatedRevenue: 49.99 * 24,
      expectedCommission: 150,
      probability: 60,
      priority: "HOCH",
      status: "NEU",
      nextStep: "Verfügbarkeit prüfen",
    },
    {
      id: "opp-3",
      customerId: "kunde-3",
      assignedUserId: sales2.id,
      type: "BUSINESS_TARIF",
      estimatedRevenue: 499.00 * 24,
      expectedCommission: 1200,
      probability: 70,
      priority: "SEHR_HOCH",
      status: "ANGEBOT_ERSTELLT",
      nextStep: "Angebot nachfassen",
      nextActionDate: addDays(now, 3),
      aiRecommendation: "Hohe Abschlusswahrscheinlichkeit. Glasfaser und MagentaTV als Paket anbieten.",
    },
    {
      id: "opp-4",
      customerId: "kunde-4",
      contractId: "vertrag-4",
      assignedUserId: sales2.id,
      type: "VERTRAGSVERLAENGERUNG",
      estimatedRevenue: 49.99 * 24,
      expectedCommission: 180,
      probability: 90,
      priority: "SEHR_HOCH",
      status: "WARTET_AUF_ANTWORT",
      nextStep: "Dringlich: Entscheidung bis Ende Woche",
    },
    {
      id: "opp-5",
      customerId: "kunde-2",
      assignedUserId: sales1.id,
      type: "MAGENTA_TV",
      estimatedRevenue: 15.00 * 24,
      expectedCommission: 50,
      probability: 65,
      priority: "MITTEL",
      status: "NEU",
    },
  ];

  for (const o of opps) {
    await prisma.opportunity.upsert({
      where: { id: o.id },
      update: {},
      create: o as Parameters<typeof prisma.opportunity.create>[0]["data"],
    });
  }

  // Provisionen
  await prisma.commission.upsert({
    where: { id: "comm-1" },
    update: {},
    create: {
      id: "comm-1",
      customerId: "kunde-3",
      contractId: "vertrag-3",
      userId: sales2.id,
      productType: "BUSINESS_MOBILFUNK",
      dealDate: subMonths(now, 6),
      expectedProviderCommission: 800,
      receivedProviderCommission: 800,
      calculatedSalesCommission: 240,
      finalSalesCommission: 240,
      payoutStatus: "AUSGEZAHLT",
      payoutDate: subMonths(now, 5),
      chargebackUntil: addDays(subMonths(now, 6), 180),
    },
  });

  await prisma.commission.upsert({
    where: { id: "comm-2" },
    update: {},
    create: {
      id: "comm-2",
      customerId: "kunde-2",
      contractId: "vertrag-2",
      userId: sales1.id,
      productType: "MAGENTA_TV",
      dealDate: subMonths(now, 12),
      expectedProviderCommission: 50,
      receivedProviderCommission: 50,
      calculatedSalesCommission: 40,
      finalSalesCommission: 40,
      payoutStatus: "AUSGEZAHLT",
      payoutDate: subMonths(now, 11),
      chargebackUntil: addDays(subMonths(now, 12), 180),
    },
  });

  await prisma.commission.upsert({
    where: { id: "comm-3" },
    update: {},
    create: {
      id: "comm-3",
      customerId: "kunde-4",
      userId: sales2.id,
      productType: "MOBILFUNK",
      dealDate: subMonths(now, 22),
      expectedProviderCommission: 180,
      receivedProviderCommission: 180,
      calculatedSalesCommission: 54,
      finalSalesCommission: 54,
      payoutStatus: "FREIGEGEBEN",
      chargebackUntil: addDays(subMonths(now, 22), 180),
    },
  });

  // Interaktionen
  await prisma.interaction.createMany({
    skipDuplicates: true,
    data: [
      {
        id: "int-1",
        customerId: "kunde-1",
        userId: sales1.id,
        type: "ANRUF",
        summary: "Erstkontakt wegen VVL. Kunde interessiert an neuem iPhone.",
        result: "Angebot wird vorbereitet.",
        nextStep: "iPhone 16 Pro Angebot senden",
        createdAt: subDays(now, 5),
      },
      {
        id: "int-2",
        customerId: "kunde-3",
        userId: sales2.id,
        type: "MEETING",
        summary: "Bedarfsanalyse mit GF. Expansion auf 30 Mitarbeiter geplant.",
        result: "Business-Paket Angebot angefordert.",
        nextStep: "Angebot mit Glasfaser und 30 SIM-Karten erstellen",
        createdAt: subDays(now, 10),
      },
    ],
  });

  // Reminder-Regeln (Defaults)
  const defaultRules = [
    { triggerType: "DAYS_BEFORE_CONTRACT_END", daysOffset: 180, taskTitle: "VVL-Prüfung: Vertrag in 6 Monaten fällig", taskType: "VERTRAG_PRUEFEN", name: "VVL 180 Tage" },
    { triggerType: "DAYS_BEFORE_CONTRACT_END", daysOffset: 120, taskTitle: "Kunden wegen Vertragsverlängerung kontaktieren", taskType: "ANRUF", name: "VVL 120 Tage" },
    { triggerType: "DAYS_BEFORE_CONTRACT_END", daysOffset: 90, taskTitle: "Angebot zur Vertragsverlängerung vorbereiten", taskType: "ANGEBOT_SENDEN", name: "VVL 90 Tage" },
    { triggerType: "DAYS_BEFORE_CONTRACT_END", daysOffset: 60, taskTitle: "Nachfassaktion: Vertragsverlängerung", taskType: "NACHFASSEN", name: "VVL 60 Tage" },
    { triggerType: "DAYS_BEFORE_CONTRACT_END", daysOffset: 30, taskTitle: "KRITISCH: Vertrag läuft bald aus!", taskType: "ANRUF", name: "VVL 30 Tage" },
    { triggerType: "DAYS_AFTER_OFFER_SENT", daysOffset: 7, taskTitle: "Angebot nachfassen", taskType: "NACHFASSEN", name: "Angebot Nachfassen 7 Tage" },
    { triggerType: "DAYS_AFTER_CLOSE", daysOffset: 30, taskTitle: "Provision prüfen nach Abschluss", taskType: "PROVISION_PRUEFEN", name: "Provision prüfen 30 Tage" },
    { triggerType: "DAYS_WITHOUT_CONTACT", daysOffset: 90, taskTitle: "Kunde erneut kontaktieren", taskType: "ANRUF", name: "Kein Kontakt 90 Tage" },
  ];

  for (const rule of defaultRules) {
    await prisma.reminderRule.upsert({
      where: { id: rule.name.toLowerCase().replace(/ /g, "-") },
      update: {},
      create: {
        id: rule.name.toLowerCase().replace(/ /g, "-"),
        name: rule.name,
        triggerType: rule.triggerType as "DAYS_BEFORE_CONTRACT_END",
        daysOffset: rule.daysOffset,
        taskTitle: rule.taskTitle,
        taskType: rule.taskType as "ANRUF",
        active: true,
      },
    });
  }

  console.log("✅ Seeding erfolgreich!");
  console.log("");
  console.log("Demo-Zugangsdaten:");
  console.log("  Admin:      admin@demo.de   / admin123");
  console.log("  Vertriebler: mueller@demo.de / sales123");
  console.log("  Vertriebler: schmidt@demo.de / sales123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
