-- Remove exact copies, then start a new visit after 30 quiet minutes.
-- Expects a table raw_events(timestamp, visitorid, event, itemid, transactionid), time in milliseconds.
create or replace table events as
with unique_rows as (
  select distinct timestamp as ts, visitorid, event, itemid, transactionid
  from raw_events
),
gaps as (
  select *,
    case when ts - lag(ts) over (partition by visitorid order by ts) <= 30 * 60 * 1000 then 0 else 1 end as starts_visit
  from unique_rows
)
select ts, visitorid, event, itemid, transactionid,
  sum(starts_visit) over (partition by visitorid order by ts rows unbounded preceding) as visit_number
from gaps;
