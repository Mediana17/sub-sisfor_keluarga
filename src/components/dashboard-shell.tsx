import type { ReactNode } from "react";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { LogoutButton } from "@/components/features/logout-button";
import type { SessionPayload } from "@/types/domain";

type DashboardPath = "/" | "/family" | "/exports";

interface DashboardShellProps {
  session: Pick<SessionPayload, "username" | "fullName" | "role">;
  activePath: DashboardPath;
  title: string;
  children: ReactNode;
}

export function DashboardShell({
  session,
  activePath,
  title,
  children,
}: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-[#f3f7f6]">
      <DashboardSidebar activePath={activePath} />

      <div className="min-w-0 lg:ml-64">
        <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 sm:px-7 lg:px-10">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
                Sub-Sisfor Keluarga
              </p>
              <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                {title}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-3 sm:gap-4">
              <div className="min-w-0 text-right">
                <p className="max-w-28 truncate text-xs font-semibold text-slate-900 sm:max-w-none sm:text-sm">
                  {session.fullName}
                </p>
                <p className="max-w-36 truncate text-[10px] text-slate-500 sm:max-w-none sm:text-xs">
                  @{session.username} ·{" "}
                  <span className="font-medium text-teal-700">
                    {session.role}
                  </span>
                </p>
              </div>
              <LogoutButton />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
