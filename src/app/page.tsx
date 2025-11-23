import Image from "next/image";
import { MatchCard } from "@/components/match-card";
import { StandingsCard } from "@/components/standings-card";
import { MatchSearch } from "@/components/match-search";
import { LIVE_STATUS, loadDashboardData } from "@/lib/api-football";
import type { MatchSummary } from "@/lib/types";
import { describeStatus, formatKickoff, formatRelativeFromNow, formatTimestamp } from "@/lib/format";

export default async function Home() {
  const { todayFixtures, recentFixtures, standings, timezone, generatedAt } =
    await loadDashboardData();

  const liveMatches = todayFixtures.filter((match) => LIVE_STATUS.has(match.status.short));
  const upcomingMatches = todayFixtures.filter((match) => match.status.short === "NS");
  const finishedToday = todayFixtures.filter((match) => match.status.short === "FT");
  const latestResults = (finishedToday.length ? finishedToday : recentFixtures).slice(0, 4);
  const spotlight = liveMatches[0] ?? upcomingMatches[0] ?? latestResults[0];

  const chips = buildInfoChips({ liveMatches, upcomingMatches, todayFixtures, recentFixtures });

  return (
    <div className="min-h-screen bg-[#f8f9fa] px-4 py-8 text-[#202124] sm:px-6 lg:px-0">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <header className="flex flex-col gap-1 border-b border-[#e0e0e0] pb-4">
          <p className="text-xs text-[#5f6368]">Futbol · Developed By BilalTM</p>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h1 className="text-3xl font-semibold">Maç merkezi</h1>
            <span className="text-sm text-[#5f6368]">Güncellendi · {formatTimestamp(generatedAt, timezone)}</span>
          </div>
        </header>

        {spotlight && <SpotlightScoreboard match={spotlight} timezone={timezone} />}

        <InfoChips chips={chips} />

        <MatchSearch />

        <section className="grid gap-4 lg:grid-cols-3">
          <MatchListCard
            title="Canlı"
            subtitle="Şu anda oynananlar"
            matches={liveMatches}
            empty="Canlı karşılaşma yok"
          />
          <MatchListCard
            title="Program"
            subtitle="Bugün sıradaki maçlar"
            matches={upcomingMatches.slice(0, 6)}
            empty="Planlı maç yok"
          />
          <MatchListCard
            title="Sonuçlar"
            subtitle="En taze skorlar"
            matches={latestResults}
            empty="Henüz sonuç yok"
          />
        </section>

        <section className="grid gap-4 md:grid-cols-[1.4fr_0.6fr]">
          <div className="rounded-2xl border border-[#dadce0] bg-white p-4 card-shadow">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Öne çıkan sonuçlar</h2>
              <span className="text-xs text-[#5f6368]">{latestResults.length} maç</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {latestResults.map((match) => (
                <MatchCard key={match.id} match={match} variant="result" />
              ))}
              {latestResults.length === 0 && <p className="text-sm text-[#5f6368]">Sonuç bulunamadı.</p>}
            </div>
          </div>

          <StandingsCard standings={standings} />
        </section>
      </main>
    </div>
  );
}

type StatsProps = {
  liveMatches: MatchSummary[];
  upcomingMatches: MatchSummary[];
  todayFixtures: MatchSummary[];
  recentFixtures: MatchSummary[];
};

function buildInfoChips({ liveMatches, upcomingMatches, todayFixtures, recentFixtures }: StatsProps) {
  const totalGoals = todayFixtures.reduce((sum, match) => sum + (match.home.score ?? 0) + (match.away.score ?? 0), 0);
  const nextKickoff = upcomingMatches[0]?.kickoff;
  const recent = recentFixtures[0];

  return [
    {
      label: "Canlı maç",
      value: liveMatches.length,
      helper: liveMatches[0] ? `${liveMatches[0].home.name} - ${liveMatches[0].away.name}` : "Şu an yok",
    },
    {
      label: "Planlanan",
      value: upcomingMatches.length,
      helper: nextKickoff ? formatRelativeFromNow(nextKickoff) : "Tümü oynandı",
    },
    {
      label: "Bugünkü gol",
      value: totalGoals,
      helper: "Toplam gol",
    },
    {
      label: "Son final",
      value: recent ? `${recent.home.score ?? "-"}:${recent.away.score ?? "-"}` : "-",
      helper: recent ? `${recent.home.name} - ${recent.away.name}` : "Veri yok",
    },
  ];
}

