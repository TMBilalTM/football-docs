import type { MatchSummary } from "@/lib/api-football";
import { LIVE_STATUS } from "@/lib/api-football";

const LOCALE = "tr-TR";

export function formatKickoff(iso: string, timezone: string) {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  }).format(new Date(iso));
}

export function formatTimeForBadge(iso: string, timezone: string) {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  }).format(new Date(iso));
}

export function describeStatus(match: MatchSummary) {
  if (LIVE_STATUS.has(match.status.short)) {
    const minute = match.status.elapsed ? `${match.status.elapsed}'` : "Canlı";
    return `${minute} · ${match.status.long}`;
  }

  if (match.status.short === "NS") {
    return `Başlama ${formatTimeForBadge(match.kickoff, match.timezone)}`;
  }

  if (match.status.short === "FT") {
    return "Maç Sonu";
  }

  return match.status.long;
}

export function formatRelativeFromNow(targetIso: string, now = new Date()) {
  const diffMs = new Date(targetIso).getTime() - now.getTime();
  const diffMinutes = Math.round(diffMs / 60000);
  const absMinutes = Math.abs(diffMinutes);
  const fmt = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });

  if (absMinutes < 60) {
    return fmt.format(diffMinutes, "minute");
  }

  const diffHours = Math.round(diffMinutes / 60);
  const absHours = Math.abs(diffHours);
  if (absHours < 24) {
    return fmt.format(diffHours, "hour");
  }

  const diffDays = Math.round(diffHours / 24);
  return fmt.format(diffDays, "day");
}

export function formatTimestamp(iso: string, timezone: string) {
  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  }).format(new Date(iso));
}
