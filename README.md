# STACK//ARM

A robot-arm stacker game with a global leaderboard.
Inspired by [PrismaX](https://prismax.ai). Made by [Hellish](https://x.com/HossseinRezaei).

---

## Stack

- **Backend:** Node.js + Express
- **Frontend:** Vanilla HTML/CSS/Canvas (no build step)
- **Storage:** JSON file on disk (`data/scores.json`)
- **Hosting:** Built for [Railway](https://railway.app) but runs anywhere Node runs

---

## API

| Method | Endpoint | What it does |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/leaderboard?limit=10` | Top scores, sorted by score desc |
| `POST` | `/api/score` | Submit `{ name, score, blocks }` |

### Leaderboard rules

- **Same name** (case-insensitive) only replaces its score if the new one is higher.
- **New name** creates a new entry.
- Top **1000** scores stored, top **10** shown in UI.
- Rate-limited to **1 submission per 1.5s per IP**.
- Score validated against `blocks * (blocks+1) * 30` to prevent obvious cheating.

---

## Run locally

```bash
npm install
npm start
```

Open http://localhost:3000

Scores will be saved to `./data/scores.json`.

For hot reload during dev:
```bash
npm run dev
```

---

## Deploy to Railway

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "STACK//ARM v1"
git remote add origin https://github.com/<your-username>/stack-arm.git
git push -u origin main
```

### 2. Connect Railway

1. Go to [railway.app](https://railway.app), sign in with GitHub
2. **New Project** → **Deploy from GitHub repo** → pick this repo
3. Railway auto-detects Node.js, runs `npm install` + `npm start`
4. Once deployed, click **Settings** → **Networking** → **Generate Domain**

You'll get a URL like `stack-arm-production.up.railway.app`. Done.

### 3. Make data persist (important)

By default, Railway containers reset on every deploy — meaning `scores.json` gets wiped.
To keep the leaderboard alive across deploys, add a **Volume**:

1. In your Railway project → service → **Settings** tab → **Volumes**
2. **+ New Volume**
   - **Mount path:** `/data`
3. Go to **Variables** tab → add:
   - **`DATA_DIR`** = `/data`
4. Redeploy

Scores will now survive across deployments.

---

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Server port (Railway sets this automatically) |
| `DATA_DIR` | `./data` | Where `scores.json` lives. Set to `/data` on Railway with a Volume. |

---

## Project structure

```
stack-arm/
├── package.json
├── server.js          # Express server + leaderboard API
├── public/
│   └── index.html     # The whole frontend (game + landing)
├── data/              # Auto-created. JSON storage. Gitignored.
│   └── scores.json
├── .gitignore
└── README.md
```

---

## Scaling beyond JSON

The JSON file works fine for thousands of scores. If the game blows up and you need more:

- Swap `loadScores`/`saveScores` in `server.js` for SQLite (`better-sqlite3`)
- Or use Railway Postgres (added in 1 click from the Railway dashboard)
- Or move to Supabase / Firebase if you want a managed solution

The API contract doesn't change. Just the storage layer.

---

## Credits

- Concept and game: **[Hellish](https://x.com/HossseinRezaei)**
- Inspiration: **[PrismaX](https://prismax.ai)**
- Not affiliated with PrismaX. Fan project.

---

## License

MIT — do whatever you want with it.