function InfoChips({ chips }: { chips: Array<{ label: string; value: number | string; helper: string }> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {chips.map((chip) => (
        <article key={chip.label} className="rounded-2xl border border-[#dadce0] bg-white p-3 text-sm card-shadow">
          <p className="text-xs uppercase text-[#5f6368]">{chip.label}</p>
          <p className="text-3xl font-semibold text-[#202124]">{chip.value}</p>
          <p className="text-xs text-[#5f6368]">{chip.helper}</p>
        </article>
      ))}
    </div>
  );
}

function MatchListCard({ title, subtitle, matches, empty }: { title: string; subtitle: string; matches: MatchSummary[]; empty: string }) {
  return (
    <section className="rounded-2xl border border-[#dadce0] bg-white card-shadow">
      <header className="border-b border-[#e0e0e0] px-4 py-3">
        <p className="text-xs text-[#5f6368]">{subtitle}</p>
        <h3 className="text-lg font-semibold">{title}</h3>
      </header>
      <div>
        {matches.length === 0 && <p className="px-4 py-6 text-sm text-[#5f6368]">{empty}</p>}
        {matches.map((match) => {
          const homeScore = match.home.score ?? "–";
          const awayScore = match.away.score ?? "–";
          return (
            <article key={match.id} className="flex items-center justify-between gap-3 border-t border-[#eceff1] px-4 py-3 text-sm first:border-t-0">
              <div>
                <p className="font-medium text-[#202124]">{match.home.name}</p>
                <p className="text-[#5f6368]">{match.away.name}</p>
              </div>
              <div className="text-right text-xs text-[#5f6368]">
                <p className="text-sm font-semibold text-[#202124]">
                  {LIVE_STATUS.has(match.status.short)
                    ? `${homeScore} - ${awayScore}`
                    : match.status.short === "NS"
                      ? formatKickoff(match.kickoff, match.timezone)
                      : `${homeScore} - ${awayScore}`}
                </p>
                <p>{describeStatus(match)}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function SpotlightScoreboard({ match, timezone }: { match: MatchSummary; timezone: string }) {
  const homeScore = match.home.score ?? "–";
  const awayScore = match.away.score ?? "–";

  return (
    <section className="rounded-3xl border border-[#dadce0] bg-white p-6 card-shadow">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e0e0e0] pb-4 text-sm text-[#5f6368]">
        <div>
          <p className="uppercase tracking-wide text-xs text-[#5f6368]">{match.league.name}</p>
          {match.league.round && <p>{match.league.round}</p>}
        </div>
        <span>{formatKickoff(match.kickoff, timezone)}</span>
      </header>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <TeamPanel team={match.home} align="right" highlight={teamIsAhead(match, "home")} />
        <div className="text-center">
          <p className="text-sm text-[#5f6368]">{describeStatus(match)}</p>
          <p className="mt-2 text-5xl font-semibold text-[#202124]">
            {homeScore}
            <span className="mx-3 text-3xl text-[#5f6368]">-</span>
            {awayScore}
          </p>
        </div>
        <TeamPanel team={match.away} align="left" highlight={teamIsAhead(match, "away")} />
      </div>

      {match.venue && <p className="mt-4 text-xs text-[#5f6368]">Stad: {match.venue}</p>}
    </section>
  );
}

function TeamPanel({ team, align, highlight }: { team: MatchSummary["home"]; align: "left" | "right"; highlight: boolean }) {
  return (
    <div className={`flex items-center gap-3 ${align === "right" ? "justify-end text-right" : "text-left"}`}>
      {align === "left" && <TeamBadge logo={team.logo} name={team.name} />}
      <div>
        <p className={`text-lg font-medium ${highlight ? "text-[#1a73e8]" : "text-[#202124]"}`}>{team.name}</p>
        {team.winner === true && <span className="text-xs text-[#1a73e8]">Kazandı</span>}
      </div>
      {align === "right" && <TeamBadge logo={team.logo} name={team.name} />}
    </div>
  );
}

function TeamBadge({ logo, name }: { logo: string | null; name: string }) {
  if (!logo) {
    return (
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f1f3f4] text-sm text-[#5f6368]">
        {name.slice(0, 2)}
      </span>
    );
  }
  return (
    <div className="relative h-14 w-14 overflow-hidden rounded-full bg-[#f1f3f4]">
      <Image src={logo} alt={name} fill sizes="56px" className="object-contain" />
    </div>
  );
}

function teamIsAhead(match: MatchSummary, side: "home" | "away") {
  const team = side === "home" ? match.home : match.away;
  const opponent = side === "home" ? match.away : match.home;

  if (team.winner === true) return true;
  if (team.winner === false) return false;

  if (team.score === null || opponent.score === null) return false;
  if (team.score === opponent.score) return false;

  return team.score > opponent.score;
}
