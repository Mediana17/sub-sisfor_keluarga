import { redirect } from "next/navigation";
import { LoginForm } from "@/components/features/login-form";
import { getServerSession } from "@/lib/auth-server";
import { isAllowedOfficerRole } from "@/lib/session";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getServerSession();
  if (session) {
    if (isAllowedOfficerRole(session.role)) {
      redirect("/");
    }
    redirect("/unauthorized");
  }

  const resolvedParams = await searchParams;
  const rawNext = resolvedParams.next ?? "/";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Sub-Sisfor Keluarga
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Masuk Petugas
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Gunakan kredensial internal akun{" "}
          <span className="font-semibold text-slate-800">Divisi Keluarga</span>{" "}
          untuk mengakses pengelolaan data keluarga pegawai.
        </p>

        <LoginForm nextPath={safeNext} />
      </div>
    </main>
  );
}
