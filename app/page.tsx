"use client";

import { useState, useEffect, useCallback } from "react";
import Chart from "./components/Chart";
import StatCard from "./components/StatCard";
import type { Record } from "./api/dades/route";

type QuickRange = "3" | "7" | "14" | "all";

function avg(arr: (number | null)[]): string {
  const v = arr.filter((x): x is number => x !== null);
  return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : "-";
}
function minV(arr: (number | null)[]): string {
  const v = arr.filter((x): x is number => x !== null);
  return v.length ? Math.min(...v).toFixed(2) : "-";
}
function maxV(arr: (number | null)[]): string {
  const v = arr.filter((x): x is number => x !== null);
  return v.length ? Math.max(...v).toFixed(2) : "-";
}

export default function Home() {
  const [allData, setAllData] = useState<Record[]>([]);
  const [filtered, setFiltered] = useState<Record[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const applyFilter = useCallback((data: Record[], from: string, to: string) => {
    setFiltered(data.filter((r) => {
      const d = r.dt.slice(0, 10);
      return (!from || d >= from) && (!to || d <= to);
    }));
  }, []);

  const loadData = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dades");
      if (!res.ok) throw new Error("Error " + res.status);
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      const records: Record[] = json.records;
      setAllData(records);
      setUpdated(json.updated);
      if (records.length) {
        const from = records[0].dt.slice(0, 10);
        const to = records[records.length - 1].dt.slice(0, 10);
        setDateFrom(from);
        setDateTo(to);
        applyFilter(records, from, to);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [applyFilter]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { applyFilter(allData, dateFrom, dateTo); }, [allData, dateFrom, dateTo, applyFilter]);

  function setQuickRange(v: QuickRange) {
    if (!allData.length) return;
    if (v === "all") {
      setDateFrom(allData[0].dt.slice(0, 10));
      setDateTo(allData[allData.length - 1].dt.slice(0, 10));
    } else {
      const last = new Date(allData[allData.length - 1].dt);
      const from = new Date(last);
      from.setDate(last.getDate() - parseInt(v));
      setDateFrom(from.toISOString().slice(0, 10));
      setDateTo(last.toISOString().slice(0, 10));
    }
  }

  const sm1s = filtered.map((r) => r.sm1);
  const sm2s = filtered.map((r) => r.sm2);

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-gradient-to-r from-green-800 to-green-500 text-white px-4 py-4 shadow-md">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <span className="text-3xl">🌱</span>
          <div>
            <h1 className="text-lg font-bold leading-tight">Sondes Humitat del Sol</h1>
            <p className="text-green-100 text-xs">OLOMI FRUITS · NBIoT 22120029</p>
          </div>
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="ml-auto bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50"
          >
            {refreshing ? "..." : "Actualitzar"}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-3 py-4 space-y-4">
        {updated && (
          <p className="text-xs text-slate-400 text-center">
            Actualitzat: {new Date(updated).toLocaleString("ca-ES")}
          </p>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
            Error: {error}
          </div>
        )}

        {loading && (
          <div className="text-center py-16 text-slate-400">
            <div className="text-4xl mb-3">🌿</div>
            Carregant dades...
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Data inici
                  </label>
                  <input
                    type="date" value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Data fi
                  </label>
                  <input
                    type="date" value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                {(["3", "7", "14", "all"] as QuickRange[]).map((v) => (
                  <button key={v} onClick={() => setQuickRange(v)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-green-100 hover:text-green-800 text-slate-600 transition">
                    {v === "all" ? "Tot" : v + " dies"}
                  </button>
                ))}
              </div>
            </div>

            {filtered.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <StatCard label="SM1 avg" value={avg(sm1s) + " %"} color="blue" />
                <StatCard label="SM1 min/max" value={minV(sm1s) + "/" + maxV(sm1s) + "%"} color="blue" />
                <StatCard label="SM2 avg" value={avg(sm2s) + " %"} color="red" />
                <StatCard label="SM2 min/max" value={minV(sm2s) + "/" + maxV(sm2s) + "%"} color="red" />
                <StatCard label="Registres" value={filtered.length.toString()} />
              </div>
            )}

            <Chart
              data={filtered} title="Humitat del Sol (%)"
              traces={[
                { key: "sm1", name: "Sonda 1 (SM1)", color: "#3182ce" },
                { key: "sm2", name: "Sonda 2 (SM2)", color: "#e53e3e" },
              ]}
              yLabel="Humitat (%)" fill
            />
            <Chart
              data={filtered} title="Temperatura (C)"
              traces={[
                { key: "t1", name: "Sonda 1 (T1)", color: "#3182ce" },
                { key: "t2", name: "Sonda 2 (T2)", color: "#e53e3e" },
              ]}
              yLabel="Temperatura (C)"
            />
            <Chart
              data={filtered} title="Permitivitat"
              traces={[
                { key: "perm1", name: "Sonda 1", color: "#3182ce" },
                { key: "perm2", name: "Sonda 2", color: "#e53e3e" },
              ]}
              yLabel="Permitivitat"
            />
            <Chart
              data={filtered} title="Bateria i Senyal"
              traces={[
                { key: "batt", name: "Bateria (V)", color: "#38a169" },
                { key: "signal", name: "Senyal (dB)", color: "#d69e2e", yaxis: "y2", dash: "dot" },
              ]}
              yLabel="Bateria (V)" y2Label="Senyal (dB)"
            />

            {filtered.length === 0 && (
              <p className="text-center text-slate-400 py-8">Sense dades per al rang seleccionat.</p>
            )}

            <footer className="text-center text-xs text-slate-300 pb-4">
              iot.solidustech.cz/NBIoT/22120029/
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
