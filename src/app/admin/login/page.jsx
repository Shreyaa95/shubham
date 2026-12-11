import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSessionFromServerCookies } from "@/lib/auth";
import { getMissingEnvKeys, isAuthConfigured } from "@/lib/env";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

async function AdminLoginGate() {
  const session = await getAdminSessionFromServerCookies();
  if (session) {
    redirect("/admin");
  }

  return (
    <AdminLoginForm
      authConfigured={isAuthConfigured()}
      missingKeys={getMissingEnvKeys()}
    />
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#05060f] font-mono text-xs tracking-[0.2em] text-[#00f0ff] uppercase">
          INITIALIZING AUTH TERMINAL...
        </main>
      }
    >
      <AdminLoginGate />
    </Suspense>
  );
}
