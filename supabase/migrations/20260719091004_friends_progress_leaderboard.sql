-- Persistent friends progression leaderboard. Only the caller and accepted
-- friends are returned; private progression for unrelated users stays hidden.

create or replace function public.get_friends_progress_leaderboard()
returns table (
  rank bigint,
  user_id uuid,
  username text,
  level integer,
  total_xp integer,
  current_streak integer,
  is_current_user boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;

  return query
  with visible_users as (
    select auth.uid() as user_id
    union
    select case
      when friendship.user_id_low = auth.uid() then friendship.user_id_high
      else friendship.user_id_low
    end
    from public.friendships friendship
    where friendship.user_id_low = auth.uid()
       or friendship.user_id_high = auth.uid()
  ), progression as (
    select
      visible.user_id,
      profile.username,
      coalesce(progress.level, 1)::integer as level,
      coalesce(progress.total_xp, 0)::integer as total_xp,
      coalesce(progress.current_streak, 0)::integer as current_streak
    from visible_users visible
    join public.profiles profile on profile.id = visible.user_id
    left join public.user_progress progress on progress.user_id = visible.user_id
  )
  select
    dense_rank() over (order by progression.level desc, progression.total_xp desc),
    progression.user_id,
    progression.username,
    progression.level,
    progression.total_xp,
    progression.current_streak,
    progression.user_id = auth.uid()
  from progression
  order by progression.level desc, progression.total_xp desc, lower(progression.username), progression.user_id;
end;
$$;

revoke all on function public.get_friends_progress_leaderboard() from public, anon;
grant execute on function public.get_friends_progress_leaderboard() to authenticated;
