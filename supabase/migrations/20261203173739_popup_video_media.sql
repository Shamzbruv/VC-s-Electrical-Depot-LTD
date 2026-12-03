begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('staff-popup-videos', 'staff-popup-videos', false, 20971520, array['video/mp4', 'video/webm'])
on conflict (id) do nothing;

create function public.vcs_can_manage_popup_video() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.vcs_can(auth.uid(), 'website');
$$;

revoke all on function public.vcs_can_manage_popup_video() from public, anon, authenticated;
grant execute on function public.vcs_can_manage_popup_video() to authenticated;

create policy "Website editors can upload pop-up videos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'staff-popup-videos'
  and public.vcs_can_manage_popup_video()
  and name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}-[a-z0-9-]{1,70}\.(mp4|webm)$'
);

create policy "Website editors can view draft pop-up videos"
on storage.objects for select to authenticated
using (bucket_id = 'staff-popup-videos' and public.vcs_can_manage_popup_video());

create policy "Visitors can play published pop-up videos"
on storage.objects for select to anon, authenticated
using (bucket_id = 'staff-popup-videos' and public.vcs_media_is_live(name));

create function public.vcs_popup_video_library(p_query text default '', p_offset integer default 0)
returns table (name text, created_at timestamptz)
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not public.vcs_can_manage_popup_video() then
    raise exception 'Website permission required.';
  end if;
  return query
    select o.name, o.created_at from storage.objects o
    where o.bucket_id = 'staff-popup-videos'
      and (coalesce(p_query, '') = '' or strpos(substr(o.name, 38), left(lower(p_query), 70)) > 0)
    order by o.created_at desc, o.name
    limit 9 offset greatest(0, least(coalesce(p_offset, 0), 10000));
end;
$$;

revoke all on function public.vcs_popup_video_library(text, integer) from public, anon, authenticated;
grant execute on function public.vcs_popup_video_library(text, integer) to authenticated;

commit;
