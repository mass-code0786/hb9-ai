export default function DemoCallPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <form action="/api/demo-call" method="post" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-premium">
        <p className="text-2xl font-bold text-slate-950">Try AI Demo Call</p>
        <p className="mt-2 text-sm text-slate-500">Enter a consented test number. The system uses mock or real providers based on your env.</p>
        <input name="name" required placeholder="Name" className="mt-5 w-full rounded-2xl border px-4 py-3 text-sm" />
        <input name="phone" required placeholder="Phone number" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
        <input name="businessType" required placeholder="Business type" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
        <label className="mt-4 flex items-start gap-2 text-sm text-slate-600">
          <input name="consentGiven" value="true" type="checkbox" required className="mt-1" />
          I consent to receive this AI demo call and a follow-up message.
        </label>
        <button className="mt-5 w-full rounded-2xl bg-ink px-5 py-3 font-semibold text-white">Run demo call</button>
      </form>
    </main>
  );
}
