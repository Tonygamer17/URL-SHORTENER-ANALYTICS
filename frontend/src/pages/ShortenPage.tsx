import { FormEvent, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Toast from "../components/Toast";
import type { ShortenResponse } from "../types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

function formatExpiration(dateValue: string | null): string {
  if (!dateValue) return "Nunca expira";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Data invalida";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ShortenPage() {
  const navigate = useNavigate();
  const [originalUrl, setOriginalUrl] = useState("");
  const [slug, setSlug] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [result, setResult] = useState<ShortenResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const qrUrl = useMemo(() => {
    if (!result) return "";
    return `${API_URL}/api/${result.slug}/qrcode`;
  }, [result]);

  function sanitizeSlug(value: string): string {
    return value.replace(/\s+/g, "").replace(/[^a-zA-Z0-9_-]/g, "");
  }

  function validateForm(): boolean {
    if (!originalUrl.trim()) {
      setError("Informe uma URL para encurtar.");
      return false;
    }

    if (!/^https?:\/\//i.test(originalUrl.trim())) {
      setError("A URL deve comecar com http:// ou https://");
      return false;
    }

    return true;
  }

  async function copyShortLink(): Promise<void> {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result.short_url);
      setToastMessage("Copiado!");
    } catch {
      setError("Nao foi possivel copiar o link automaticamente.");
    }
  }

  function openShortLink(): void {
    if (!result) return;
    window.open(result.short_url, "_blank", "noopener,noreferrer");
  }

  async function downloadQRCode(): Promise<void> {
    if (!result) return;

    try {
      const response = await fetch(qrUrl);
      if (!response.ok) {
        setError("Nao foi possivel baixar o QR Code no momento.");
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${result.slug}-qrcode.png`;
      anchor.click();
      URL.revokeObjectURL(url);
      setToastMessage("QR Code baixado");
    } catch {
      setError("Erro ao baixar o QR Code.");
    }
  }

  function goToDashboard(): void {
    if (!result) return;
    navigate(`/dashboard?slug=${encodeURIComponent(result.slug)}`);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      const payload: Record<string, string> = {
        original_url: originalUrl.trim(),
      };

      if (slug.trim()) payload.slug = sanitizeSlug(slug.trim());
      if (expiresAt) payload.expires_at = new Date(expiresAt).toISOString();

      const response = await fetch(`${API_URL}/api/shorten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as ShortenResponse | { detail?: string };

      if (!response.ok) {
        setError((data as { detail?: string }).detail || "Nao foi possivel encurtar essa URL.");
        return;
      }

      setResult(data as ShortenResponse);
      setToastMessage("Link criado com sucesso");
    } catch {
      setError("Falha de conexao com a API. Verifique se o backend esta rodando.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-grid">
      <article className="card card-elevated">
        <div className="section-head">
          <h2>Encurtar URL</h2>
          <p>Cole um link longo e gere uma URL curta em segundos.</p>
        </div>

        {error && (
          <div className="alert-box" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <label className="field">
            <span>URL original</span>
            <input
              type="url"
              required
              placeholder="https://example.com/some/long/path"
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
            />
          </label>

          <div className="form-row">
            <label className="field">
              <span>Slug customizado (opcional)</span>
              <input
                type="text"
                placeholder="meu-link"
                value={slug}
                onChange={(e) => setSlug(sanitizeSlug(e.target.value))}
              />
              <small>Somente letras, numeros, _ e -</small>
            </label>

            <label className="field">
              <span>Expiracao (opcional)</span>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </label>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-block">
            {loading ? "Encurtando..." : "Shorten"}
          </button>
        </form>
      </article>

      {result && (
        <article className="card result-card">
          <div className="section-head">
            <h3>Resultado</h3>
            <span className="status-chip">Pronto</span>
          </div>

          <div className="result-layout">
            <div className="result-main">
              <p className="meta-label">Short URL</p>
              <a className="short-link" href={result.short_url} target="_blank" rel="noreferrer">
                {result.short_url}
              </a>

              <p className="meta-label">URL original</p>
              <p className="original-url" title={result.original_url}>
                {result.original_url}
              </p>

              <p className="expires-text">Expira em: {formatExpiration(result.expires_at)}</p>

              <div className="action-row">
                <button type="button" className="btn btn-secondary" onClick={copyShortLink}>
                  Copiar link
                </button>
                <button type="button" className="btn btn-secondary" onClick={openShortLink}>
                  Abrir link
                </button>
                <button type="button" className="btn btn-secondary" onClick={downloadQRCode}>
                  Baixar QR Code
                </button>
                <button type="button" className="btn btn-primary" onClick={goToDashboard}>
                  Ver Dashboard
                </button>
              </div>
            </div>

            <div className="qr-box">
              <img src={qrUrl} alt="QR Code" width={140} height={140} />
              <span>Escaneie para abrir</span>
            </div>
          </div>
        </article>
      )}

      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
    </section>
  );
}
