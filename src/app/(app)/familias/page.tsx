import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { familyMembers, user } from "@/db/schema";
import { getFamilyContext } from "@/lib/family-context";
import { AppShell } from "@/components/layout/AppShell";
import { FamilyManager } from "@/components/families/FamilyManager";
import { PageSkeleton } from "@/components/ui/PageSkeleton";

export const instant = false;

export default function FamiliesPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="form" />}>
      <AuthenticatedFamiliesPage />
    </Suspense>
  );
}

async function AuthenticatedFamiliesPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login?returnTo=%2Ffamilias");

  const context = await getFamilyContext(session.user.id);
  const [members, allUsers] = await Promise.all([
    context.activeFamily
      ? db
          .select({
            id: user.id,
            name: user.name,
            username: user.username,
          })
          .from(familyMembers)
          .innerJoin(user, eq(familyMembers.userId, user.id))
          .where(eq(familyMembers.familyId, context.activeFamily.id))
          .orderBy(asc(user.name))
      : Promise.resolve([]),
    db
      .select({ id: user.id, name: user.name, username: user.username })
      .from(user)
      .orderBy(asc(user.name)),
  ]);
  const memberIds = new Set(members.map((member) => member.id));
  const candidates = allUsers.filter(
    (candidate) => !memberIds.has(candidate.id)
  );

  return (
    <AppShell
      userName={session.user.name}
      userId={session.user.id}
      families={context.families}
      selectedFamilyId={context.activeFamily?.id}
    >
      <section className="mx-auto max-w-2xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-fpn-cream">As minhas famílias</h2>
          <p className="mt-1 text-sm text-fpn-snow/70">
            Escolhe a família ativa no menu ou gere os seus membros. Só quem a
            criou pode convidar ou retirar pessoas.
          </p>
        </div>
        <FamilyManager
          activeFamily={context.activeFamily}
          currentUserId={session.user.id}
          members={members.map((member) => ({
            ...member,
            isAdmin: member.id === context.activeFamily?.createdBy,
          }))}
          candidates={candidates}
        />
      </section>
    </AppShell>
  );
}
