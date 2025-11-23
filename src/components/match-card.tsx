import Image from "next/image";
import type { MatchSummary } from "@/lib/types";
import { describeStatus, formatKickoff } from "@/lib/format";
import { LIVE_STATUS } from "@/lib/api-football";

const baseClass = "rounded-2xl border border-[#dadce0] bg-white p-4 card-shadow";

const statusBadge: Record<string, string> = {
  live: "bg-[#e8f0fe] text-[#174ea6]",
  upcoming: "bg-[#e6f4ea] text-[#137333]",
  result: "bg-[#f1f3f4] text-[#5f6368]",
  default: "bg-[#f1f3f4] text-[#5f6368]",
};

type Props = {
  match: MatchSummary;
  variant?: "live" | "upcoming" | "result";
  showVenue?: boolean;
};

export function MatchCard({ match, variant, showVenue = false }: Props) {
  const derivedVariant = variant ??
    (LIVE_STATUS.has(match.status.short)
      ? "live"
      : match.status.short === "NS"
        ? "upcoming"
        : "result");

  return (
    <article className={`${baseClass} transition duration-200 hover:border-[#c4c7c5]`}>
      <header className="mb-3 flex items-center justify-between text-xs text-[#5f6368]">
        <div className="flex flex-wrap items-center gap-1">
          <span className="font-medium text-[#202124]">{match.league.name}</span>
          {match.league.round && <span className="text-[#5f6368]">· {match.league.round}</span>}
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusBadge[derivedVariant]}`}>
          {describeStatus(match)}
        </span>
      </header>

      <div className="flex flex-col gap-4">
        <TeamRow team={match.home} score={match.home.score} highlight={teamIsAhead(match, "home")} />
        <TeamRow team={match.away} score={match.away.score} highlight={teamIsAhead(match, "away")} />
      </div>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5f6368]">
        <span>{match.status.short === "NS" ? "Başlangıç" : "Saat"}</span>
        <span className="font-medium text-[#202124]">{formatKickoff(match.kickoff, match.timezone)}</span>
      </footer>

      {showVenue && match.venue && (
        <p className="mt-2 text-xs text-[#5f6368]">{match.venue}</p>
      )}
    </article>
  );
}

type TeamRowProps = {
  team: MatchSummary["home"];
  score: number | null;
  highlight?: boolean;
};

function TeamRow({ team, score, highlight }: TeamRowProps) {
  const displayScore = score ?? "–";
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 text-lg font-medium text-[#202124]">
        <TeamLogo src={team.logo} alt={team.name} />
        <span className={highlight ? "font-semibold" : undefined}>{team.name}</span>
      </div>
      <span className={`text-3xl font-semibold ${highlight ? "text-[#1a73e8]" : "text-[#202124]"}`}>
        {displayScore}
      </span>
    </div>
  );
}

type LogoProps = {
  src: string | null;
  alt: string;
};

function TeamLogo({ src, alt }: LogoProps) {
  if (!src) {
    return (
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1f3f4] text-sm uppercase text-[#5f6368]">
        {alt.slice(0, 2)}
      </span>
    );
  }

  return (
    <div className="relative h-10 w-10 overflow-hidden rounded-full bg-[#f1f3f4]">
      <Image src={src} alt={alt} fill sizes="40px" className="object-contain" />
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
