export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-6xl animate-pulse space-y-4">
        <div className="h-10 w-64 rounded-2xl bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <div key={item} className="h-32 rounded-2xl bg-slate-200" />)}
        </div>
        <div className="h-80 rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}
