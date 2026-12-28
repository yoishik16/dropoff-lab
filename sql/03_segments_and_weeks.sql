-- The same funnel by how many times the person had been before.
select
  case when visit_number = 1 then 'First visit' when visit_number < 6 then 'Visits 2 to 5' else 'Visit 6 or later' end as visit_group,
  count(viewed) as viewed, count(carted) as added_to_cart, count(bought) as bought
from visits where viewed is not null
group by 1 order by 2 desc;

-- And by week, starting Monday (UTC).
select date_trunc('week', epoch_ms(started)) as week,
  count(viewed) as viewed, count(carted) as added_to_cart, count(bought) as bought
from visits where viewed is not null
group by 1 order by 1;
