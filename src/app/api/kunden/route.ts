import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";
import { generateInternalNumber } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status");
  const type = searchParams.get("type");
  const userId = searchParams.get("userId");
  const minScore = searchParams.get("minScore");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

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
    ...(userId && isAdmin ? { assignedUserId: userId } : {}),
    ...(status ? { status } : {}),
    ...(type ? { customerType: type } : {}),
    ...(minScore ? { aiLeadScore: { gte: parseInt(minScore) } } : {}),
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: "insensitive" } },
            { lastName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
            { companyName: { contains: search, mode: "insensitive" } },
            { internalNumber: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      include: {
        assignedUser: { select: { id: true, name: true } },
        _count: {
          select: {
            contracts: true,
            tasks: { where: { status: { in: ["OFFEN", "UEBERFAELLIG"] } } },
            opportunities: { where: { status: { notIn: ["GEWONNEN", "VERLOREN", "STORNIERT"] } } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.customer.count({ where }),
  ]);

  return NextResponse.json({ customers, total, page, limit });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const data = await req.json();
    const isAdmin = session.role === "ADMIN" || session.role === "MANAGER";

    const customer = await prisma.customer.create({
      data: {
        ...data,
        internalNumber: generateInternalNumber(),
        assignedUserId: data.assignedUserId || session.userId,
        birthDate: data.birthDate ? new Date(data.birthDate) : null,
        nextContactAt: data.nextContactAt ? new Date(data.nextContactAt) : null,
        lastContactAt: data.lastContactAt ? new Date(data.lastContactAt) : null,
        gdprConsentDate: data.gdprConsent && !data.gdprConsentDate ? new Date() : data.gdprConsentDate ? new Date(data.gdprConsentDate) : null,
      },
    });

    return NextResponse.json(customer, { status: 201 });
  } catch (error) {
    console.error("Create customer error:", error);
    return NextResponse.json({ error: "Fehler beim Erstellen des Kunden" }, { status: 500 });
  }
}
