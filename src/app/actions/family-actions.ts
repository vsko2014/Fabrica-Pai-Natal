"use server";

import { headers } from "next/headers";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { families, familyMembers, user } from "@/db/schema";
import { ACTIVE_FAMILY_COOKIE, isFamilyMember } from "@/lib/family-context";

export type FamilyActionState = {
  error?: string;
  success?: string;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getSignedInUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user;
}

async function isFamilyAdmin(familyId: string, userId: string) {
  const [family] = await db
    .select({ createdBy: families.createdBy })
    .from(families)
    .where(eq(families.id, familyId))
    .limit(1);
  return family?.createdBy === userId;
}

export async function createFamilyAction(
  _previousState: FamilyActionState,
  formData: FormData
): Promise<FamilyActionState> {
  const signedInUser = await getSignedInUser();
  if (!signedInUser) return { error: "Sessão expirada. Inicie sessão novamente." };

  const nameValue = formData.get("name");
  const name = typeof nameValue === "string" ? nameValue.trim() : "";
  if (name.length < 2 || name.length > 100) {
    return { error: "O nome da família deve ter entre 2 e 100 caracteres." };
  }

  const family = await db.transaction(async (transaction) => {
    const [createdFamily] = await transaction
      .insert(families)
      .values({ name, createdBy: signedInUser.id })
      .returning({ id: families.id });
    await transaction.insert(familyMembers).values({
      familyId: createdFamily.id,
      userId: signedInUser.id,
    });
    return createdFamily;
  });

  (await cookies()).set(ACTIVE_FAMILY_COOKIE, family.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidateFamilyPages();
  return { success: "Família criada." };
}

export async function inviteFamilyMemberAction(
  familyId: string,
  _previousState: FamilyActionState,
  formData: FormData
): Promise<FamilyActionState> {
  const signedInUser = await getSignedInUser();
  if (!signedInUser) return { error: "Sessão expirada. Inicie sessão novamente." };
  if (!uuidPattern.test(familyId) || !(await isFamilyAdmin(familyId, signedInUser.id))) {
    return { error: "Só o criador da família pode convidar pessoas." };
  }

  const invitedUserIdValue = formData.get("userId");
  const invitedUserId =
    typeof invitedUserIdValue === "string" ? invitedUserIdValue : "";
  if (!invitedUserId || invitedUserId === signedInUser.id) {
    return { error: "Selecione uma pessoa válida para convidar." };
  }

  const [invitedUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, invitedUserId))
    .limit(1);
  if (!invitedUser) return { error: "A conta selecionada não existe." };

  const [membership] = await db
    .insert(familyMembers)
    .values({ familyId, userId: invitedUser.id })
    .onConflictDoNothing()
    .returning({ userId: familyMembers.userId });
  if (!membership) return { error: "Esta pessoa já pertence à família." };

  revalidateFamilyPages();
  return { success: "Pessoa adicionada à família." };
}

export async function removeFamilyMemberAction(
  familyId: string,
  memberId: string
): Promise<FamilyActionState> {
  const signedInUser = await getSignedInUser();
  if (!signedInUser) return { error: "Sessão expirada. Inicie sessão novamente." };
  if (!uuidPattern.test(familyId) || !(await isFamilyAdmin(familyId, signedInUser.id))) {
    return { error: "Só o criador da família pode retirar pessoas." };
  }
  if (memberId === signedInUser.id) {
    return { error: "O administrador não pode retirar-se da própria família." };
  }

  const [removedMember] = await db
    .delete(familyMembers)
    .where(
      and(
        eq(familyMembers.familyId, familyId),
        eq(familyMembers.userId, memberId)
      )
    )
    .returning({ userId: familyMembers.userId });
  if (!removedMember) return { error: "A pessoa já não pertence à família." };

  revalidateFamilyPages();
  return { success: "Pessoa retirada da família." };
}

export async function selectFamilyAction(familyId: string) {
  const signedInUser = await getSignedInUser();
  if (!signedInUser || !uuidPattern.test(familyId)) {
    return { error: "Não foi possível selecionar essa família." };
  }
  if (!(await isFamilyMember(familyId, signedInUser.id))) {
    return { error: "Não pertence a essa família." };
  }

  (await cookies()).set(ACTIVE_FAMILY_COOKIE, familyId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidateFamilyPages();
  return {};
}

function revalidateFamilyPages() {
  revalidatePath("/familias");
  revalidatePath("/prendas");
  revalidatePath("/ofertas");
  revalidatePath("/prendas/nova");
}
