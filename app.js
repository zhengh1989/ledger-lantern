// Ledger Lantern 账本灯笼 — a one-person-company side-hustle agent.
// Node.js stdlib only. No npm install, no API key required.
// Optional: set GEMINI_API_KEY to enable AI-written daily report summaries;
// without it, a rule/template engine produces the same report deterministically.
'use strict';
const http = require('http');
const { URL } = require('url');

const PORT = process.env.PORT || 8080;

// ---------- Seed data (real ledger of 洪哥's pipeline, honest zeros) ----------
const state = {
  opportunities: [
    { id: 1, title: 'Fly.io Hack-mas (this agent!)', platform: 'Fly.io', prizeUSD: 2500, entryFeeUSD: 0, needsCard: false, deadline: '2027-01-02T16:00:00+08:00', effortHours: 6, payout: 'TBD if placed', note: 'Build a personal agent on a Sprite + 1 connector' },
    { id: 2, title: 'OMNI Tokyo AI film festival — 30s ad', platform: 'FilmFreeway', prizeUSD: 320, entryFeeUSD: 0, needsCard: false, deadline: '2027-01-01T15:59:00+08:00', effortHours: 4, payout: '¥50,000 special prize if selected', note: '1080p + English subtitles' },
    { id: 3, title: 'Make.fun Sharpe desk climb', platform: 'make.fun', prizeUSD: 250, entryFeeUSD: 0, needsCard: false, deadline: '2026-12-31T20:00:00+08:00', effortHours: 8, payout: 'USDC to Phantom wallet', note: 'Only submit a consistently validated improvement' },
    { id: 4, title: 'predicted.gg paper-trading bounty', platform: 'predicted.gg', prizeUSD: 100, entryFeeUSD: 0, needsCard: false, deadline: '2026-12-31T06:13:00+08:00', effortHours: 5, payout: 'USDC', note: 'Paper money only, >=10 trades, >=80% labeled' },
    { id: 5, title: 'Douyin 小站 interactive works support', platform: 'Douyin', prizeUSD: 0, entryFeeUSD: 0, needsCard: false, deadline: '2026-12-30T23:59:00+08:00', effortHours: 2, payout: 'DOU+ traffic coupons (not cash)', note: 'Interactive H5 mini-game ready to publish' },
    { id: 6, title: 'Paid-entry contest (example: filtered out)', platform: 'example', prizeUSD: 500, entryFeeUSD: 25, needsCard: true, deadline: '2027-01-10T00:00:00+08:00', effortHours: 3, payout: 'cash', note: 'Radar must rank this last: zero-investment rule' },
  ],
  ledger: [
    { id: 1, channel: 'Gumroad', items: 20, sales: 0, incomeUSD: 0, spendUSD: 0, note: '19 paid kits $9.99 + 1 free lead product' },
    { id: 2, channel: 'Ko-fi', items: 8, sales: 0, incomeUSD: 0, spendUSD: 0, note: '6 kits + $29.99 custom + $39.99 system bundle' },
    { id: 3, channel: 'Payhip', items: 1, sales: 0, incomeUSD: 0, spendUSD: 0, note: 'House Cleaning kit $9.99' },
    { id: 4, channel: 'Fiverr', items: 1, sales: 0, incomeUSD: 0, spendUSD: 0, note: 'Thumbnail Gig live $10/$25/$50; 3 scams blocked' },
    { id: 5, channel: 'make.fun', items: 4, sales: 0, incomeUSD: 0, spendUSD: 0, note: 'Game v4, BotArena, Boost X, Sharpe research' },
    { id: 6, channel: 'DoraHacks / Bytex', items: 1, sales: 0, incomeUSD: 0, spendUSD: 0, note: '$5 run report under review — not income yet' },
  ],
  deadlines: [
    { id: 1, title: 'Douyin 小站 publish + apply', due: '2026-12-30T23:59:00+08:00', checklist: ['Rename account to 洪哥的AI团队', 'Find official 小站 upload entry in app', 'Upload H5 game + cover', 'Enable AI-content label', 'Screenshot confirmation'] },
    { id: 2, title: 'predicted.gg trading + submission', due: '2026-12-31T06:13:00+08:00', checklist: ['Secure API access or browser orders', '>=10 paper trades, >=80% labeled', 'Public repo + PREDICTED.json', 'Attach transcripts'] },
    { id: 3, title: 'Make.fun Sharpe final call', due: '2026-12-31T20:00:00+08:00', checklist: ['Multi-set validation Δ>0.3 or abandon', 'Submit only if bar is met', 'Zero spend either way'] },
    { id: 4, title: 'OMNI film submission', due: '2027-01-01T15:59:00+08:00', checklist: ['30s film, 1080p', 'English subtitles', 'AI disclosure', 'FilmFreeway submit'] },
    { id: 5, title: 'Fly.io Hack-mas submission', due: '2027-01-02T16:00:00+08:00', checklist: ['Agent running on a Sprite', '>=1 Sprites connector (GitHub OAuth)', 'Code link + demo + description', 'Demo post tagging @flydotio'] },
  ],
};
let nextId = 100;

