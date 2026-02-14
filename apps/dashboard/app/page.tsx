import Link from "next/link";
import { Button } from "../components/ui/button";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#1E1E1E] text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-8 py-20">
        <div className="h-16 w-56 rounded-md border border-dashed border-[#FF7A00] grid place-content-center">LOGO PLACEHOLDER</div>
        <h1 className="text-5xl font-bold">Discord Ticket Suite</h1>
        <p className="max-w-3xl text-lg text-zinc-300">Sistem complet de ticketing profesional cu dashboard modern, monitorizare si configurare avansata.</p>
        <div className="flex gap-4">
          <Link href="/dashboard/demo"><Button>Open Dashboard</Button></Link>
          <a href="/api/auth/signin/discord" className="rounded-lg border border-[#FF7A00] px-4 py-2">Login with Discord</a>
        </div>
      </div>
    </main>
  );
}
