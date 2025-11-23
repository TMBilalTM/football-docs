import { fetchWithCache } from "@/lib/cache";
import { fallbackDashboard } from "@/lib/mock-data";
import type {
  DashboardData,
  LeagueStanding,
  MatchDetail,
  MatchEvent,
  MatchStatistic,
  MatchSummary,
} from "@/lib/types";

const API_BASE = "https://v3.football.api-sports.io";
const DEFAULT_TIMEZONE = process.env.API_FOOTBALL_TIMEZONE ?? "Europe/Istanbul";

const FIFTEEN_MINUTES = 1000 * 60 * 15;
const THIRTY_MINUTES = FIFTEEN_MINUTES * 2;
const TWO_HOURS = 1000 * 60 * 60 * 2;
const FIVE_MINUTES = 1000 * 60 * 5;
const ONE_HOUR = 1000 * 60 * 60;

export const LIVE_STATUS = new Set([
  "LIVE",
  "1H",
  "2H",
  "HT",
  "ET",
  "BT",
  "P",
  "ST",
  "INT",
]);

type FixturesResponse = {
  response: ApiFixture[];
};

type StandingsResponse = {
  response: Array<{
    league: {
      standings: ApiStanding[][];
    };
  }>;
};

type ApiFixture = {
  fixture: {
    id: number;
    date: string;
    timezone: string;
    venue: { name: string | null; city: string | null } | null;
    referee: string | null;
    status: { short: string; long: string; elapsed: number | null };
  };
  league: {
    id: number;
    name: string;
    country: string | null;
    round: string | null;
    logo: string | null;
  };
  teams: {
    home: ApiTeam;
    away: ApiTeam;
  };
  goals: {
    home: number | null;
    away: number | null;
  };
  events?: ApiEvent[];
  statistics?: ApiStatisticsGroup[];
};

type ApiTeam = {
  id: number;
  name: string;
  logo: string | null;
  winner: boolean | null;
};

type ApiStanding = {
  rank: number;
  team: { id: number; name: string; logo: string | null };
  points: number;
  goalsDiff: number;
  form: string | null;
  all: { played: number; win: number; draw: number; lose: number };
};

type ApiEvent = {
  time: { elapsed: number | null; extra: number | null };
  team: { id: number; name: string };
  player: { id: number | null; name: string | null };
  assist: { id: number | null; name: string | null };
  type: string;
  detail: string | null;
  comments: string | null;
};

type ApiStatisticsGroup = {
  team: { id: number; name: string };
  statistics: Array<{ type: string; value: number | string | null }>;
};

type FixtureDetailResponse = {
  response: ApiFixture[];
};

type TeamsResponse = {
  response: Array<{
    team: { id: number; name: string; logo: string | null };
  }>;
};

function ensureApiKey() {
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) {
    throw new Error(
      "API_FOOTBALL_KEY is not configured. Add it to .env.local before requesting live data.",
    );
  }
  return key;
}

