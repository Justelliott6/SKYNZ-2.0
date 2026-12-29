// The existing timestamp columns represent database-local time. Use that
// same calendar for all buckets, including days without page views.
export const creatorPages = `
  SELECT p.*, stats.total_views, stats.week_views
    FROM pages AS p
    CROSS JOIN LATERAL (
      SELECT coalesce(sum(visitor_count),0)::bigint AS total_views,
             coalesce(sum(visitor_count) FILTER (
               WHERE created_at >= CURRENT_DATE - 6 AND created_at < CURRENT_DATE + 1
             ),0)::bigint AS week_views
        FROM analytics
       WHERE page_id = p.id AND creator_id = p.creator_id AND event_type = 'page_view'
    ) AS stats
   WHERE p.creator_id = $1 ORDER BY p.created_at DESC`;

export const creatorStats = `
  WITH owned AS (SELECT id FROM pages WHERE id=$1 AND creator_id=$2),
  views AS (
    SELECT created_at::date AS day, sum(visitor_count)::bigint AS count
      FROM analytics WHERE page_id=$1 AND creator_id=$2 AND event_type='page_view'
     GROUP BY created_at::date
  )
  SELECT coalesce((SELECT sum(count) FROM views),0) AS total,
         coalesce(sum(v.count),0) AS week,
         json_agg(json_build_object('day', to_char(d.day,'YYYY-MM-DD'),
                 'views',coalesce(v.count,0)) ORDER BY d.day) AS days
    FROM owned CROSS JOIN (SELECT CURRENT_DATE - n AS day FROM generate_series(0,6) AS n) d
    LEFT JOIN views v ON v.day = d.day
   GROUP BY owned.id`;
