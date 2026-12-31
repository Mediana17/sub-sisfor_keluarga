import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth-server";
import { isAllowedOfficerRole } from "@/lib/session";

export async function requireDashboardSession() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  if (!isAllowedOfficerRole(session.role)) {
    redirect("/unauthorized");
  }

  return session;
}
