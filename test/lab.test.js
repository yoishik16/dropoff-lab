import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { peek, splitLine, eachLine, guessEvents, guessTest } from '../src/csv.js';
import { load, funnel, eventList, toMs } from '../src/funnel.js';
import { compare, splitCheck, sampleSize, decide } from '../src/stats.js';
import { tally, read, guessControl } from '../src/experiment.js';
import { whereToTest, matchPlan, checks } from '../src/words.js';

const json = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const ref = json('reference.json'), example = json('../data/example.json');
const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const events = (rows, segments = []) => { const text = 'user,event,time,device\n' + rows.map(r => r.join(',')).join('\n'), p = peek(text); return load(text, { ...p, cols: guessEvents(p), segments }); };
const T = m => new Date(Date.UTC(2026, 0, 5, 10, m)).toISOString();
const steps = ['view', 'cart', 'buy'];

test('CSV: quotes, commas, line breaks and Windows endings', () => {
  assert.deepEqual(splitLine('a,"b, ""c""",d', ','), ['a', 'b, "c"', 'd']);
  const lines = [];
  eachLine('h1,h2\r\n1,"two\nlines"\r\n3,4', l => lines.push(l));
  assert.deepEqual(lines, ['h1,h2', '1,"two\nlines"', '3,4']);
  assert.equal(peek('a;b\n1;2').delim, ';');
});
test('times: seconds, milliseconds, GA4 microseconds and text all agree', () => {
  const ms = Date.UTC(2026, 0, 5, 10);
  for (const v of [ms / 1000, ms, ms * 1000, '2026-01-05T10:00:00Z', '2026-01-05 10:00:00', '2026-01-05 10:00:00 UTC']) assert.equal(toMs(String(v)), ms);
  assert.ok(Number.isNaN(toMs('soon')));
});
test('columns are guessed for Retailrocket and GA4 exports', () => {
  assert.deepEqual(guessEvents({ head: ['timestamp', 'visitorid', 'event', 'itemid'] }), { user: 1, event: 2, time: 0 });
  assert.deepEqual(guessEvents({ head: ['event_date', 'event_timestamp', 'event_name', 'user_pseudo_id'] }), { user: 3, event: 2, time: 1 });
});
test('a step only counts after the one before it', () => {
  const f = funnel(events([['a', 'view', T(0)], ['a', 'cart', T(1)], ['a', 'buy', T(3)], ['b', 'cart', T(0)], ['b', 'view', T(1)], ['c', 'buy', T(0)]]), { steps });
  assert.deepEqual(f.total, [2, 1, 1]);
  assert.deepEqual(f.skipped, [0, 1, 1]);
  assert.deepEqual(f.waits, [null, 1, 2]);
});
test('a long gap starts a new visit, but not a new person', () => {
  const d = events([['a', 'view', T(0)], ['a', 'cart', T(31)], ['a', 'buy', T(32)]]);
  assert.deepEqual(funnel(d, { steps }).total, [1, 0, 0]);
  assert.deepEqual(funnel(d, { steps, gap: 31 }).total, [1, 1, 1]);
  assert.deepEqual(funnel(d, { steps, unit: 'person' }).total, [1, 1, 1]);
});
test('events at the same instant count in funnel order', () => {
  assert.deepEqual(funnel(events([['a', 'buy', T(0)], ['a', 'cart', T(0)], ['a', 'view', T(0)]]), { steps }).total, [1, 1, 1]);
});
test('exact copies are removed and bad rows are counted', () => {
  const d = events([['a', 'view', T(0)], ['b', 'view', T(0)], ['a', 'view', T(0)], ['a', 'cart', 'never'], ['', 'view', T(1)], ['a', 'cart', T(2)]]);
  assert.equal(d.duplicates, 1); assert.equal(d.unreadable, 2); assert.equal(d.rows, 6);
  assert.deepEqual(eventList(d).map(e => [e.name, e.count, e.people]), [['view', 2, 2], ['cart', 1, 1]]);
});
test('segments add up to the total', () => {
  const f = funnel(events([['a', 'view', T(0), 'phone'], ['b', 'view', T(0), 'laptop'], ['b', 'cart', T(1), 'laptop']], [3]), { steps: ['view', 'cart'] });
  assert.deepEqual(f.cuts.at(-1).rows, [['phone', [1, 0]], ['laptop', [1, 1]]]);
});
test('the example matches the DuckDB run of sql/', () => {
  const e = example.events;
  assert.deepEqual([e.rows, e.people, e.duplicates], [2756101, 1407580, 460]);
  assert.deepEqual(e.visit.total, [1755781, 36677, 10722]);
  assert.deepEqual(e.visit.cuts[0].rows.map(r => r[1]), [[1403730, 24857, 6060], [281973, 8318, 2660], [70078, 3502, 2002]]);
  for (const c of e.visit.cuts) assert.deepEqual(e.visit.total, c.rows.reduce((s, [, r]) => s.map((x, i) => x + r[i]), [0, 0, 0]));
  assert.deepEqual(e.visit.total, e.visit.weeks.reduce((s, w) => s.map((x, i) => x + w.r[i]), [0, 0, 0]));
});