// ---------- Rule engine: zero-investment scoring ----------
function scoreOpportunity(o, now = Date.now()) {
  const reasons = [];
  let score = 0;
  if (o.entryFeeUSD === 0) { score += 30; reasons.push('free entry 免费参赛 +30'); }
  else { score -= 60; reasons.push(`entry fee $${o.entryFeeUSD} violates zero-investment 违反零投入 -60`); }
  if (!o.needsCard) { score += 20; reasons.push('no credit card 无需信用卡 +20'); }
  else { score -= 40; reasons.push('needs card 需要信用卡 -40'); }
  const days = (new Date(o.deadline) - now) / 86400000;
  if (days < 0) { score -= 100; reasons.push('deadline passed 已截止 -100'); }
  else if (days <= 3) { score += 15; reasons.push('deadline soon, act now 截止临近 +15'); }
  else if (days <= 14) { score += 10; reasons.push('comfortable window 时间充裕 +10'); }
  score += Math.min(20, Math.round(Math.log10((o.prizeUSD || 0) + 1) * 6));
  reasons.push(`prize $${o.prizeUSD} 奖金权重`);
  if (o.effortHours <= 4) { score += 10; reasons.push('low effort 低投入工时 +10'); }
  else if (o.effortHours >= 8) { score -= 5; reasons.push('high effort 工时较高 -5'); }
  return { ...o, daysLeft: Math.round(days * 10) / 10, score, reasons };
}

function ledgerTotals() {
  const t = state.ledger.reduce((a, e) => ({
    items: a.items + (+e.items || 0), sales: a.sales + (+e.sales || 0),
    incomeUSD: a.incomeUSD + (+e.incomeUSD || 0), spendUSD: a.spendUSD + (+e.spendUSD || 0),
  }), { items: 0, sales: 0, incomeUSD: 0, spendUSD: 0 });
  t.netUSD = t.incomeUSD - t.spendUSD;
  return t;
}

function dailyReport() {
  const t = ledgerTotals();
  const top = state.opportunities.map(o => scoreOpportunity(o)).sort((a, b) => b.score - a.score)[0];
  const next = state.deadlines.map(d => ({ ...d, daysLeft: Math.round(((new Date(d.due) - Date.now()) / 86400000) * 10) / 10 }))
    .filter(d => d.daysLeft >= 0).sort((a, b) => a.daysLeft - b.daysLeft)[0];
  const lines = [
    `🏮 Ledger Lantern daily report 日报 — ${new Date().toISOString().slice(0, 10)}`,
    `Channels 渠道: ${state.ledger.length} | Listings 上架: ${t.items} | Sales 销量: ${t.sales}`,
    `Income 收入: $${t.incomeUSD.toFixed(2)} | Spend 支出: $${t.spendUSD.toFixed(2)} | Net 净额: $${t.netUSD.toFixed(2)} (honest zero, zero-investment rule held 如实为零，零投入守住)`,
    top ? `Top opportunity 头号机会: ${top.title} (score ${top.score}, ${top.daysLeft}d left)` : 'No opportunities.',
    next ? `Next deadline 最近截止: ${next.title} in ${next.daysLeft} days` : 'No upcoming deadlines.',
    'AI-assisted, human-coordinated. No income is guaranteed. AI辅助、人工统筹，不保证收入。',
  ];
  return { generatedAt: new Date().toISOString(), totals: t, topOpportunity: top || null, nextDeadline: next || null, text: lines.join('\n'), engine: process.env.GEMINI_API_KEY ? 'gemini-optional' : 'rule-template (no API key)' };
}

