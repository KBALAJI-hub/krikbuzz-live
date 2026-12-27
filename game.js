export const BUCKETS = ['0-5', '6-10', '11+'];
export const bucketOf = r => r <= 5 ? '0-5' : r <= 10 ? '6-10' : '11+';
export const points = (pick, actual) => {
  const d = Math.abs(BUCKETS.indexOf(pick) - BUCKETS.indexOf(actual));
  return d === 0 ? 10 : d === 1 ? 3 : 0;
};
const BAT = [['R Sharma','Y Jaiswal','V Kohli','S Yadav','R Pant','H Pandya','A Patel','R Jadeja','K Yadav','J Bumrah','M Siraj'],
  ['T Head','D Warner','M Marsh','G Maxwell','J Inglis','M Stoinis','T David','P Cummins','M Starc','A Zampa','J Hazlewood']];
const bowler = (innings, over) => BAT[innings === 1 ? 1 : 0][10 - (over - 1) % 5];
export const overDone = b => b.score.legal % 6 === 0 && b.legal;
export const inningsDone = s => s.wickets >= 10 || s.legal >= 120 || (s.target && s.runs >= s.target);

// The next over that has not started: the only one open for predictions.
export function nextOver(last) {
  if (!last) return { game: 1, innings: 1, over: 1 };
  const { game, innings, over, score } = last;
  if (inningsDone(score)) return innings === 1 ? { game, innings: 2, over: 1 } : { game: game + 1, innings: 1, over: 1 };
  return { game, innings, over: over + 1 };
}

export function nextBall(last, rand = Math.random) {
  const fresh = !last || inningsDone(last.score);
  const n = nextOver(last);
  const game = fresh ? n.game : last.game, innings = fresh ? n.innings : last.innings;
  const s = fresh
    ? { runs: 0, wickets: 0, legal: 0, striker: 0, other: 1, target: innings === 2 ? last.score.runs + 1 : null }
    : { ...last.score };
  const over = Math.floor(s.legal / 6) + 1, team = BAT[innings - 1];
  const x = rand();
  let runs = 0, extras = 0, extraType = null, wicket = false;
  if (x < 0.04) { extraType = 'wd'; extras = 1; }
  else if (x < 0.05) { extraType = 'nb'; extras = 1; }
  else if (x < 0.10) wicket = true;
  else runs = [0,0,0,1,1,1,1,2,2,3,4,4,6][Math.floor(rand() * 13)];
  const legal = !extraType;
  const b = { game, innings, over, ball: s.legal % 6 + 1, batter: team[s.striker], bowler: bowler(innings, over),
    runs, extras, extraType, wicket, legal };
  s.runs += runs + extras;
  if (legal) s.legal++;
  if (wicket) { s.wickets++; s.striker = Math.min(s.wickets + 1, 10); }
  if (runs % 2) [s.striker, s.other] = [s.other, s.striker];
  if (legal && s.legal % 6 === 0) [s.striker, s.other] = [s.other, s.striker];
  s.overs = `${Math.floor(s.legal / 6)}.${s.legal % 6}`;
  s.runRate = s.legal ? +(s.runs * 6 / s.legal).toFixed(2) : 0;
  b.score = s;
  b.commentary = `${b.bowler} to ${b.batter}: ${wicket ? 'OUT!' : extraType === 'wd' ? 'wide' : extraType === 'nb' ? 'no ball' : runs === 0 ? 'no run' : runs + (runs === 1 ? ' run' : ' runs')}`;
  return b;
}

const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
// Every number in an answer is computed here, never by the LLM.
export function answer({ intent, player }, balls) {
  const no = 'I can’t answer that from this match’s ball data.';
  if (!balls.length) return no;
  const runs = {}, wkts = {};
  for (const b of balls) {
    runs[b.batter] = (runs[b.batter] || 0) + b.runs;
    if (b.wicket) wkts[b.bowler] = (wkts[b.bowler] || 0) + 1;
  }
  const last = balls.at(-1), s = last.score;
  if (intent === 'score') return `Innings ${last.innings}: ${s.runs}/${s.wickets} after ${s.overs} overs.`;
  if (intent === 'run_rate') return `Current run rate is ${s.runRate}.`;
  if (intent === 'top_scorer') return `${top(runs)[0]} is top scorer with ${top(runs)[1]} runs.`;
  if (intent === 'top_wicket_taker') return top(wkts) ? `${top(wkts)[0]} leads with ${top(wkts)[1]} wicket(s).` : 'No wickets have fallen yet.';
  if (intent === 'batter_runs') {
    const name = Object.keys(runs).find(n => player && n.toLowerCase().includes(String(player).toLowerCase()));
    return name ? `${name} has ${runs[name]} runs.` : no;
  }
  if (intent === 'fours' || intent === 'sixes') {
    const v = intent === 'fours' ? 4 : 6;
    return `${balls.filter(b => b.runs === v).length} ${intent} so far in this match.`;
  }
  return no;
}
export function ruleIntent(q) {
  q = q.toLowerCase();
  if (/(will|predict|yesterday|last match|average|career)/.test(q)) return { intent: 'none' };
  if (/top (run )?scorer|most runs/.test(q)) return { intent: 'top_scorer' };
  if (/most wickets|top (wicket|bowler)/.test(q)) return { intent: 'top_wicket_taker' };
  if (/run ?rate/.test(q)) return { intent: 'run_rate' };
  if (/^(what('s| is) the )?score\??$/.test(q)) return { intent: 'score' };
  const m = q.match(/how many runs (?:has|did) ([a-z ]+?) (?:score|scored|made|make|got)/);
  return m ? { intent: 'batter_runs', player: m[1] } : { intent: 'none' };
}
