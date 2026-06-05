export default function ForgotPasswordPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-premium">
        <p className="text-2xl font-bold text-slate-950">Reset password</p>
        <p className="mt-2 text-sm text-slate-500">Password email delivery is a placeholder for the first local build.</p>
        <label className="mt-6 block">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input type="email" className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-gold" />
        </label>
        <button className="mt-4 w-full rounded-2xl bg-ink px-5 py-3 font-semibold text-white">Send reset link</button>
      </section>
    </main>
  );
}