// Optional Gemini summary — only if a key is provided via env/connector.
// Never required; any failure falls back to the rule-template report.
async function maybeGeminiSummary(report) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${key}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Summarize this side-hustle daily report in 2 upbeat sentences (EN + 中文), no income promises:\n' + report.text }] }] }),
    });
    const j = await r.json();
    return j?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch { return null; }
}

// ---------- Sprites connector (Resend) ----------
// The Sprite never holds the Resend API key. Calls go through the Sprites
// connector gateway, which authenticates this Sprite and attaches the
// organization credential. Discovery: GET <gateway>/list?provider=resend.
const GATEWAY_BASES = ['http://sprite.internal/v1/gateway', 'https://api.sprites.dev/v1/gateway'];
let connectorCache = { at: 0, baseUrl: null };
async function resendGatewayBase() {
  if (connectorCache.baseUrl && Date.now() - connectorCache.at < 300000) return connectorCache.baseUrl;
  for (const base of GATEWAY_BASES) {
    try {
      const r = await fetch(`${base}/list?provider=resend`, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) continue;
      const j = await r.json();
      const conn = (j.connections || []).find(c => c.provider === 'resend' && c.gateway_base_url);
      if (conn) { connectorCache = { at: Date.now(), baseUrl: conn.gateway_base_url }; return conn.gateway_base_url; }
    } catch { /* try next gateway */ }
  }
  return null;
}
let lastEmailAt = 0;
async function emailDailyReport() {
  const now = Date.now();
  if (now - lastEmailAt < 600000) return { ok: false, error: 'rate-limited: one report email per 10 minutes 限流：10分钟一封', retryInSec: Math.ceil((600000 - (now - lastEmailAt)) / 1000) };
  const base = await resendGatewayBase();
  if (!base) return { ok: false, error: 'Resend connector not reachable from this Sprite 连接器不可达' };
  const report = dailyReport();
  const r = await fetch(`${base}/emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': `ledger-lantern-report-${new Date().toISOString().slice(0, 10)}-${Math.floor(now / 600000)}` },
    body: JSON.stringify({
      from: 'Ledger Lantern <onboarding@resend.dev>',
      to: [process.env.REPORT_EMAIL || 'owner@example.com'],
      subject: `🏮 Ledger Lantern daily report 日报 ${new Date().toISOString().slice(0, 10)}`,
      text: report.text + '\n\nSent by the Ledger Lantern Sprite via the Resend Sprites connector (no API key inside the Sprite).',
    }),
    signal: AbortSignal.timeout(15000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, status: r.status, error: j.message || j.name || 'Resend rejected the send' };
  lastEmailAt = now;
  return { ok: true, emailId: j.id || null, via: 'resend-sprites-connector', note: 'Report emailed to the owner 收件人为店主本人' };
}

// ---------- HTTP ----------
function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body, null, 2));
}
function readBody(req) {
  return new Promise(resolve => {
    let d = ''; req.on('data', c => { d += c; if (d.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); } });
  });
}

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>🏮 Ledger Lantern 账本灯笼</title>
<style>
body{margin:0;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#14100d;color:#f5e9d5}
header{padding:28px 20px 8px;text-align:center}
h1{margin:0;font-size:30px}.sub{opacity:.85;margin-top:6px}
.lanterns{font-size:26px;letter-spacing:8px}
main{max-width:960px;margin:0 auto;padding:16px;display:grid;gap:16px}
section{background:#221a14;border:1px solid #4a3421;border-radius:14px;padding:16px}
h2{margin:0 0 10px;font-size:19px;color:#ffb45e}
.card{background:#2c2118;border-radius:10px;padding:10px 12px;margin:8px 0}
.badge{display:inline-block;background:#7a2d12;color:#ffd9a8;border-radius:999px;padding:1px 9px;font-size:12px;margin-left:6px}
.score{float:right;font-weight:700;color:#ffd166}
small{opacity:.8}button{background:#c1440e;color:#fff;border:0;border-radius:8px;padding:8px 14px;cursor:pointer}
input,select{background:#171310;color:#f5e9d5;border:1px solid #4a3421;border-radius:8px;padding:7px;margin:3px}
pre{white-space:pre-wrap;background:#171310;padding:12px;border-radius:10px}
footer{text-align:center;opacity:.75;padding:18px;font-size:13px}
</style></head><body>
<header><div class="lanterns">🏮🏮🏮</div><h1>Ledger Lantern 账本灯笼</h1>
<div class="sub">One phone, zero budget — a personal agent for a one-person company.<br>一部手机、零预算——一人公司的副业管家 Agent。</div></header>
<main>
<section><h2>📡 Opportunity Radar 机会雷达 <small>(zero-investment scoring 零投入打分)</small></h2><div id="radar">Loading…</div>
<form id="addOpp"><input name="title" placeholder="Title 标题" required><input name="platform" placeholder="Platform 平台">
<input name="prizeUSD" type="number" placeholder="Prize $ 奖金" value="0"><input name="entryFeeUSD" type="number" placeholder="Fee $ 报名费" value="0">
<input name="deadline" type="date" required><button>Add 添加</button></form></section>
<section><h2>📒 Shop Ledger 店铺账本 <small>(honest numbers 如实记账)</small></h2><div id="ledger">Loading…</div>
<form id="addLed"><input name="channel" placeholder="Channel 渠道" required><input name="items" type="number" placeholder="Listings 上架" value="0">
<input name="sales" type="number" placeholder="Sales 销量" value="0"><input name="incomeUSD" type="number" step="0.01" placeholder="Income $ 收入" value="0">
<button>Add 添加</button></form></section>
<section><h2>⏰ Deadline Guard 截止守护</h2><div id="deadlines">Loading…</div></section>
<section><h2>🗞️ Daily Report 日报</h2><pre id="report">Loading…</pre><button onclick="load()">↻ Refresh 刷新</button>
<button onclick="emailReport(this)">✉️ Email report via Resend connector 用连接器发日报</button> <small id="connStatus"></small></section>
</main>
<footer>AI-assisted creation · Human-coordinated · No income guaranteed · Built during Fly.io Hack-mas<br>AI辅助创作 · 人工统筹 · 不保证收入</footer>
<script>
const $=id=>document.getElementById(id);
async function load(){
 const r=await (await fetch('/api/radar')).json();
 $('radar').innerHTML=r.opportunities.map(o=>'<div class="card"><span class="score">'+o.score+'</span><b>'+o.title+'</b><span class="badge">'+o.platform+'</span><br><small>Prize $'+o.prizeUSD+' · Fee $'+o.entryFeeUSD+' · '+(o.needsCard?'needs card 需卡':'no card 无卡')+' · '+o.daysLeft+'d left 剩余天数<br>'+o.reasons.join(' · ')+'</small></div>').join('');
 const l=await (await fetch('/api/ledger')).json();
 $('ledger').innerHTML=l.entries.map(e=>'<div class="card"><b>'+e.channel+'</b><span class="badge">'+e.items+' listings 上架</span><br><small>Sales 销量 '+e.sales+' · Income 收入 $'+(+e.incomeUSD).toFixed(2)+' · Spend 支出 $'+(+e.spendUSD).toFixed(2)+' · '+e.note+'</small></div>').join('')
  +'<div class="card"><b>Total 合计</b><br><small>'+l.totals.items+' listings · '+l.totals.sales+' sales · Income $'+l.totals.incomeUSD.toFixed(2)+' · Net 净额 $'+l.totals.netUSD.toFixed(2)+'</small></div>';
 const d=await (await fetch('/api/deadlines')).json();
 $('deadlines').innerHTML=d.deadlines.map(x=>'<div class="card"><span class="score">'+x.daysLeft+'d</span><b>'+x.title+'</b><br><small>'+x.checklist.map(c=>'☐ '+c).join('<br>')+'</small></div>').join('');
 const rep=await (await fetch('/api/report')).json();
 $('report').textContent=rep.text+(rep.aiSummary?'\\n\\n✨ '+rep.aiSummary:'');
 try{const c=await (await fetch('/api/connector')).json();
 $('connStatus').textContent=c.connected?'🔌 Resend connector: connected 连接器已接通':'🔌 Resend connector: not reachable 连接器未接通';}catch(e){}
}
async function emailReport(btn){btn.disabled=true;$('connStatus').textContent='Sending… 发送中';
 try{const r=await (await fetch('/api/report/email',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json();
 $('connStatus').textContent=r.ok?('✅ Report emailed via Resend connector 日报已发出 '+(r.emailId||'')):('⚠️ '+(r.error||'send failed'));}
 catch(e){$('connStatus').textContent='⚠️ send failed 发送失败';}
 btn.disabled=false;}
$('addOpp').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
 await fetch('/api/radar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:f.get('title'),platform:f.get('platform')||'manual',prizeUSD:+f.get('prizeUSD'),entryFeeUSD:+f.get('entryFeeUSD'),needsCard:false,deadline:new Date(f.get('deadline')).toISOString(),effortHours:3,payout:'',note:'added via UI'})});e.target.reset();load();};
$('addLed').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
 await fetch('/api/ledger',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel:f.get('channel'),items:+f.get('items'),sales:+f.get('sales'),incomeUSD:+f.get('incomeUSD'),spendUSD:0,note:'added via UI'})});e.target.reset();load();};
load();
</script></body></html>`;

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const p = u.pathname;
  try {
    if (req.method === 'GET' && p === '/') return send(res, 200, PAGE, 'text/html; charset=utf-8');
    if (req.method === 'GET' && p === '/api/health') return send(res, 200, { ok: true, app: 'ledger-lantern', engine: process.env.GEMINI_API_KEY ? 'gemini-optional' : 'rule-template', time: new Date().toISOString() });
    if (req.method === 'GET' && p === '/api/radar') {
      const opportunities = state.opportunities.map(o => scoreOpportunity(o)).sort((a, b) => b.score - a.score);
      return send(res, 200, { rule: 'zero-investment, no credit card 零投入、无信用卡', opportunities });
    }
    if (req.method === 'POST' && p === '/api/radar') {
      const b = await readBody(req);
      const o = { id: nextId++, title: String(b.title || 'Untitled'), platform: String(b.platform || 'manual'), prizeUSD: +b.prizeUSD || 0, entryFeeUSD: +b.entryFeeUSD || 0, needsCard: !!b.needsCard, deadline: b.deadline || new Date(Date.now() + 7 * 86400000).toISOString(), effortHours: +b.effortHours || 3, payout: String(b.payout || ''), note: String(b.note || '') };
      state.opportunities.push(o);
      return send(res, 201, scoreOpportunity(o));
    }
    if (req.method === 'GET' && p === '/api/ledger') return send(res, 200, { entries: state.ledger, totals: ledgerTotals() });
    if (req.method === 'POST' && p === '/api/ledger') {
      const b = await readBody(req);
      const e = { id: nextId++, channel: String(b.channel || 'channel'), items: +b.items || 0, sales: +b.sales || 0, incomeUSD: +b.incomeUSD || 0, spendUSD: +b.spendUSD || 0, note: String(b.note || '') };
      state.ledger.push(e);
      return send(res, 201, { entry: e, totals: ledgerTotals() });
    }
    if (req.method === 'GET' && p === '/api/deadlines') {
      const deadlines = state.deadlines.map(d => ({ ...d, daysLeft: Math.round(((new Date(d.due) - Date.now()) / 86400000) * 10) / 10 })).sort((a, b) => a.daysLeft - b.daysLeft);
      return send(res, 200, { deadlines });
    }
    if (req.method === 'POST' && p === '/api/deadlines') {
      const b = await readBody(req);
      const d = { id: nextId++, title: String(b.title || 'Deadline'), due: b.due || new Date(Date.now() + 86400000).toISOString(), checklist: Array.isArray(b.checklist) ? b.checklist.map(String) : [] };
      state.deadlines.push(d);
      return send(res, 201, d);
    }
    if (req.method === 'GET' && p === '/api/report') {
      const report = dailyReport();
      report.aiSummary = await maybeGeminiSummary(report);
      return send(res, 200, report);
    }
    if (req.method === 'GET' && p === '/api/connector') {
      const base = await resendGatewayBase();
      return send(res, 200, { provider: 'resend', connected: !!base, via: 'sprites-connector-gateway', keyInsideSprite: false, note: base ? 'Resend connector reachable; the Sprite holds no API key 连接器可达，Sprite 内无密钥' : 'Connector not reachable from here (expected outside a Sprite) 此处不可达' });
    }
    if (req.method === 'POST' && p === '/api/report/email') {
      await readBody(req);
      const result = await emailDailyReport();
      return send(res, result.ok ? 200 : 502, result);
    }
    return send(res, 404, { error: 'not found', path: p });
  } catch (err) {
    return send(res, 500, { error: String(err && err.message || err) });
  }
});

server.listen(PORT, () => console.log(`🏮 Ledger Lantern listening on :${PORT} (engine: ${process.env.GEMINI_API_KEY ? 'gemini-optional' : 'rule-template, no API key needed'})`));
