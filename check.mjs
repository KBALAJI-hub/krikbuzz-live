// Usage: node check.mjs [baseUrl]   (the server must already be running)
const BASE = process.argv[2] || 'http://localhost:3000';
const WS = BASE.replace(/^http/, 'ws') + '/ws?matchId=demo';
let failed = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function call(path, body, token) {
  const r = await fetch(BASE + path, body && { method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) } });
  return { status: r.status, data: await r.json() };
}
const listen = (since) => new Promise((res, rej) => {
  const ws = new WebSocket(WS + (since === undefined ? '' : '&since=' + since)), balls = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'ball') balls.push({ seq: m.seq, at: performance.now() }); };
  ws.onopen = () => res({ ws, balls });
  ws.onerror = () => rej(new Error('WebSocket failed'));
});
const M = '/api/matches/demo';

check('health', (await call('/api/health')).data.status === 'ok');
const email = `t${Date.now()}@test.com`, password = 'test-pass-123';
await call('/api/auth/signup', { email, password, name: 'Tester' });
const login = await call('/api/auth/login', { email, password });
const t = login.data.token;
check('signup and login', !!t);
check('match list', (await call('/api/matches')).data.matches?.some(m => m.id === 'demo'));
check('no token is rejected', (await call(M + '/chat', { text: 'hi' })).status === 401);
check('fan cannot simulate', (await call(M + '/simulate', {}, t)).status === 403);

const { next } = (await call(M)).data;
const pick = { innings: next.innings, over: next.over, bucket: '6-10' };
const p1 = await call(M + '/predictions', pick, t);
check('prediction accepted', p1.status === 200, p1.data.error || '');
check('double prediction rejected', (await call(M + '/predictions', pick, t)).status === 409);
check('leaderboard', (await call(M + '/leaderboard')).data.leaderboard?.some(u => u.name === 'Tester'));

check('abuse blocked (422)', (await call(M + '/chat', { text: 'you bastard' }, t)).status === 422);
const codes = [];
for (let i = 0; i < 5; i++) codes.push((await call(M + '/chat', { text: 'Great shot ' + i }, t)).status);
check('rate limit', codes.slice(0, 4).every(c => c === 200) && codes[4] === 429, codes.join(','));

while (!(await call(M)).data.lastSeq) await sleep(500);
const a = await call(M + '/ask', { question: 'Who is the top scorer?' }, t);
check('ask answers', /top scorer/.test(a.data.answer), a.data.answer);
const b = await call(M + '/ask', { question: 'Who will win?' }, t);
check('ask refuses', /can’t answer/.test(b.data.answer), b.data.answer);

console.log('Connecting 50 clients for 15 seconds...');
const clients = await Promise.all(Array.from({ length: 50 }, () => listen()));
await sleep(15000);
const times = new Map();
for (const c of clients) for (const x of c.balls) times.set(x.seq, [...(times.get(x.seq) || []), x.at]);
const full = [...times.values()].filter(v => v.length === 50);
const spread = Math.max(0, ...full.map(v => Math.max(...v) - Math.min(...v)));
check('50 clients get every ball', full.length >= 4 && full.length >= times.size - 1, `${full.length}/${times.size} balls`);
check('spread under 1 s', full.length > 0 && spread < 1000, `${spread.toFixed(0)} ms`);
clients.forEach(c => c.ws.close());

const last = (await call(M)).data.lastSeq, from = Math.max(0, last - 10);
const r = await listen(from);
await sleep(6000);
check('replay in order, no gaps', r.balls.length >= last - from && r.balls.every((x, i) => x.seq === from + 1 + i), `${r.balls.length} balls`);
r.ws.close();
const api = (await call(M + '/balls?since=' + from)).data.balls;
check('GET balls since', api?.length > 0 && api[0].seq === from + 1);
console.log(failed ? `${failed} failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
