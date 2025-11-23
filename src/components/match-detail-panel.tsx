import Image from "next/image";
import type { MatchDetail } from "@/lib/types";
import { describeStatus, formatKickoff } from "@/lib/format";

const badgeClass = "rounded-full border border-[#dadce0] px-3 py-1 text-xs uppercase tracking-wide text-[#5f6368]";

type Props = {
  match: MatchDetail | null;
  loading?: boolean;
  error?: string | null;
};

export function MatchDetailPanel({ match, loading, error }: Props) {
  if (!match) {
    return (
      <section className="rounded-2xl border border-dashed border-[#dadce0] bg-white/60 p-6 text-center card-shadow">
        <p className="text-sm text-[#5f6368]">Bir maç seçtiğinizde ayrıntıları burada göreceksiniz.</p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#dadce0] bg-white p-6 card-shadow">
      {(loading || error) && (
        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs">
          {loading && <span className="text-[#5f6368]">Canlı veriler yükleniyor…</span>}
          {error && <span className="text-[#d93025]">{error}</span>}
        </div>
      )}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e0e0e0] pb-4 text-xs text-[#5f6368]">
        <div>
          <p className="font-semibold text-[#202124]">{match.league.name}</p>
          {match.league.round && <p>{match.league.round}</p>}
        </div>
        <span className={badgeClass}>{describeStatus(match)}</span>
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <TeamColumn team={match.home} />
        <div className="text-center">
          <p className="text-5xl font-semibold text-[#202124]">
            {match.home.score ?? "–"}
            <span className="mx-4 text-3xl text-[#5f6368]">-</span>
            {match.away.score ?? "–"}
          </p>
          <p className="mt-2 text-sm text-[#5f6368]">{formatKickoff(match.kickoff, match.timezone)}</p>
        </div>
        <TeamColumn team={match.away} align="right" />
      </div>

      <dl className="mt-4 grid gap-2 text-xs text-[#5f6368] sm:grid-cols-3">
        {match.venue && (
          <div>
            <dt className="font-semibold text-[#202124]">Stad</dt>
            <dd>{match.venue}</dd>
          </div>
        )}
        {match.city && (
          <div>
            <dt className="font-semibold text-[#202124]">Şehir</dt>
            <dd>{match.city}</dd>
          </div>
        )}
        {match.referee && (
          <div>
            <dt className="font-semibold text-[#202124]">Hakem</dt>
            <dd>{match.referee}</dd>
          </div>
        )}
      </dl>

      {match.events.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-3 text-lg font-semibold">Maç akışı</h3>
          <div className="space-y-3">
            {match.events.map((event) => (
              <article key={event.id} className="flex items-start gap-3 text-sm">
                <span className="w-16 rounded-full bg-[#f1f3f4] px-3 py-1 text-center text-xs font-medium text-[#5f6368]">
                  {formatMinute(event.minute, event.extra)}
                </span>
                <div className="flex-1 border-b border-[#f1f3f4] pb-3">
                  <p className="font-medium text-[#202124]">
                    {event.type}
                    {event.detail ? ` · ${event.detail}` : ""}
                  </p>
                  <p className="text-[#5f6368]">
                    {event.teamName} · {event.player ?? "Bilinmiyor"}
                    {event.assist ? ` (Asist: ${event.assist})` : ""}
                  </p>
                  {event.comments && <p className="text-xs text-[#9aa0a6]">{event.comments}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {match.stats.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-3 text-lg font-semibold">İstatistikler</h3>
          <div className="divide-y divide-[#f1f3f4]">
            {match.stats.map((stat) => (
              <article key={stat.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2 text-sm">
                <span className="text-left font-semibold text-[#202124]">{formatStatValue(stat.home)}</span>
                <span className="text-center text-xs uppercase tracking-wide text-[#5f6368]">{stat.label}</span>
                <span className="text-right font-semibold text-[#202124]">{formatStatValue(stat.away)}</span>
              </article>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}

type TeamColumnProps = {
  team: MatchDetail["home"];
  align?: "left" | "right";
};

function TeamColumn({ team, align = "left" }: TeamColumnProps) {
  return (
    <div className={`flex items-center gap-3 ${align === "right" ? "justify-end text-right" : "text-left"}`}>
      {align === "left" && <TeamLogo logo={team.logo} name={team.name} />}
      <div>
        <p className="text-lg font-semibold text-[#202124]">{team.name}</p>
        {team.winner && <p className="text-xs text-[#1a73e8]">Kazandı</p>}
      </div>
      {align === "right" && <TeamLogo logo={team.logo} name={team.name} />}
    </div>
  );
}

type TeamLogoProps = {
  logo: string | null;
  name: string;
};

function TeamLogo({ logo, name }: TeamLogoProps) {
  if (!logo) {
    return (
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f3f4] text-sm text-[#5f6368]">
        {name.slice(0, 2)}
      </span>
    );
  }

  return (
    <div className="relative h-12 w-12 overflow-hidden rounded-full bg-[#f1f3f4]">
      <Image src={logo} alt={name} fill sizes="48px" className="object-contain" />
    </div>
  );
}

function formatMinute(minute: number | null, extra: number | null) {
  if (minute === null) {
    return "-";
  }
  return extra ? `${minute}+${extra}` : `${minute}'`;
}

function formatStatValue(value: number | string | null) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }
  return typeof value === "number" ? value.toString() : value;
}
