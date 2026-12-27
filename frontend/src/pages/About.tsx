export default function About() {
  return (
    <div className="max-w-3xl space-y-6">
      <section>
        <p className="text-xs font-semibold tracking-[0.2em] text-blue-600">
          ABOUT
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          inCodeMap
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          A code intelligence workspace that connects to your GitHub App
          installations, synchronizes repositories, and indexes source files
          for local analysis.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">
            GitHub Integration
          </h3>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Securely links your GitHub installations using OAuth and signed
            state cookies, scoping every repository and import to your account.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">
            Repository Analysis
          </h3>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Tracks import jobs, extracted file counts, sizes, and retention
            policies so you can manage your local analysis workspace cleanly.
          </p>
        </div>
      </section>
    </div>
  );
}