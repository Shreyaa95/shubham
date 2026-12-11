import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSessionFromServerCookies } from "@/lib/auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

async function AdminSessionGate() {
  const session = await getAdminSessionFromServerCookies();
  if (!session) {
    redirect("/admin/login");
  }

  return <AdminDashboard adminEmail={session.email} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#05060f] font-mono text-xs tracking-[0.2em] text-[#00f0ff] uppercase">
          LOADING COMMAND CENTER...
        </div>
      }
    >
      <AdminSessionGate />
    </Suspense>
  );
}
