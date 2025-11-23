export type MatchTeam = {
  id: number;
  name: string;
  logo: string | null;
  score: number | null;
  winner: boolean | null;
};

export type MatchSummary = {
  id: number;
  kickoff: string;
  timezone: string;
  venue: string | null;
  city?: string | null;
  referee?: string | null;
  league: {
    id: number;
    name: string;
    country: string | null;
    round: string | null;
    logo: string | null;
  };
  status: {
    short: string;
    long: string;
    elapsed: number | null;
  };
  home: MatchTeam;
  away: MatchTeam;
};

export type MatchEvent = {
  id: string;
  minute: number | null;
  extra: number | null;
  teamName: string;
  type: string;
  detail: string | null;
  player: string | null;
  assist: string | null;
  comments: string | null;
};

export type MatchStatistic = {
  label: string;
  home: number | string | null;
  away: number | string | null;
};

export type MatchDetail = MatchSummary & {
  events: MatchEvent[];
  stats: MatchStatistic[];
};

export type LeagueStanding = {
  rank: number;
  teamId: number;
  teamName: string;
  logo: string | null;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  goalsDiff: number;
  form: string | null;
};

export type DashboardData = {
  todayFixtures: MatchSummary[];
  recentFixtures: MatchSummary[];
  standings: LeagueStanding[];
  timezone: string;
  generatedAt: string;
};
