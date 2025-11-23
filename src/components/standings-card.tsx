import Image from "next/image";
import type { LeagueStanding } from "@/lib/types";

interface StandingsCardProps {
  title?: string;
  standings: LeagueStanding[];
  limit?: number;
}

export function StandingsCard({ title = "Premier League Tablosu", standings, limit = 6 }: StandingsCardProps) {
  const shortlist = standings.slice(0, limit);

  return (
    <section className="rounded-2xl border border-[#dadce0] bg-white p-4 card-shadow">
      <header className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-[#202124]">{title}</h3>
        <span className="text-xs text-[#5f6368]">O/G/B/M · Puan</span>
      </header>

      <div className="space-y-2">
        {shortlist.length === 0 && <p className="text-sm text-[#5f6368]">Tablo verisi henüz hazır değil.</p>}
        {shortlist.map((row) => (
          <article key={row.teamId} className="flex items-center gap-3 rounded-xl border border-transparent px-3 py-2 hover:border-[#e4e4e4]">
            <span className="w-6 text-sm font-semibold text-[#5f6368]">{row.rank}</span>
            <div className="flex items-center gap-2">
              <TeamLogo src={row.logo} alt={row.teamName} />
              <div>
                <p className="text-sm font-medium text-[#202124]">{row.teamName}</p>
                <p className="text-xs text-[#5f6368]">{row.form ?? "-"}</p>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-3 text-sm text-[#202124]">
              <span className="rounded-full bg-[#f1f3f4] px-2 py-0.5 text-xs text-[#5f6368]">
                {row.played} / {row.wins} / {row.draws} / {row.losses}
              </span>
              <span className="text-base font-semibold text-[#1a73e8]">{row.points}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function TeamLogo({ src, alt }: { src: string | null; alt: string }) {
  if (!src) {
    return (
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1f3f4] text-xs text-[#5f6368]">
        {alt.slice(0, 2)}
      </span>
    );
  }

  return (
    <div className="relative h-9 w-9 overflow-hidden rounded-full bg-[#f1f3f4]">
      <Image src={src} alt={alt} fill sizes="36px" className="object-contain" />
    </div>
  );
}
