# Which email should go out?

**Send the men's email to everyone.** It more than doubled the share of customers who bought in the next two weeks.

## The test

64,000 customers who had bought in the last year were split at random into three even groups: a men's clothing email, a women's clothing email, or no email. Results were tracked for two weeks. The data is Kevin Hillstrom's public [MineThatData challenge](https://blog.minethatdata.com/2008/03/minethatdata-e-mail-analytics-and-data.html) from 2008. I analyzed this test. I didn't run it.

## Result

| | No email | Men's email | Women's email |
|---|---|---|---|
| Customers | 21,306 | 21,307 | 21,387 |
| Bought | 0.57% | **1.25%** | 0.88% |
| Change | | +0.68 points (0.47 to 0.89) | +0.31 points (0.13 to 0.50) |
| Visited the site | 10.6% | 18.3% | 15.1% |
| Spend per customer | $0.65 | $1.42 | $1.08 |
| Change in spend | | +$0.77 ($0.44 to $1.10) | +$0.42 ($0.13 to $0.72) |

Ranges are 95% intervals, widened because two emails are compared with the same group.

- **The split is sound.** Group sizes match an even split (p = 0.90).
- **The men's email beat the women's email** head to head on purchases, 1.25% to 0.88% (p = 0.0002).
- **Nothing else got worse.** Visits and spend rose with purchases.

## Before sending it to everyone

- The $0.77 is revenue, not profit. It has to cover the cost of goods and of sending the email.
- Unsubscribes and complaints weren't recorded. I'd want them as a guardrail next time.
- Two weeks doesn't show whether people bought sooner instead of buying more.
- Among customers who had never bought menswear, the two emails did about the same (1.09% and 1.03%). That's a reason to test picking the email by past purchases. It isn't a finding.
