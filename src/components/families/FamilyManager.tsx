"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createFamilyAction,
  inviteFamilyMemberAction,
  removeFamilyMemberAction,
  type FamilyActionState,
} from "@/app/actions/family-actions";

type Props = {
  activeFamily?: {
    id: string;
    name: string;
    createdBy: string;
  };
  currentUserId: string;
  members: { id: string; name: string; username: string; isAdmin: boolean }[];
  candidates: { id: string; name: string; username: string }[];
};

function ActionMessage({ state }: { state: FamilyActionState }) {
  if (!state.error && !state.success) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`mt-2 text-sm ${state.error ? "text-red-300" : "text-emerald-300"}`}
    >
      {state.error ?? state.success}
    </p>
  );
}

export function FamilyManager({
  activeFamily,
  currentUserId,
  members,
  candidates,
}: Props) {
  const router = useRouter();
  const [createState, createAction, creating] = useActionState(
    createFamilyAction,
    {}
  );
  const inviteAction = activeFamily
    ? inviteFamilyMemberAction.bind(null, activeFamily.id)
    : async () => ({});
  const [inviteState, submitInvite, inviting] = useActionState(
    inviteAction,
    {}
  );
  const [removeState, setRemoveState] = useState<FamilyActionState>({});
  const [removing, startRemoving] = useTransition();

  function removeMember(memberId: string) {
    if (!activeFamily) return;
    startRemoving(async () => {
      const result = await removeFamilyMemberAction(activeFamily.id, memberId);
      setRemoveState(result);
      if (result.success) router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      {activeFamily && (
        <section className="space-y-5 rounded-2xl border border-fpn-gold/20 bg-white/[0.03] p-5">
          <div>
            <h3 className="text-xl font-semibold text-fpn-cream">
              {activeFamily.name}
            </h3>
            <p className="mt-1 text-sm text-fpn-snow/60">
              {members.length} {members.length === 1 ? "membro" : "membros"}
            </p>
          </div>

          <ul className="divide-y divide-white/10">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-fpn-cream">{member.name}</p>
                  <p className="text-sm text-fpn-snow/55">@{member.username}</p>
                </div>
                {member.isAdmin ? (
                  <span className="rounded-full bg-fpn-gold/10 px-3 py-1 text-xs text-fpn-gold">
                    Administrador
                  </span>
                ) : activeFamily.createdBy === currentUserId ? (
                  <button
                    type="button"
                    disabled={removing}
                    onClick={() => removeMember(member.id)}
                    className="rounded-lg border border-red-300/30 px-3 py-2 text-sm text-red-200 hover:bg-red-400/10 disabled:opacity-50"
                  >
                    Retirar
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          {removeState.error && <ActionMessage state={removeState} />}
          {activeFamily.createdBy === currentUserId && (
            <form action={submitInvite} className="border-t border-white/10 pt-5">
              <label
                htmlFor="family-invite-user"
                className="mb-2 block text-sm text-fpn-cream"
              >
                Convidar pessoa da plataforma
              </label>
              <div className="flex flex-wrap gap-2">
                <select
                  id="family-invite-user"
                  name="userId"
                  required
                  defaultValue=""
                  disabled={candidates.length === 0 || inviting}
                  className="min-h-11 min-w-56 flex-1 rounded-lg border border-fpn-gold/30 bg-fpn-green px-3 py-2 text-white focus:border-fpn-gold focus:outline-none"
                >
                  <option value="" disabled>
                    {candidates.length ? "Seleciona uma pessoa" : "Sem pessoas para convidar"}
                  </option>
                  {candidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.name} (@{candidate.username})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={inviting || candidates.length === 0}
                  className="min-h-11 rounded-lg bg-fpn-gold px-4 py-2 text-sm font-semibold text-fpn-green disabled:opacity-50"
                >
                  {inviting ? "A adicionar..." : "Adicionar"}
                </button>
              </div>
              <ActionMessage state={inviteState} />
            </form>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-fpn-gold/20 bg-white/[0.03] p-5">
        <h3 className="text-xl font-semibold text-fpn-cream">Criar família</h3>
        <p className="mt-1 text-sm text-fpn-snow/60">
          Serás o administrador e poderás convidar pessoas da plataforma.
        </p>
        <form action={createAction} className="mt-4 flex flex-wrap gap-2">
          <label htmlFor="family-name" className="sr-only">
            Nome da família
          </label>
          <input
            id="family-name"
            name="name"
            type="text"
            minLength={2}
            maxLength={100}
            required
            placeholder="Nome da família"
            className="min-h-11 min-w-56 flex-1 rounded-lg border border-fpn-gold/30 bg-white/10 px-3 py-2 text-white placeholder:text-fpn-snow/45 focus:border-fpn-gold focus:outline-none"
          />
          <button
            type="submit"
            disabled={creating}
            className="min-h-11 rounded-lg bg-fpn-red px-4 py-2 text-sm font-semibold text-white hover:bg-fpn-red-dark disabled:opacity-50"
          >
            {creating ? "A criar..." : "Criar família"}
          </button>
        </form>
        <ActionMessage state={createState} />
      </section>
    </div>
  );
}
