# 🏮 Ledger Lantern 账本灯笼

**One phone, zero budget.** A personal agent for a one-person company, built during
Fly.io Hack-mas. It hunts zero-investment opportunities, keeps an honest shop
ledger (currently $0 income — reported as-is), and guards contest deadlines.

**一部手机、零预算。** 一人公司的副业管家 Agent，为 Fly.io Hack-mas 而建：
筛选零投入机会、如实记账（当前收入 $0，照实报）、守护比赛截止日。

> AI-assisted creation · Human-coordinated · No income is guaranteed.
> AI辅助创作 · 人工统筹 · 不保证收入。

## What it does 功能

1. **Opportunity Radar 机会雷达** — rule-based scoring of contest/bounty entries.
   Free entry +30, no credit card +20, deadline window, prize weight, effort.
   Anything with an entry fee or card requirement is penalized hard
   (zero-investment rule). Entries can be added via UI or API and are re-scored.
2. **Shop Ledger 店铺账本** — channels, listings, sales, income, spend, net.
   Seeded with the real pipeline (Gumroad 20 listings, Ko-fi, Payhip, Fiverr,
   make.fun, DoraHacks) — all honestly at $0. Entries are addable.
3. **Deadline Guard 截止守护** — countdowns + submission checklists for every
   live contest, sorted by urgency.
4. **Daily Report 日报** — deterministic template report (totals, top
   opportunity, next deadline). Optional Gemini summary if a key is provided.

## Run locally 本地运行

No installs, no API key. Node.js ≥ 18, stdlib only:

```bash
node app.js            # binds $PORT (default 8080)
# open http://localhost:8080
```

API:

| Endpoint | Description |
|---|---|
| `GET /` | Web UI (lantern theme, EN/中文) |
| `GET /api/health` | Liveness + active engine |
| `GET /api/radar` | Scored, sorted opportunities |
| `POST /api/radar` | Add opportunity `{title, platform, prizeUSD, entryFeeUSD, needsCard, deadline, effortHours}` |
| `GET /api/ledger` | Ledger entries + totals |
| `POST /api/ledger` | Add entry `{channel, items, sales, incomeUSD, spendUSD, note}` |
| `GET /api/deadlines` | Deadlines with countdown + checklists |
| `POST /api/deadlines` | Add deadline `{title, due, checklist[]}` |
| `GET /api/report` | Daily report (template; + Gemini summary if key set) |
| `GET /api/connector` | Resend Sprites-connector status (discovered via gateway) |
| `POST /api/report/email` | Email the daily report to the owner via the Resend connector (rate-limited) |

## Architecture 架构

- **Single file `app.js`** (~300 lines), Node stdlib `http` only. Zero
  dependencies = zero install, zero supply-chain risk, runs anywhere.
- **Rule/template engine by default** — scoring and reporting are deterministic
  and free. No paid model subscription, ever required.
- **Optional Gemini**: set `GEMINI_API_KEY` (via the Sprites Google Gemini
  connector, so the key never lives in the Sprite) and `/api/report` adds an
  AI-written bilingual summary. Any failure falls back to the template.
- **State**: in-memory seed data (the real ledger) + runtime additions.
  Deliberately simple for a hackathon demo; swap the `state` object for a
  JSON file / SQLite / Fly volume for persistence.

## Deploy on a Fly Sprite 部署到 Sprite

1. Create a Sprite in the Fly.io dashboard (Free plan; Hack-mas compute).
2. Copy this folder into the Sprite (git clone or file upload).
3. Start it: `PORT=8080 node app.js` (or the port the Sprite exposes).
4. Open the Sprite's public URL — UI and `/api/*` are live.
5. **Connectors (Hack-mas requirement: ≥1 Sprites connector):**
   - **Resend (API key) — the connected connector.** The key lives in the
     Fly organization, never in the Sprite. The app discovers it through the
     connector gateway (`GET /v1/gateway/list?provider=resend`) and the
     "✉️ Email report" button sends the daily report to the owner's inbox
     through the gateway — no `Authorization` header, no key in code.
   - **Google Gemini (API key) — optional.** Connect it and expose the key as
     `GEMINI_API_KEY` to enable AI report summaries. The agent is fully
     functional without it.
6. Submit before **2027-01-02 16:00 Beijing** (2027-01-01 midnight PST):
   code link + demo URL/video + short description, plus a demo post.

## 60-second demo script 演示脚本

- **0–10s** — "I have one phone and zero budget. No credit card, no team.
  So I built myself a side-hustle manager on a Fly Sprite." Show the lantern UI.
- **10–25s** — Opportunity Radar: "It scores contests by my rules: free entry,
  no card, deadline, prize. Watch — a paid-entry contest gets buried at the
  bottom automatically." Scroll the ranked list; add a new entry live, it re-scores.
- **25–40s** — Shop Ledger: "Six channels, 35 listings… and honest numbers:
  $0 income, $0 spent. The agent reports zero as zero." Show totals.
- **40–52s** — Deadline Guard: "Five live deadlines with checklists — including
  this Hack-mas submission itself." Show countdowns.
- **52–60s** — Daily Report: "Every day it writes my report. No API key needed —
  rules by default, Gemini via the Sprites connector when I want prose.
  Ledger Lantern: keeping the lights on for a one-person company." 🏮

## X post draft (do not post without owner's approval)

> I have one phone and zero budget. No credit card, no team.
>
> So for Hack-mas I built Ledger Lantern 🏮 — a personal agent on @flydotio
> Sprites that hunts free contests, keeps my shop ledger (honest $0 so far),
> and guards every deadline.
>
> Rules by default, Gemini via connector. Built during Hack-mas. [demo video]

## Rules the agent enforces 红线

- Zero investment until first income; entry fees and card requirements are
  penalized, never auto-paid.
- Honest ledger: pending rewards are not income; $0 is reported as $0.
- No bought engagement, no income promises, AI use disclosed.
