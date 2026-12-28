// Rebuilds data/example.json from the two public files. Only totals are saved, never rows.
// node scripts/build_example.mjs events.csv hillstrom.csv
import { readFileSync, writeFileSync } from 'node:fs';
import { peek, guessEvents } from '../src/csv.js';
import { load, funnel, eventList, heaviest } from '../src/funnel.js';
import { tally } from '../src/experiment.js';

const [, , eventsPath, testPath] = process.argv;
const began = Date.now();
const text = readFileSync(eventsPath, 'latin1'), p = peek(text);
const d = load(text, { ...p, cols: guessEvents(p) });
const steps = ['view', 'addtocart', 'transaction'];
const events = {
  rows: d.rows, unreadable: d.unreadable, duplicates: d.duplicates, people: d.people.length,
  list: eventList(d), heavy: heaviest(d),
  visit: funnel(d, { steps, unit: 'visit', gap: 30 }),
  person: funnel(d, { steps, unit: 'person' }),
};
console.log(`${d.rows} events in ${((Date.now() - began) / 1000).toFixed(1)}s`, events.visit.total, events.visit.waits, events.person.total);

const t = readFileSync(testPath, 'utf8'), q = peek(t), col = n => q.head.indexOf(n);
const test = tally(t, { ...q, group: col('segment'), metrics: ['conversion', 'visit', 'spend'].map(col), cuts: ['channel', 'newbie', 'mens', 'womens', 'zip_code'].map(col) });
writeFileSync(new URL('../data/example.json', import.meta.url), JSON.stringify({ events, test }, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(12) : v)));
