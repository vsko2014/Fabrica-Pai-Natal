import { cookies } from "next/headers";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { families, familyMembers } from "@/db/schema";

export const ACTIVE_FAMILY_COOKIE = "fpn-active-family";

export type FamilyOption = {
  id: string;
  name: string;
  createdBy: string;
};

export async function getFamilyContext(userId: string): Promise<{
  families: FamilyOption[];
  activeFamily: FamilyOption | undefined;
}> {
  const [memberships, cookieStore] = await Promise.all([
    db
      .select({
        id: families.id,
        name: families.name,
        createdBy: families.createdBy,
      })
      .from(familyMembers)
      .innerJoin(families, eq(familyMembers.familyId, families.id))
      .where(eq(familyMembers.userId, userId))
      .orderBy(asc(families.createdAt)),
    cookies(),
  ]);
  const requestedFamilyId = cookieStore.get(ACTIVE_FAMILY_COOKIE)?.value;
  const activeFamily =
    memberships.find((family) => family.id === requestedFamilyId) ??
    memberships[0];

  return { families: memberships, activeFamily };
}

export async function isFamilyMember(
  familyId: string,
  userId: string
): Promise<boolean> {
  const [membership] = await db
    .select({ userId: familyMembers.userId })
    .from(familyMembers)
    .where(
      and(
        eq(familyMembers.familyId, familyId),
        eq(familyMembers.userId, userId)
      )
    )
    .limit(1);
  return Boolean(membership);
}