test('rate comparisons match statsmodels', () => {
  for (const r of ref.rates) {
    const c = compare({ n: r.n1, sum: r.x1, ss: r.x1 }, { n: r.n2, sum: r.x2, ss: r.x2 }, 'rate', r.alpha);
    near(c.lo, r.lo); near(c.hi, r.hi); near(c.p, r.p);
  }
});
test('average comparisons match SciPy and statsmodels', () => {
  for (const r of ref.means) { const c = compare(r.a, r.b, 'mean'); near(c.lo, r.lo); near(c.hi, r.hi); near(c.p, r.p); }
});
test('the split check matches SciPy', () => { for (const r of ref.splits) near(splitCheck(r.counts).p, r.p); });
test('the split check flags a broken split', () => {
  assert.equal(splitCheck([5000, 5400]).ok, false);
  assert.equal(splitCheck([5000, 5100]).ok, true);
});
test('sample size matches the usual formula', () => assert.equal(sampleSize(0.1, 0.1), 14749));

const split = { ok: true }, r = (lo, hi, a = 0.1) => ({ a, lo, hi });
test('the ship rule', () => {
  const call = (main, o = {}) => { const d = decide({ split, main, bar: 0.05, ...o }); return [d.call, d.why]; };
  assert.deepEqual(call(r(0.006, 0.02)), ['ship', 'clear']);
  assert.deepEqual(call(r(0.001, 0.02)), ['ship', 'maybe-small']);
  assert.deepEqual(call(r(0.001, 0.004)), ['no', 'small']);
  assert.deepEqual(call(r(-0.01, 0.02)), ['wait', undefined]);
  assert.deepEqual(call(r(-0.01, 0.004)), ['no', 'flat']);
  assert.deepEqual(call(r(-0.02, -0.01)), ['no', 'worse']);
  assert.deepEqual(call(r(0.006, 0.02), { guards: [r(-0.2, -0.1)] }), ['no', 'guard']);
  assert.equal(call(r(0.006, 0.02), { split: { ok: false } })[0], 'fix');
});
const small = () => {
  const rows = ['variant,converted,unsub'];
  for (let i = 0; i < 2000; i++) rows.push(`control,${+(i < 200)},${+(i % 100 === 0)}`, `new,${+(i < 300)},${+(i % 10 === 0)}`);
  const text = rows.join('\n'), p = peek(text), g = guessTest(p);
  return tally(text, { ...p, group: g.group, metrics: [1, 2] });
};
test('a file is read into groups, and a lower-is-better metric can block a launch', () => {
  const t = small();
  assert.deepEqual(t.groups.map(g => [g.name, g.cells[0].n, g.cells[0].sum]), [['control', 2000, 200], ['new', 2000, 300]]);
  assert.equal(read(t, { control: 0, main: 0 }).results[0].verdict.call, 'ship');
  assert.equal(read(t, { control: 0, main: 0, lower: [1] }).results[0].verdict.why, 'guard');
});
test('the email test example', () => {
  const t = example.test, control = guessControl(t.groups.map(g => g.name)), x = read(t, { control, main: 0 });
  assert.equal(t.groups[control].name, 'No E-Mail');
  assert.equal(t.groups.reduce((s, g) => s + g.cells[0].n, 0), 64000);
  assert.equal(x.best.name, 'Mens E-Mail');
  assert.ok(x.duel.row.p < 0.05);
});
test('planning and tracking plan', () => {
  const p = whereToTest(example.events.visit, 0.1);
  assert.ok(p[0].weeks < p[1].weeks);
  const m = matchPlan(example.events.list);
  assert.deepEqual(m.rows.filter(x => x.hit).map(x => x.name), ['view_item', 'add_to_cart', 'purchase']);
  assert.equal(checks(example.events, example.events.visit).filter(c => c[0] === 'warn').length, 2);
});
