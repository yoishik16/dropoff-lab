-- One row per visit with the time it reached each step.
-- A cart only counts at or after the first view, and a purchase only at or after that cart.
create or replace table visits as
with bounds as (
  select visitorid, visit_number, min(ts) as started,
    min(ts) filter (where event = 'view') as viewed
  from events group by all
),
carts as (
  select b.*, min(e.ts) as carted
  from bounds b
  left join events e on e.visitorid = b.visitorid and e.visit_number = b.visit_number
    and e.event = 'addtocart' and e.ts >= b.viewed
  group by all
)
select c.*, min(e.ts) as bought
from carts c
left join events e on e.visitorid = c.visitorid and e.visit_number = c.visit_number
  and e.event = 'transaction' and e.ts >= c.carted
group by all;

select
  count(*) as visits,
  count(viewed) as viewed,
  count(carted) as added_to_cart,
  count(bought) as bought,
  round(100.0 * count(carted) / count(viewed), 2) as view_to_cart_pct,
  round(100.0 * count(bought) / count(carted), 2) as cart_to_purchase_pct,
  round(median((carted - viewed) / 60000.0), 2) as minutes_to_cart,
  round(median((bought - carted) / 60000.0), 2) as minutes_to_purchase
from visits;
