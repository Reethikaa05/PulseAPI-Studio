import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-pm-bg flex flex-col">
      {/* Background video hero */}
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-cover opacity-30"
          poster="/flower-arc.jpg"
        >
          <source src="/flower-arc.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-pm-bg/70 via-pm-bg/85 to-pm-bg" />
      </div>

      {/* Top nav */}
      <header className="relative z-10 flex items-center justify-between px-8 py-5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-pm-orange flex items-center justify-center font-bold text-sm">
            A
          </div>
          <span className="font-semibold text-lg">APIClient</span>
        </div>
        <nav className="flex items-center gap-6 text-sm text-pm-textDim">
          <a href="#features" className="hover:text-pm-text">Features</a>
          <a href="#stack" className="hover:text-pm-text">Tech Stack</a>
          <Link
            href="/workspace"
            className="bg-pm-orange hover:bg-pm-orangeDark text-white px-4 py-2 rounded font-medium"
          >
            Launch App
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-24">
        <span className="text-xs uppercase tracking-widest text-pm-orange font-semibold mb-4">
          Build · Send · Inspect
        </span>
        <h1 className="text-5xl md:text-6xl font-bold max-w-3xl leading-tight">
          The API client that feels like <span className="text-pm-orange">home</span>
        </h1>
        <p className="text-pm-textDim text-lg max-w-xl mt-6">
          Build real HTTP requests, organize them into collections, manage environments,
          and inspect live responses — all in a fast, developer-focused workspace.
        </p>
        <div className="flex gap-4 mt-10">
          <Link
            href="/workspace"
            className="bg-pm-orange hover:bg-pm-orangeDark text-white px-6 py-3 rounded-lg font-semibold"
          >
            Open Workspace →
          </Link>
          <a
            href="#features"
            className="border border-pm-border text-pm-text px-6 py-3 rounded-lg font-semibold hover:bg-pm-panel"
          >
            See Features
          </a>
        </div>
      </section>

      {/* Feature cards */}
      <section id="features" className="relative z-10 px-8 pb-24 max-w-5xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { title: "Request Builder", desc: "Full method, params, headers, body, and auth editing." },
            { title: "Collections", desc: "Organize and persist requests with full CRUD." },
            { title: "Environments", desc: "Switch variables across dev, staging, and prod." },
            { title: "Live Responses", desc: "Real proxied requests with pretty JSON, raw, and headers views." },
            { title: "History", desc: "Every sent request is logged and replayable." },
            { title: "Built for Speed", desc: "FastAPI backend, Next.js frontend, SQLite storage." },
          ].map((f) => (
            <div key={f.title} className="bg-pm-panel/80 border border-pm-border rounded-lg p-5 backdrop-blur-sm">
              <h3 className="font-semibold mb-1.5">{f.title}</h3>
              <p className="text-sm text-pm-textDim">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer id="stack" className="relative z-10 text-center text-xs text-pm-textDim pb-8">
        Built with Next.js, FastAPI, SQLite &amp; Tailwind.
      </footer>
    </main>
  );
}
