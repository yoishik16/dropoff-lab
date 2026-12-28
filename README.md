# Drop-off Lab

Find the step where people give up, work out what to test there, and find out whether the test worked.

**[Open the app](https://yoishik16.github.io/dropoff-lab/)**. It opens on real shop data. Load your own CSV when you're ready. Files are read in the browser and never uploaded.

![The funnel page: 1,756 dots for visits, 37 of them reaching the cart and 11 buying](docs/screenshot.png)

## What it does

- **Funnel.** Give it a CSV with a person, an event and a time on each row. It counts how far each visit or person got, compares groups, and flags data problems that would skew the answer.
- **Where to test first.** It uses your own traffic to work out how long a test on each step would take.
- **A/B test.** Load one row per person, or type in totals. You get one call: ship it, don't ship, keep testing, or fix the split first.
- **Tracking plan.** It compares your events with a standard online shop plan, lists what's missing, and exports it.
- **Summary.** One page you can print or paste into an email.

## What it found

**In 2.7 million events from an online store** ([Retailrocket](https://www.kaggle.com/datasets/retailrocket/ecommerce-dataset), 2015):

- 2.09% of visits that view a product add one to the cart, and 29.2% of those buy.
- Test the product page before the checkout. A 10% better rate at either step is worth the same, about 55 orders a week. The product page test would take 1.7 weeks to confirm it and the cart test 4.2.
- Carts are bought quickly or not at all. Of the 19,003 carted products that were later bought, 85% were bought within 30 minutes and 97% within a day.

**In an email test on 64,000 shoppers** ([Hillstrom](https://blog.minethatdata.com/2008/03/minethatdata-e-mail-analytics-and-data.html), 2008): the men's email raised purchases from 0.57% to 1.25%. [Read the write-up](docs/experiment-readout.md).

These are two different companies. I didn't run either one.

## How the call is made

1. If the groups aren't the sizes an even split would give (chi-square, p under 0.001), stop there.
2. Compare each version with the control. Yes/no metrics use a two-proportion z-test and averages use Welch's t-test. With several versions, each has to clear a stricter bar (Bonferroni).
3. Ship only if the whole 95% range is above zero, the best case reaches the smallest lift you said was worth it, and no other metric got clearly worse.
4. If the range includes both no change and a worthwhile win, keep testing.

## How it's checked

- The funnel is also written in SQL ([`sql/`](sql)) and run in DuckDB on all 2.7 million rows. Every step and visit group total matches the app.
- Test ranges and p-values match SciPy and statsmodels ([`scripts/reference.py`](scripts/reference.py)).
- `npm test` runs 18 tests. There's nothing to install.

## Limits

- It expects an even split. If you planned 90/10, the split check will wrongly fail.
- It gives a fixed-length answer. Checking every day and stopping at the first win will fool it.
- Counting by visit treats one person's visits as unrelated. For planning a test, count by person.
- The "ship" rule doesn't know your costs or profit margin.
- Files up to about 400 MB. The 94 MB example file takes a few seconds.

## Run it

```
npm start    # then open http://localhost:8000
npm test
```

Code is MIT. The example totals have [their own terms](data/README.md). Fonts are Sansita and Asap, under the SIL Open Font License.
