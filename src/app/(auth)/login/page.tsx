import { AuthForm } from "@/components/auth-form";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect(session.role === "super_admin" && !session.organizationId ? "/admin" : "/dashboard");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,rgba(21,101,255,0.14),transparent_32rem),linear-gradient(135deg,#ffffff,#f8fafc_48%,#e5e7eb)] px-4 py-10">
      <section className="w-full max-w-md rounded-[2rem] border border-silver/50 bg-white/86 p-8 shadow-premium backdrop-blur-xl">
        <div className="mb-6 inline-flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-royal to-ink text-sm font-black text-white shadow-blue">HB9</span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-royal">HB9 AI</p>
            <p className="text-xs text-slate-500">Enterprise SaaS access</p>
          </div>
        </div>
        <p className="text-3xl font-bold text-ink">Login</p>
        <p className="mt-2 text-sm text-slate-500">Access your silver-blue sales command workspace.</p>
        <div className="mt-6">
          <AuthForm mode="login" />
        </div>
      </section>
    </main>
  );
}
