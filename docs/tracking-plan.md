# Tracking plan and data dictionary

Written for the example store. The app builds the same plan for your own file and exports it as CSV.

## What the file has

| Column | Meaning |
|---|---|
| `timestamp` | When it happened, in milliseconds since 1970, UTC |
| `visitorid` | A browser or device, not a confirmed person |
| `event` | `view`, `addtocart` or `transaction` |
| `itemid` | The product |
| `transactionid` | The order. Only filled in for `transaction` |

## What it's missing

Names follow [Google Analytics 4's recommended events](https://developers.google.com/analytics/devguides/collection/ga4/reference/events), except `experiment_viewed`, which is mine.

| Event | Fires when | Send with it | Question it answers |
|---|---|---|---|
| `begin_checkout` | The first checkout page opens | cart_value, item_count | Do people leave the cart, or leave checkout? |
| `add_shipping_info` | A delivery option is chosen | shipping_tier, shipping_cost | Does the delivery cost put people off? |
| `add_payment_info` | Payment details are accepted | payment_type | Is payment failing? |
| `search` | Someone searches the site | search_term, results_count | Can people find things? |
| `view_item_list` | A category or results page shows products | item_list_name, items | Which lists lead to product views? |
| `remove_from_cart` | An item is taken out | item_id, quantity | What do people change their mind about? |
| `refund` | An order is refunded | transaction_id, value | Which sales don't stick? |
| `experiment_viewed` | Someone first sees a tested page | experiment_id, variant | Who was really in the test? |

**Fix first: `begin_checkout`.** Seven in ten visits with a cart don't buy, and today nothing shows where they stop.

## How numbers are defined

| Number | Definition | In the example |
|---|---|---|
| Visit | One visitor's events with no gap longer than 30 minutes | 1,761,675 |
| View to cart | Visits with a cart at or after the first view, out of visits with a view | 2.09% |
| Cart to purchase | Visits with a purchase at or after that cart, out of those carts | 29.2% |
| Overall conversion | Visits that did all three in order, out of visits with a view | 0.61% |

## Checks to run every week

- Rows with no person, event or readable time: should be 0.
- Exact copies: under 1% of rows. The example has 460 in 2.76 million.
- Purchases with no cart before them in the same visit: 25% in the example. Some people added to the cart on an earlier visit, so watch for a jump, not for zero.
- Days with none of a step's event. That usually means the tracking broke.
