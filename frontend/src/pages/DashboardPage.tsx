import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import StatsChart from "../components/StatsChart";
import type { StatsResponse } from "../types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function DashboardPage() {
  const [searchParams] = useSearchParams();
  const [slug, setSlug] = useState("");
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const topSources = useMemo(() => {
    if (!stats) return [];

    return [
      { label: "Dispositivos", count: Object.keys(stats.by_device).length },
      { label: "Sistemas", count: Object.keys(stats.by_os).length },
      { label: "Navegadores", count: Object.keys(stats.by_browser).length },
    ];
  }, [stats]);

  function sanitizeSlug(value: string): string {
    return value.replace(/\s+/g, "").replace(/[^a-zA-Z0-9_-]/g, "");
  }

  async function fetchStats(targetSlug: string): Promise<void> {
    if (!targetSlug.trim()) {
      setError("Informe um slug para carregar o dashboard.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/${targetSlug.trim()}/stats`);
      const data = (await response.json()) as StatsResponse | { detail?: string };

      if (!response.ok) {
        setStats(null);
        setError((data as { detail?: string }).detail || "Nao foi possivel carregar os dados.");
        return;
      }

      setStats(data as StatsResponse);
    } catch {
      setStats(null);
      setError("Falha de conexao com a API. Verifique se o backend esta rodando.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLoad(event: FormEvent) {
    event.preventDefault();
    await fetchStats(slug);
  }

  useEffect(() => {
    const querySlug = searchParams.get("slug");
    if (!querySlug) return;

    const sanitized = sanitizeSlug(querySlug);
    setSlug(sanitized);
    fetchStats(sanitized);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <section className="page-grid">
      <article className="card card-elevated">
        <div className="section-head">
          <h2>Analytics Dashboard</h2>
          <p>Busque um slug e veja os principais dados de clique.</p>
        </div>

        {error && (
          <div className="alert-box" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleLoad} className="form-inline">
          <input
            type="text"
            required
            placeholder="Digite o slug"
            value={slug}
            onChange={(e) => setSlug(sanitizeSlug(e.target.value))}
          />
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? "Carregando..." : "Carregar stats"}
          </button>
        </form>
      </article>

      {stats && (
        <article className="card">
          <div className="stats-header-row">
            <div>
              <p className="meta-label">Slug analisado</p>
              <h3 className="slug-title">/{stats.slug}</h3>
            </div>
            <div className="total-pill">Total de cliques: {stats.total_clicks}</div>
          </div>

          <div className="summary-grid">
            {topSources.map((item) => (
              <div className="summary-box" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>

          <div className="charts-grid">
            <StatsChart title="Por dispositivo" dataMap={stats.by_device} />
            <StatsChart title="Por sistema" dataMap={stats.by_os} />
            <StatsChart title="Por navegador" dataMap={stats.by_browser} type="bar" />
          </div>
        </article>
      )}
    </section>
  );
}
