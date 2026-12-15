-- SPEC 10: cuentas reales (Supabase Auth), perfiles con nombre de jugador único
-- y puntuaciones ligadas a la cuenta.

-- Un perfil por cuenta. `username` se guarda ya en mayúsculas.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique check (username ~ '^[A-Z0-9_]{3,10}$'),
  created_at timestamptz not null default now()
);

alter table public.scores
  add column user_id uuid references auth.users (id) on delete set null;

-- Permisos: solo lo necesario.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to anon, authenticated;
-- Sin `created_at`: lo pone la base. No hay update ni delete: el nombre no cambia en este spec.
grant insert (id, username) on table public.profiles to authenticated;

alter table public.profiles enable row level security;

create policy "Cualquiera puede leer los perfiles"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Cada cuenta crea su propio perfil"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

-- `scores`: ahora también se puede enviar `user_id`, que debe ser el de la sesión.
revoke insert on table public.scores from anon, authenticated;
grant insert (game_id, player_name, score, user_id) on table public.scores to anon, authenticated;

drop policy "Cualquiera puede guardar una puntuación" on public.scores;

create policy "Guardar una puntuación como invitado o con la propia cuenta"
  on public.scores for insert
  to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

-- Alta de cuenta: crea el perfil si el registro por email envía `player_name`.
-- El login social no lo envía y no crea nada (el jugador elige nombre en /auth/nombre).
-- Un nombre inválido o repetido hace fallar el alta.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen text := new.raw_user_meta_data ->> 'player_name';
begin
  if chosen is not null then
    insert into public.profiles (id, username)
    values (new.id, upper(btrim(chosen)));
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Identidad de la puntuación:
--  · con `user_id`: exige perfil y sobrescribe `player_name` con el nombre del perfil;
--  · sin `user_id`: rechaza los nombres reservados por un perfil registrado.
create function public.check_score_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
begin
  if new.user_id is not null then
    select p.username into profile_name
      from public.profiles p
     where p.id = new.user_id;

    if profile_name is null then
      raise exception 'perfil_requerido';
    end if;

    new.player_name := profile_name;
  elsif exists (
    select 1 from public.profiles p
     where p.username = upper(btrim(new.player_name))
  ) then
    raise exception 'nombre_reservado';
  end if;

  return new;
end;
$$;

create trigger scores_check_identity
  before insert on public.scores
  for each row execute function public.check_score_identity();

-- Las funciones de trigger no se llaman por la API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.check_score_identity() from public, anon, authenticated;
