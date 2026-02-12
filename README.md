# URL Shortener + Analytics (MVP)

Projeto full stack com **React + TypeScript (Vite)** no frontend e **FastAPI + SQLAlchemy 2.0 + PostgreSQL** no backend.

## Stack

- Frontend: React 18, TypeScript, Vite, Chart.js (`react-chartjs-2`)
- Backend: FastAPI, SQLAlchemy 2.0 (sync), psycopg 3
- Banco: PostgreSQL via Docker Compose

## Funcionalidades MVP

1. Encurtar URL (`POST /api/shorten`)
2. Redirecionar URL curta (`GET /{slug}` com 307)
3. QR Code por slug (`GET /api/{slug}/qrcode`)
4. Analytics por slug (`GET /api/{slug}/stats`)

## Estrutura

```txt
url-shortener-analytics/
├─ docker-compose.yml
├─ .env.example
├─ README.md
├─ backend/
│  ├─ requirements.txt
│  ├─ .env.example
│  └─ app/
│     ├─ __init__.py
│     ├─ config.py
│     ├─ database.py
│     ├─ models.py
│     ├─ schemas.py
│     ├─ ua_parser.py
│     └─ main.py
└─ frontend/
   ├─ package.json
   ├─ .env.example
   ├─ index.html
   ├─ tsconfig.json
   ├─ tsconfig.node.json
   ├─ vite.config.ts
   └─ src/
      ├─ env.d.ts
      ├─ main.tsx
      ├─ App.tsx
      ├─ styles.css
      ├─ types.ts
      ├─ components/
      │  └─ StatsChart.tsx
      └─ pages/
         ├─ ShortenPage.tsx
         └─ DashboardPage.tsx
```

## Pré-requisitos (Windows)

- Docker Desktop
- Python 3.11+ (com `pip`)
- Node.js 18+

## 1) Subir PostgreSQL com Docker Compose

No diretório raiz do projeto:

```bash
docker compose up -d
```

Banco sobe em `localhost:5433` com:

- DB: `url_shortener`
- User: `postgres`
- Password: `postgres`

## 2) Rodar backend (FastAPI)

Abra um terminal em `backend`:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API disponível em `http://localhost:8000`.

## 3) Rodar frontend (React)

Abra outro terminal em `frontend`:

```bash
copy .env.example .env
npm install
npm run dev
```

Frontend disponível em `http://localhost:5173`.

## Endpoints principais

### `POST /api/shorten`

Body:

```json
{
  "original_url": "https://example.com",
  "slug": "meu-link-opcional",
  "expires_at": "2026-12-31T23:59:59Z"
}
```

- `slug` é opcional, auto-gerado com 7 caracteres se ausente.
- Se slug já existir: HTTP 400.

### `GET /{slug}`

- Redireciona com status **307** para a URL original.
- Se não existe: **404**.
- Se expirada/inativa: **410**.

### `GET /api/{slug}/qrcode`

- Retorna PNG do QR Code com a URL curta.

### `GET /api/{slug}/stats`

Retorna:

```json
{
  "slug": "abc1234",
  "total_clicks": 10,
  "by_device": { "Desktop": 6, "Mobile": 4 },
  "by_os": { "Windows": 5, "Android": 3, "macOS": 2 },
  "by_browser": { "Chrome": 7, "Firefox": 2, "Edge": 1 }
}
```

## Variáveis de ambiente

### Backend (`backend/.env`)

- `DATABASE_URL` (ex.: `postgresql+psycopg://postgres:postgres@localhost:5433/url_shortener`)
- `BASE_URL` (ex.: `http://localhost:8000`)
- `FRONTEND_ORIGIN` (ex.: `http://localhost:5173`)

### Frontend (`frontend/.env`)

- `VITE_API_URL` (ex.: `http://localhost:8000`)

## Prints sugeridos para documentação

1. Tela **Shorten** com URL curta e QR code exibidos.
2. Redirecionamento no browser ao abrir `http://localhost:8000/{slug}`.
3. Tela **Dashboard** com total de cliques e 3 gráficos.
4. Resposta JSON de `GET /api/{slug}/stats` no navegador/Postman.
