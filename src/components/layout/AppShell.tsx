import { AppHeader } from "./AppHeader";
import type { FamilyOption } from "@/lib/family-context";

type Props = {
  userName: string;
  userId: string;
  families: FamilyOption[];
  selectedFamilyId?: string;
  children: React.ReactNode;
};

export function AppShell({
  userName,
  userId,
  families,
  selectedFamilyId,
  children,
}: Props) {
  return (
    <div className="min-h-screen">
      <AppHeader
        userName={userName}
        userId={userId}
        families={families}
        selectedFamilyId={selectedFamilyId}
      />
      <main data-tutorial-background className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
    </div>
  );
}
