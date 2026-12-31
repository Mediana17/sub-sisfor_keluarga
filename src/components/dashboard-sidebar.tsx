import Link from "next/link";

type DashboardPath = "/" | "/family" | "/exports";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Dashboard",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    href: "/family",
    label: "Input Data Keluarga",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="9" cy="8" r="3.25" />
        <path d="M3.5 19v-1.25a5.5 5.5 0 0 1 11 0V19M16 5.2a3.25 3.25 0 0 1 0 6.3m1 2.2a5.5 5.5 0 0 1 3.5 5.1V19" />
      </svg>
    ),
  },
  {
    href: "/exports",
    label: "Ekspor",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 3.5v11m0 0 4-4m-4 4-4-4M4 17.5v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
      </svg>
    ),
  },
];

export function DashboardSidebar({
  activePath,
}: {
  activePath: DashboardPath;
}) {
  return (
    <aside className="z-20 w-full bg-[#0b3028] text-white shadow-lg shadow-emerald-950/10 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col">
      <Link
        href="/"
        className="flex items-center gap-3 px-5 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200 lg:px-6 lg:py-7"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/25 text-teal-100 ring-1 ring-white/10">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="size-5"
            aria-hidden="true"
          >
            <path d="M3.5 10.5 12 4l8.5 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-14a1.5 1.5 0 0 1-1.5-1.5z" />
            <path d="M9 20v-6h6v6M7.5 10h.01M16.5 10h.01" />
          </svg>
        </span>
        <span className="min-w-0">
          <span className="block text-base font-extrabold tracking-wide">SIKAP</span>
          <span className="block truncate text-[10px] text-teal-100/70">
            Sistem Informasi Keluarga
          </span>
        </span>
      </Link>

      <p className="hidden px-6 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-100/45 lg:block">
        Menu Utama
      </p>
      <nav
        aria-label="Menu utama"
        className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3"
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={activePath === item.href ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200 ${
              activePath === item.href
                ? "bg-teal-700/60 text-white shadow-inner shadow-white/5"
                : "text-teal-50/65 hover:bg-white/8 hover:text-white"
            }`}
          >
            <span className="size-5 shrink-0 [&>svg]:size-5">{item.icon}</span>
            <span className="whitespace-nowrap">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto hidden px-6 pb-6 lg:block">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-semibold text-white">Portal Petugas</p>
          <p className="mt-1 text-[11px] leading-relaxed text-teal-100/55">
            Pengelolaan data keluarga pegawai secara terpadu.
          </p>
        </div>
      </div>
    </aside>
  );
}