function buildUrl(endpoint: string, params: Record<string, string | number | undefined>) {
  const url = new URL(`${API_BASE}/${endpoint}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    url.searchParams.set(key, String(value));
  });

  return url.toString();
}

async function requestJson<T>(endpoint: string, params: Record<string, string | number | undefined>, ttlMs: number) {
  const url = buildUrl(endpoint, params);
  return fetchWithCache(url, async () => {
    const res = await fetch(url, {
      headers: {
        "x-apisports-key": ensureApiKey(),
      },
      next: { revalidate: Math.ceil(ttlMs / 1000) },
    });

    if (!res.ok) {
      throw new Error(`API-Football error ${res.status}: ${await res.text()}`);
    }

    return (await res.json()) as T;
  }, ttlMs);
}

function toMatchSummary(item: ApiFixture): MatchSummary {
  return {
    id: item.fixture.id,
    kickoff: item.fixture.date,
    timezone: item.fixture.timezone ?? DEFAULT_TIMEZONE,
    venue: item.fixture.venue?.name ?? null,
    city: item.fixture.venue?.city ?? null,
    referee: item.fixture.referee ?? null,
    league: {
      id: item.league.id,
      name: item.league.name,
      country: item.league.country ?? null,
      round: item.league.round ?? null,
      logo: item.league.logo ?? null,
    },
    status: {
      short: item.fixture.status.short,
      long: item.fixture.status.long,
      elapsed: item.fixture.status.elapsed,
    },
    home: {
      id: item.teams.home.id,
      name: item.teams.home.name,
      logo: item.teams.home.logo ?? null,
      score: item.goals.home,
      winner: item.teams.home.winner,
    },
    away: {
      id: item.teams.away.id,
      name: item.teams.away.name,
      logo: item.teams.away.logo ?? null,
      score: item.goals.away,
      winner: item.teams.away.winner,
    },
  };
}

function normalizeStandings(response: StandingsResponse): LeagueStanding[] {
  const ladder = response.response[0]?.league?.standings?.[0] ?? [];
  return ladder.map((row) => ({
    rank: row.rank,
    teamId: row.team.id,
    teamName: row.team.name,
    logo: row.team.logo ?? null,
    played: row.all.played,
    wins: row.all.win,
    draws: row.all.draw,
    losses: row.all.lose,
    points: row.points,
    goalsDiff: row.goalsDiff,
    form: row.form,
  }));
}

function formatDate(date: Date) {
  return date.toISOString().split("T")[0];
}

function currentSeason() {
  const today = new Date();
  const summerBreakMonth = 6; // July (0-indexed)
  return today.getMonth() >= summerBreakMonth ? today.getFullYear() : today.getFullYear() - 1;
}

export async function getTodayFixtures(timezone = DEFAULT_TIMEZONE) {
  const params = {
    date: formatDate(new Date()),
    timezone,
  };
  const json = await requestJson<FixturesResponse>("fixtures", params, FIFTEEN_MINUTES);
  return json.response.map(toMatchSummary).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
}

export async function getRecentFixtures(limit = 10, timezone = DEFAULT_TIMEZONE) {
  const params = {
    last: limit,
    timezone,
  };
  const json = await requestJson<FixturesResponse>("fixtures", params, THIRTY_MINUTES);
  return json.response.map(toMatchSummary);
}

export async function searchFixtures(query: string, limit = 6, timezone = DEFAULT_TIMEZONE) {
  const trimmed = query.trim();
  const normalizedLimit = Math.max(1, limit);

  if (!trimmed) {
    return fallbackMatchSuggestions(normalizedLimit, timezone);
  }

  const direct = await directFixtureSearch(trimmed, normalizedLimit, timezone);
  if (direct.length) {
    return direct.slice(0, normalizedLimit);
  }

  const viaTeams = await searchFixturesByTeams(trimmed, normalizedLimit, timezone);
  if (viaTeams.length) {
    return viaTeams.slice(0, normalizedLimit);
  }

  return fallbackMatchSuggestions(normalizedLimit, timezone);
}

export async function getStandings(leagueId = 39, season = currentSeason()) {
  const params = {
    league: leagueId,
    season,
  };
  const json = await requestJson<StandingsResponse>("standings", params, TWO_HOURS);
  return normalizeStandings(json);
}

export async function loadDashboardData(): Promise<DashboardData> {
  const timezone = DEFAULT_TIMEZONE;
  const generatedAt = new Date().toISOString();

  try {
    const [todayFixtures, recentFixtures, standings] = await Promise.all([
      getTodayFixtures(timezone),
      getRecentFixtures(12, timezone),
      getStandings(),
    ]);

    if (!todayFixtures.length && !recentFixtures.length && !standings.length) {
      return fallbackDashboard();
    }

    return { todayFixtures, recentFixtures, standings, timezone, generatedAt };
  } catch (error) {
    console.error("Falling back to mock dashboard", error);
    return fallbackDashboard();
  }
}

export async function getFixtureDetail(fixtureId: number): Promise<MatchDetail> {
  const json = await requestJson<FixtureDetailResponse>("fixtures", { id: fixtureId }, FIVE_MINUTES);
  const fixture = json.response[0];
  if (!fixture) {
    throw new Error(`Fixture ${fixtureId} not found`);
  }

  const summary = toMatchSummary(fixture);
  return {
    ...summary,
    referee: fixture.fixture.referee ?? summary.referee ?? null,
    city: fixture.fixture.venue?.city ?? summary.city ?? null,
    events: normalizeEvents(fixture.events ?? []),
    stats: normalizeStats(fixture.statistics ?? []),
  };
}

async function directFixtureSearch(query: string, limit: number, timezone: string) {
  try {
    const params = {
      search: query,
      last: limit,
      timezone,
    };

    const json = await requestJson<FixturesResponse>("fixtures", params, FIVE_MINUTES);
    return json.response.map(toMatchSummary);
  } catch (error) {
    console.warn("Fixture search fallback engaged", error);
    return [];
  }
}

async function searchFixturesByTeams(query: string, limit: number, timezone: string) {
  const tokens = deriveTeamTokens(query).slice(0, 3);
  if (!tokens.length) {
    return [];
  }

  const teamResponses = await Promise.all(
    tokens.map((token) => requestJson<TeamsResponse>("teams", { search: token }, ONE_HOUR).catch(() => null)),
  );

  const teams = new Map<number, { id: number; name: string; logo: string | null }>();
  teamResponses.forEach((response) => {
    response?.response.forEach((entry) => {
      teams.set(entry.team.id, {
        id: entry.team.id,
        name: entry.team.name,
        logo: entry.team.logo ?? null,
      });
    });
  });

  if (!teams.size) {
    return [];
  }

  const fixturesPerTeam = Math.max(2, Math.ceil(limit / teams.size));
  const requests = Array.from(teams.keys()).slice(0, 4).map((teamId) =>
    requestJson<FixturesResponse>(
      "fixtures",
      {
        team: teamId,
        season: currentSeason(),
        last: fixturesPerTeam,
        next: fixturesPerTeam,
        timezone,
      },
      FIVE_MINUTES,
    ).catch(() => null),
  );

  const fixtureBuckets = await Promise.all(requests);
  const merged = new Map<number, MatchSummary>();

  fixtureBuckets.forEach((bucket) => {
    bucket?.response.forEach((fixture) => {
      merged.set(fixture.fixture.id, toMatchSummary(fixture));
    });
  });

  return Array.from(merged.values())
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff))
    .slice(0, limit);
}

function deriveTeamTokens(input: string) {
  const cleaned = input.replace(/vs?\.?/gi, "|");
  const tokens = cleaned
    .split(/[|,&/@-]/)
    .map((part) => part.trim())
    .filter(Boolean);
  return tokens.length ? Array.from(new Set(tokens)) : [input.trim()];
}

async function fallbackMatchSuggestions(limit: number, timezone: string) {
  const [todayFixtures, recentFixtures] = await Promise.all([
    getTodayFixtures(timezone).catch(() => []),
    getRecentFixtures(limit * 2, timezone).catch(() => []),
  ]);

  const map = new Map<number, MatchSummary>();
  [...todayFixtures, ...recentFixtures].forEach((match) => {
    map.set(match.id, match);
  });

  if (!map.size) {
    return fallbackDashboard().todayFixtures.slice(0, limit);
  }

  return Array.from(map.values())
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff))
    .slice(0, limit);
}

function normalizeEvents(events: ApiEvent[]): MatchEvent[] {
  return events.map((event, index) => ({
    id: `${event.team.id}-${event.time.elapsed ?? 0}-${index}`,
    minute: event.time.elapsed,
    extra: event.time.extra,
    teamName: event.team.name,
    type: event.type,
    detail: event.detail,
    player: event.player?.name ?? null,
    assist: event.assist?.name ?? null,
    comments: event.comments ?? null,
  }));
}

function normalizeStats(groups: ApiStatisticsGroup[]): MatchStatistic[] {
  const homeStats = groups[0]?.statistics ?? [];
  const awayStats = groups[1]?.statistics ?? [];
  const map = new Map<string, { home: number | string | null; away: number | string | null }>();

  homeStats.forEach((stat) => {
    map.set(stat.type, { home: stat.value, away: null });
  });

  awayStats.forEach((stat) => {
    const existing = map.get(stat.type);
    if (existing) {
      existing.away = stat.value;
    } else {
      map.set(stat.type, { home: null, away: stat.value });
    }
  });

  return Array.from(map.entries()).map(([label, values]) => ({
    label,
    home: values.home,
    away: values.away,
  }));
}

export type { MatchSummary, LeagueStanding, DashboardData, MatchDetail, MatchEvent, MatchStatistic } from "@/lib/types";
