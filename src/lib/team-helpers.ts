import { prisma } from "./prisma";

/**
 * Returns IDs of all users in teams managed by the given manager.
 * Returns empty array if manager has no teams.
 */
export async function getTeamMemberIds(managerId: string): Promise<string[]> {
  const teams = await prisma.team.findMany({
    where: { managerId },
    include: { members: { select: { userId: true } } },
  });
  return [...new Set(teams.flatMap((t) => t.members.map((m) => m.userId)))];
}
