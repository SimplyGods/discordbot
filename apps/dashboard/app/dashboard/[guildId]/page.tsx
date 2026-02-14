const sections = ["Overview", "Ticket Settings", "Staff Roles", "Logs", "Transcripts"];

async function fetchStatus() {
  const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";

  try {
    const res = await fetch(`${backendUrl}/api/health`, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function GuildDashboard({ params }: { params: { guildId: string } }) {
  const health = await fetchStatus();

  return (
    <main className="min-h-screen bg-[#1E1E1E] p-8 text-white">
      <h1 className="mb-2 text-3xl font-semibold">Guild: {params.guildId}</h1>
      <p className="mb-6 text-sm text-zinc-400">
        Backend status: {health ? "online" : "unreachable"}
      </p>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => (
          <section key={section} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h2 className="text-xl text-[#FF7A00]">{section}</h2>
            <p className="mt-3 text-sm text-zinc-300">Configurează {section.toLowerCase()} din dashboard-ul conectat la API.</p>
          </section>
        ))}
      </div>
    </main>
  );
}
