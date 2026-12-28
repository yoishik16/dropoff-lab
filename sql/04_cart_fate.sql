-- For each shopper and product added to a cart: was that product ever bought, and how soon?
with carts as (
  select visitorid, itemid, min(ts) as carted from events where event = 'addtocart' group by all
),
purchases as (
  select c.visitorid, c.itemid, c.carted, min(e.ts) as bought
  from carts c
  left join events e on e.visitorid = c.visitorid and e.itemid = c.itemid
    and e.event = 'transaction' and e.ts >= c.carted
  group by all
)
select
  count(*) as carted_products,
  count(bought) as later_bought,
  count(*) filter (where bought - carted <= 30 * 60000) as within_30_minutes,
  count(*) filter (where bought - carted <= 86400000) as within_a_day,
  count(*) filter (where bought - carted <= 7 * 86400000::bigint) as within_a_week
from purchases;
