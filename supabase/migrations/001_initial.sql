-- Run in Supabase SQL editor once. The web app uses server-mediated storage.
create extension if not exists vector with schema extensions;

create table public.memberships (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('admin','analyst','viewer')),
 approved boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.memberships enable row level security;
create policy membership_self_read on public.memberships for select to authenticated using(user_id=(select auth.uid()));
-- Membership creation/approval is service-role / SQL administrator only.
create function public.limit_approved_members() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(817301);
 if new.approved and (select count(*) from public.memberships where approved and user_id<>new.user_id)>=2 then
  raise exception 'This workspace permits two approved accounts';
 end if;
 return new;
end;$$;
create trigger two_approved_users before insert or update on public.memberships for each row execute function public.limit_approved_members();

create table public.workspace_state (
 id integer primary key check(id=1),
 payload jsonb not null default '{}'::jsonb,
 revision bigint not null default 0,
 updated_at timestamptz not null default now()
);
alter table public.workspace_state enable row level security;
-- Deliberately NO anon/authenticated policies. The complete state contains private metadata.
revoke all on public.workspace_state from anon,authenticated;
grant all on public.workspace_state to service_role;
insert into public.workspace_state(id) values(1) on conflict do nothing;

create function public.touch_workspace() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now();return new;end;$$;
create trigger workspace_updated before update on public.workspace_state for each row execute function public.touch_workspace();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('documents','documents',false,4194304,array['application/octet-stream']) on conflict(id) do nothing;
-- Storage has no public/user policies. Authenticated server downloads enforce owner/team rules.

-- Relational expansion schema: reserved for high-volume ingestion, not used by v0.1 repository.
create table public.intelligence (
 id uuid primary key default gen_random_uuid(),source_id text not null,canonical_url text not null unique,
 title text not null,summary text not null default '',category text not null,
 country text,agency text,published_at timestamptz,deadline timestamptz,
 content_hash text not null,collected_at timestamptz not null default now(),
 metadata jsonb not null default '{}',embedding extensions.vector(1536)
);
create table public.record_versions (
 id bigint generated always as identity primary key,
 record_id uuid references public.intelligence(id) on delete cascade,
 content_hash text not null,content jsonb not null,observed_at timestamptz not null default now(),
 unique(record_id,content_hash)
);
alter table public.intelligence enable row level security;
alter table public.record_versions enable row level security;
create policy intelligence_approved_read on public.intelligence for select to authenticated using(exists(select 1 from public.memberships m where m.user_id=(select auth.uid()) and m.approved));
create policy versions_approved_read on public.record_versions for select to authenticated using(exists(select 1 from public.memberships m where m.user_id=(select auth.uid()) and m.approved));
create index intelligence_deadline on public.intelligence(deadline) where deadline is not null;
create index intelligence_search on public.intelligence using gin(to_tsvector('simple',title||' '||summary));
