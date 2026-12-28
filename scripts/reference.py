"""Writes test/reference.json: the same tests run by SciPy and statsmodels, for the JavaScript to match.

pip install scipy statsmodels, then: python scripts/reference.py
"""
import json
from pathlib import Path

import numpy as np
from scipy import stats
from statsmodels.stats.proportion import confint_proportions_2indep, test_proportions_2indep
from statsmodels.stats.weightstats import CompareMeans, DescrStatsW

out = {"rates": [], "means": [], "splits": []}
for x1, n1, x2, n2, alpha in [(122, 21306, 267, 21307, 0.025), (50, 1000, 65, 1000, 0.05), (12, 80, 25, 90, 0.05), (400, 5000, 380, 5000, 0.01)]:
    lo, hi = confint_proportions_2indep(x2, n2, x1, n1, method="wald", compare="diff", alpha=alpha)
    p = test_proportions_2indep(x2, n2, x1, n1, method="wald", compare="diff").pvalue
    out["rates"].append({"x1": x1, "n1": n1, "x2": x2, "n2": n2, "alpha": alpha, "lo": lo, "hi": hi, "p": p})

rng = np.random.default_rng(7)
for n1, n2, shift in [(8, 11, 1.0), (60, 45, 0.4), (3000, 2500, 0.05)]:
    a, b = rng.gamma(2, 2, n1), rng.gamma(2, 2, n2) + shift
    test = stats.ttest_ind(b, a, equal_var=False)
    lo, hi = CompareMeans(DescrStatsW(b), DescrStatsW(a)).tconfint_diff(usevar="unequal")
    cell = lambda v: {"n": len(v), "sum": float(v.sum()), "ss": float((v**2).sum())}
    out["means"].append({"a": cell(a), "b": cell(b), "lo": lo, "hi": hi, "p": test.pvalue})

for counts in [[21307, 21306, 21387], [5000, 5300], [100, 90, 130, 80]]:
    out["splits"].append({"counts": counts, "p": stats.chisquare(counts).pvalue})

path = Path(__file__).parent.parent / "test" / "reference.json"
path.write_text(json.dumps(out, indent=1, default=float) + "\n")
