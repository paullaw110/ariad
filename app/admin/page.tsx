import { AppShell } from "@/components/app-shell";

export default function AdminPage() {
  return (
    <AppShell activeSidebar="settings">
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            Placeholder. Nothing here yet.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
