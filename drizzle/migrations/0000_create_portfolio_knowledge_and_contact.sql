create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  original_filename text not null,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes integer not null,
  language text not null default 'auto',
  status text not null default 'uploaded',
  extracted_text text,
  metadata jsonb not null default '{}'::jsonb,
  chunk_count integer not null default 0,
  error_message text,
  uploaded_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.knowledge_documents to authenticated;
grant all on public.knowledge_documents to service_role;
alter table public.knowledge_documents enable row level security;
create policy "Admins manage knowledge documents" on public.knowledge_documents for all to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.knowledge_documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  page_start integer,
  page_end integer,
  source_location text,
  language text not null,
  embedding jsonb not null,
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);
grant select, insert, update, delete on public.knowledge_chunks to authenticated;
grant all on public.knowledge_chunks to service_role;
alter table public.knowledge_chunks enable row level security;
create policy "Admins manage knowledge chunks" on public.knowledge_chunks for all to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create index knowledge_chunks_document_idx on public.knowledge_chunks(document_id, chunk_index);
create index knowledge_documents_status_idx on public.knowledge_documents(status, created_at desc);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  language text not null default 'en',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "Visitors can submit contact messages" on public.contact_messages for insert to anon, authenticated with check (char_length(name) between 2 and 100 and char_length(subject) between 2 and 150 and char_length(message) between 10 and 5000 and language in ('en','am','om','ar'));
create policy "Admins can read contact messages" on public.contact_messages for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update contact messages" on public.contact_messages for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete contact messages" on public.contact_messages for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));