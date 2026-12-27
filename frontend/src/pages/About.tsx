export default function About() {
  return (
    <div className="max-w-3xl space-y-6">
      <section>
        <p className="text-xs font-semibold tracking-[0.2em] text-blue-400">
          ABOUT
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white">
          inCodeMap
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          A code intelligence workspace that connects to your GitHub App
          installations, synchronizes repositories, and indexes source files
          for local analysis.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5">
          <h3 className="text-sm font-semibold text-white">
            GitHub Integration
          </h3>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            Securely links your GitHub installations using OAuth and signed
            state cookies, scoping every repository and import to your account.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5">
          <h3 className="text-sm font-semibold text-white">
            Repository Analysis
          </h3>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            Tracks import jobs, extracted file counts, sizes, and retention
            policies so you can manage your local analysis workspace cleanly.
          </p>
        </div>
      </section>
    </div>
  );
}