import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword } from "@/lib/auth";
import { getTeamMemberIds } from "@/lib/team-helpers";

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const idFilter = session.role === "MANAGER"
    ? { id: { in: await getTeamMemberIds(session.userId) } }
    : {};

  const users = await prisma.user.findMany({
    where: { role: { in: ["SALES", "MANAGER"] }, ...idFilter },
    include: {
      commissionRules: { where: { active: true } },
      managedTeams: { select: { id: true, name: true } },
      teamMemberships: { include: { team: { select: { id: true, name: true } } } },
      _count: {
        select: {
          assignedCustomers: true,
          commissions: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, email, password, role, phone } = await req.json();

  if (!name || !email || !password) {
    return NextResponse.json({ error: "Name, E-Mail und Passwort erforderlich" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "E-Mail bereits vorhanden" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: role || "SALES",
      phone,
    },
  });

  return NextResponse.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }, { status: 201 });
}
