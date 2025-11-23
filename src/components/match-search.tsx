"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { MatchDetail, MatchSummary } from "@/lib/types";
import { describeStatus, formatKickoff } from "@/lib/format";
import { MatchDetailPanel } from "@/components/match-detail-panel";

const inputClass =
  "w-full rounded-full border border-[#dadce0] bg-white px-5 py-3 text-sm text-[#202124] shadow-sm focus:border-[#1a73e8] focus:outline-none";

export function MatchSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MatchSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<MatchSummary | null>(null);
  const [detail, setDetail] = useState<MatchDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const cache = useRef<Record<number, MatchDetail>>({});
  const searchTimer = useRef<NodeJS.Timeout | null>(null);
  const searchRequest = useRef(0);
  const detailRequest = useRef(0);

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setQuery(next);

    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }

    if (!next.trim()) {
      setResults([]);
      setSelectedMatch(null);
      setDetail(null);
      setError(null);
      setDetailError(null);
      setLoading(false);
      setDetailLoading(false);
    }

    searchTimer.current = setTimeout(() => runSearch(next.trim()), 350);
  };

  const runSearch = (term: string) => {
    const token = ++searchRequest.current;
    setLoading(true);
    setError(null);
    setDetailError(null);

    fetch(`/api/search?q=${encodeURIComponent(term)}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Arama isteği başarısız");
        }
        return res.json();
      })
      .then((json) => {
        if (token !== searchRequest.current) {
          return;
        }
        const matches: MatchSummary[] = json.matches ?? [];
        setResults(matches);

        if (!matches.length) {
          setSelectedMatch(null);
          setDetail(null);
          setDetailError(null);
          return;
        }

        const existing = selectedMatch && matches.find((match) => match.id === selectedMatch.id);
        if (existing) {
          setSelectedMatch(existing);
          return;
        }

        handleSelectMatch(matches[0]);
      })
      .catch(() => {
        if (token !== searchRequest.current) {
          return;
        }
        setError("Arama sırasında bir sorun oluştu");
      })
      .finally(() => {
        if (token !== searchRequest.current) {
          return;
        }
        setLoading(false);
      });
  };

  const handleSelectMatch = (match: MatchSummary) => {
    setSelectedMatch(match);
    setDetailError(null);

    const cached = cache.current[match.id];
    if (cached) {
      setDetail(cached);
      setDetailLoading(false);
      return;
    }

    setDetail(toDetailFromSummary(match));
    const token = ++detailRequest.current;
    setDetailLoading(true);

    fetch(`/api/match/${match.id}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Detay isteği başarısız");
        }
        return res.json();
      })
      .then((json) => {
        if (token !== detailRequest.current) {
          return;
        }
        cache.current[match.id] = json.match;
        setDetail(json.match);
      })
      .catch(() => {
        if (token !== detailRequest.current) {
          return;
        }
        setDetailError("Maç detayı alınamadı, yalnızca özet gösteriliyor.");
      })
      .finally(() => {
        if (token !== detailRequest.current) {
          return;
        }
        setDetailLoading(false);
      });
  };

  useEffect(() => {
    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
      }
    };
  }, []);

  return (
    <section className="rounded-3xl border border-[#dadce0] bg-white p-6 card-shadow">
      <header className="mb-4 flex flex-col gap-2">
        <p className="text-sm text-[#5f6368]">Developed by BilalTM</p>
        <h2 className="text-2xl font-semibold text-[#202124]">Maç ara ve detayına in</h2>
      </header>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <input
          className={inputClass}
          placeholder="Takım, lig veya maç arayın"
          value={query}
          onChange={handleInputChange}
        />
        <span className="text-xs text-[#5f6368] sm:w-56">
          {loading ? "Aranıyor…" : results.length ? `${results.length} maç bulundu` : "Sonuç yok"}
        </span>
      </div>

      {error && <p className="mb-4 text-sm text-[#d93025]">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-2xl border border-[#dadce0] bg-[#f8f9fa] p-4">
          {loading && <p className="text-sm text-[#5f6368]">Sonuçlar yükleniyor…</p>}
          {!loading && results.length === 0 && <p className="text-sm text-[#5f6368]">Sonuç bulunamadı.</p>}

          <div className="space-y-3">
            {results.map((match) => (
              <button
                key={match.id}
                type="button"
                className={`w-full rounded-2xl border px-4 py-3 text-left transition hover:border-[#c4c7c5] ${
                  selectedMatch?.id === match.id ? "border-[#1a73e8] bg-white" : "border-transparent bg-white/70"
                }`}
                onClick={() => handleSelectMatch(match)}
              >
                <p className="text-sm text-[#5f6368]">{match.league.name}</p>
                <p className="text-lg font-semibold text-[#202124]">
                  {match.home.name} vs {match.away.name}
                </p>
                <p className="text-xs text-[#5f6368]">
                  {formatKickoff(match.kickoff, match.timezone)} · {describeStatus(match)}
                </p>
              </button>
            ))}
          </div>
        </div>

        <MatchDetailPanel match={detail} loading={detailLoading} error={detailError} />
      </div>
    </section>
  );
}

function toDetailFromSummary(match: MatchSummary): MatchDetail {
  return {
    ...match,
    events: [],
    stats: [],
  };
}
