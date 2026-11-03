-- ============ Roles & profiles ============
create type public.app_role as enum ('super_admin', 'headteacher', 'bursar', 'teacher');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.has_any_role(_user_id uuid, _roles public.app_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = any(_roles))
$$;

create policy "Users read own roles; super admins read all" on public.user_roles
  for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'super_admin'));

create policy "Read own profile; leaders read all" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.has_any_role(auth.uid(), array['super_admin','headteacher','bursar']::public.app_role[]));
create policy "Update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

-- ============ Terms ============
create table public.terms (
  id uuid primary key default gen_random_uuid(),
  academic_year int not null,
  term_no int not null check (term_no between 1 and 3),
  start_date date not null,
  end_date date not null,
  is_current boolean not null default false,
  unique (academic_year, term_no)
);
grant select, insert, update, delete on public.terms to authenticated;
grant all on public.terms to service_role;
alter table public.terms enable row level security;
create policy "Staff read terms" on public.terms for select to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher','bursar','teacher']::public.app_role[]));
create policy "Leaders manage terms" on public.terms for all to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]))
  with check (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));

-- ============ Staff ============
create table public.staff (
  id uuid primary key default gen_random_uuid(),
  staff_no text not null unique,
  first_name text not null,
  last_name text not null,
  title text not null default '',
  gender text not null default 'F' check (gender in ('M','F')),
  position text not null default 'Teacher',
  subjects text[] not null default '{}',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  contract_status text not null default 'permanent' check (contract_status in ('permanent','contract','probation','ended')),
  employed_on date,
  user_id uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.staff to authenticated;
grant all on public.staff to service_role;
alter table public.staff enable row level security;
create policy "Leaders read staff; staff read own" on public.staff for select to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]) or user_id = auth.uid());
create policy "Leaders manage staff" on public.staff for all to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]))
  with check (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));
create trigger staff_touch before update on public.staff for each row execute function public.touch_updated_at();

-- ============ Classes ============
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  grade int not null check (grade between 8 and 12),
  stream text not null default 'A',
  class_teacher_id uuid references public.staff(id) on delete set null
);
grant select, insert, update, delete on public.classes to authenticated;
grant all on public.classes to service_role;
alter table public.classes enable row level security;
create policy "Staff read classes" on public.classes for select to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher','bursar','teacher']::public.app_role[]));
create policy "Leaders manage classes" on public.classes for all to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]))
  with check (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));

create or replace function public.is_class_teacher(_user_id uuid, _class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.classes c join public.staff s on s.id = c.class_teacher_id
    where c.id = _class_id and s.user_id = _user_id
  )
$$;

-- ============ Students ============
create sequence public.student_no_seq start 1;
create table public.students (
  id uuid primary key default gen_random_uuid(),
  student_no text not null unique default ('RA' || lpad(nextval('public.student_no_seq')::text, 5, '0')),
  first_name text not null,
  last_name text not null,
  gender text not null default 'F' check (gender in ('M','F')),
  date_of_birth date,
  class_id uuid references public.classes(id) on delete set null,
  guardian_name text not null default '',
  guardian_phone text not null default '',
  address text not null default '',
  photo_path text,
  status text not null default 'active' check (status in ('active','suspended','transferred','graduated','withdrawn')),
  enrolled_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index students_class_idx on public.students(class_id);
grant select, insert, update, delete on public.students to authenticated;
grant usage, select on sequence public.student_no_seq to authenticated;
grant all on public.students to service_role;
alter table public.students enable row level security;
create policy "Read students by role" on public.students for select to authenticated
  using (
    public.has_any_role(auth.uid(), array['super_admin','headteacher','bursar']::public.app_role[])
    or (public.has_role(auth.uid(), 'teacher') and public.is_class_teacher(auth.uid(), class_id))
  );
create policy "Leaders manage students" on public.students for all to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]))
  with check (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));
create trigger students_touch before update on public.students for each row execute function public.touch_updated_at();

-- ============ Attendance ============
create table public.student_attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  date date not null,
  status text not null check (status in ('present','absent','late','excused')),
  note text not null default '',
  marked_by uuid,
  created_at timestamptz not null default now(),
  unique (student_id, date)
);
create index student_attendance_date_idx on public.student_attendance(date, class_id);
grant select, insert, update, delete on public.student_attendance to authenticated;
grant all on public.student_attendance to service_role;
alter table public.student_attendance enable row level security;
create policy "Read student attendance by role" on public.student_attendance for select to authenticated
  using (
    public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[])
    or (public.has_role(auth.uid(), 'teacher') and public.is_class_teacher(auth.uid(), class_id))
  );
create policy "Leaders manage student attendance" on public.student_attendance for all to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]))
  with check (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));

create table public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present','absent','late','leave')),
  note text not null default '',
  marked_by uuid,
  created_at timestamptz not null default now(),
  unique (staff_id, date)
);
create index staff_attendance_date_idx on public.staff_attendance(date);
grant select, insert, update, delete on public.staff_attendance to authenticated;
grant all on public.staff_attendance to service_role;
alter table public.staff_attendance enable row level security;
create policy "Leaders manage staff attendance" on public.staff_attendance for all to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]))
  with check (public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));

-- ============ Fees ============
create table public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  term_id uuid not null references public.terms(id) on delete cascade,
  grade int not null check (grade between 8 and 12),
  item text not null default 'Tuition',
  amount numeric(12,2) not null check (amount >= 0),
  unique (term_id, grade, item)
);
grant select, insert, update, delete on public.fee_structures to authenticated;
grant all on public.fee_structures to service_role;
alter table public.fee_structures enable row level security;
create policy "Finance readers read fee structures" on public.fee_structures for select to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher','bursar']::public.app_role[]));
create policy "Finance managers manage fee structures" on public.fee_structures for all to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','bursar']::public.app_role[]))
  with check (public.has_any_role(auth.uid(), array['super_admin','bursar']::public.app_role[]));

create sequence public.receipt_seq start 1;
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique default ('RCT-' || lpad(nextval('public.receipt_seq')::text, 6, '0')),
  student_id uuid not null references public.students(id) on delete restrict,
  term_id uuid not null references public.terms(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  method text not null check (method in ('cash','mobile_money','bank')),
  reference text not null default '',
  paid_on date not null default current_date,
  received_by uuid,
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index payments_student_idx on public.payments(student_id, term_id);
grant select, insert, update, delete on public.payments to authenticated;
grant usage, select on sequence public.receipt_seq to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "Finance readers read payments" on public.payments for select to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','headteacher','bursar']::public.app_role[]));
create policy "Finance managers manage payments" on public.payments for all to authenticated
  using (public.has_any_role(auth.uid(), array['super_admin','bursar']::public.app_role[]))
  with check (public.has_any_role(auth.uid(), array['super_admin','bursar']::public.app_role[]));

-- ============ Reporting views (respect RLS of underlying tables) ============
create view public.student_term_balances with (security_invoker = true) as
select x.*, (x.amount_due - x.amount_paid) as balance from (
  select s.id as student_id, s.student_no, s.first_name, s.last_name, s.status,
         s.class_id, c.name as class_name, c.grade,
         s.guardian_name, s.guardian_phone,
         t.id as term_id, t.academic_year, t.term_no,
         coalesce((select sum(f.amount) from public.fee_structures f where f.term_id = t.id and f.grade = c.grade), 0)::numeric(12,2) as amount_due,
         coalesce((select sum(p.amount) from public.payments p where p.student_id = s.id and p.term_id = t.id), 0)::numeric(12,2) as amount_paid
  from public.students s
  join public.classes c on c.id = s.class_id
  cross join public.terms t
  where s.status = 'active'
) x;
grant select on public.student_term_balances to authenticated;

create view public.attendance_daily with (security_invoker = true) as
select date, class_id,
       count(*) filter (where status in ('present','late'))::int as present,
       count(*) filter (where status = 'absent')::int as absent,
       count(*)::int as total
from public.student_attendance group by date, class_id;
grant select on public.attendance_daily to authenticated;

create view public.payments_monthly with (security_invoker = true) as
select date_trunc('month', paid_on)::date as month, term_id, method,
       sum(amount)::numeric(14,2) as total, count(*)::int as payments
from public.payments group by 1, 2, 3;
grant select on public.payments_monthly to authenticated;

create or replace function public.absence_report(_from date, _to date)
returns table (student_id uuid, absent int, late int, excused int, days int)
language sql stable set search_path = public as $$
  select a.student_id,
         count(*) filter (where a.status = 'absent')::int,
         count(*) filter (where a.status = 'late')::int,
         count(*) filter (where a.status = 'excused')::int,
         count(*)::int
  from public.student_attendance a
  where a.date between _from and _to
  group by a.student_id
$$;
grant execute on function public.absence_report(date, date) to authenticated;

-- ============ Audit log ============
create table public.audit_log (
  id bigserial primary key,
  user_id uuid,
  user_email text,
  table_name text not null,
  record_id text,
  action text not null,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log(created_at desc);
grant select on public.audit_log to authenticated;
grant all on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "Super admins read audit log" on public.audit_log for select to authenticated
  using (public.has_role(auth.uid(), 'super_admin'));

create or replace function public.log_audit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_log (user_id, user_email, table_name, record_id, action, old_data, new_data)
  values (
    auth.uid(),
    (select email from public.profiles where id = auth.uid()),
    tg_table_name,
    coalesce(rec->>'id', rec->>'user_id'),
    tg_op,
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end
  );
  return null;
end $$;

-- ============ Student photos storage ============
create policy "Staff view student photos" on storage.objects for select to authenticated
  using (bucket_id = 'student-photos' and public.has_any_role(auth.uid(), array['super_admin','headteacher','bursar','teacher']::public.app_role[]));
create policy "Leaders upload student photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'student-photos' and public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));
create policy "Leaders update student photos" on storage.objects for update to authenticated
  using (bucket_id = 'student-photos' and public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));
create policy "Leaders delete student photos" on storage.objects for delete to authenticated
  using (bucket_id = 'student-photos' and public.has_any_role(auth.uid(), array['super_admin','headteacher']::public.app_role[]));

-- ============ Sample data ============
insert into public.terms (academic_year, term_no, start_date, end_date, is_current) values
  (2026, 1, '2026-01-12', '2026-04-10', false),
  (2026, 2, '2026-05-04', '2026-08-07', false),
  (2026, 3, '2026-09-01', '2026-12-04', true);

insert into public.staff (staff_no, title, first_name, last_name, gender, position, subjects, phone, email, address, contract_status, employed_on) values
  ('ST001','Dr.','Grace','Mwale','F','Headteacher','{English}','+260 97 2214508','g.mwale@ranchdale.ac.zm','Plot 14, Ranchdale, Lusaka','permanent','2015-01-05'),
  ('ST002','Mr.','Joseph','Banda','M','Deputy Headteacher','{Mathematics}','+260 96 5531902','j.banda@ranchdale.ac.zm','House 7, Obama, Lusaka','permanent','2016-01-11'),
  ('ST003','Mrs.','Mirriam','Phiri','F','Bursar','{}','+260 97 7742115','m.phiri@ranchdale.ac.zm','Kabulonga, Lusaka','permanent','2017-03-01'),
  ('ST004','Ms.','Chipo','Zulu','F','Administrative Officer','{}','+260 95 3318840','c.zulu@ranchdale.ac.zm','Roma, Lusaka','contract','2022-02-14'),
  ('ST005','Mr.','Kelvin','Mulenga','M','Teacher','{Mathematics,Physics}','+260 97 4410276','k.mulenga@ranchdale.ac.zm','Chelston, Lusaka','permanent','2018-01-08'),
  ('ST006','Mrs.','Natasha','Tembo','F','Teacher','{English,"Literature in English"}','+260 96 1187344','n.tembo@ranchdale.ac.zm','Northmead, Lusaka','permanent','2019-01-07'),
  ('ST007','Mr.','Bwalya','Chanda','M','Teacher','{Biology,Chemistry}','+260 97 8823019','b.chanda@ranchdale.ac.zm','Woodlands, Lusaka','permanent','2018-05-02'),
  ('ST008','Ms.','Thandiwe','Lungu','F','Teacher','{"Civic Education",History}','+260 77 2056613','t.lungu@ranchdale.ac.zm','Avondale, Lusaka','contract','2023-01-09'),
  ('ST009','Mr.','Mutale','Musonda','M','Teacher','{Geography,"Religious Education"}','+260 96 6634187','m.musonda@ranchdale.ac.zm','Mtendere, Lusaka','permanent','2020-01-13'),
  ('ST010','Mrs.','Inonge','Lubinda','F','Teacher','{Commerce,"Principles of Accounts"}','+260 97 5509921','i.lubinda@ranchdale.ac.zm','Kalingalinga, Lusaka','permanent','2019-09-02'),
  ('ST011','Mr.','Patrick','Sakala','M','Teacher','{"Computer Studies",Mathematics}','+260 76 4471850','p.sakala@ranchdale.ac.zm','Chainama, Lusaka','probation','2026-05-04'),
  ('ST012','Mrs.','Bupe','Kabwe','F','Teacher','{French,English}','+260 97 3390472','b.kabwe@ranchdale.ac.zm','Ibex Hill, Lusaka','contract','2021-01-11'),
  ('ST013','Mr.','Chisanga','Daka','M','Teacher','{"Physical Education",Biology}','+260 95 7712604','c.daka@ranchdale.ac.zm','Obama, Lusaka','permanent','2017-01-09'),
  ('ST014','Ms.','Mapalo','Nyirenda','F','Teacher','{"Art and Design","Home Economics"}','+260 96 2245781','m.nyirenda@ranchdale.ac.zm','Ranchdale, Lusaka','contract','2024-01-08'),
  ('ST015','Mr.','Emmanuel','Ngoma','M','Teacher','{Chemistry,Physics}','+260 97 6618035','e.ngoma@ranchdale.ac.zm','Libala, Lusaka','permanent','2020-09-01'),
  ('ST016','Mrs.','Luyando','Mweemba','F','Teacher','{"Religious Education",Cinyanja}','+260 77 8807142','l.mweemba@ranchdale.ac.zm','Kabwata, Lusaka','probation','2026-01-12'),
  ('ST017','Mr.','Moses','Mbewe','M','Security Officer','{}','+260 96 9054418','','Garden Compound, Lusaka','contract','2021-06-01');

insert into public.classes (name, grade, stream, class_teacher_id)
select v.name, v.grade, v.stream, (select id from public.staff where staff_no = v.teacher)
from (values
  ('8A',8,'A','ST005'),('8B',8,'B','ST006'),('9A',9,'A','ST007'),('9B',9,'B','ST008'),
  ('10A',10,'A','ST009'),('10B',10,'B','ST010'),('11A',11,'A','ST011'),('11B',11,'B','ST012'),
  ('12A',12,'A','ST013'),('12B',12,'B','ST014')
) as v(name, grade, stream, teacher);

do $$
declare
  boys text[] := array['Mwila','Chanda','Bwalya','Mulenga','Kabwe','Musonda','Chilufya','Mutale','Lubinda','Mubanga','Chisanga','Kalaba','Nkandu','Kangwa','Mumba','Joseph','Daniel','Brian','Emmanuel','Kelvin','Mapalo','Lweendo','Chimuka','Hachinyama'];
  girls text[] := array['Natasha','Mwansa','Chileshe','Thandiwe','Mutinta','Namakau','Luyando','Chipo','Taonga','Inonge','Mirriam','Bupe','Chabala','Nchimunya','Precious','Grace','Esther','Ruth','Memory','Towela','Mulenga','Kasonde','Natasha','Monde'];
  surnames text[] := array['Banda','Phiri','Mwale','Zulu','Tembo','Lungu','Mulenga','Chanda','Bwalya','Mumba','Sakala','Daka','Ngoma','Mwanza','Kabwe','Chirwa','Nyirenda','Musonda','Kapata','Simukonda','Hamoonga','Mweemba','Siame','Chileshe','Kunda','Mbewe','Muleya','Malama','Sinkala','Katongo'];
  guardians_m text[] := array['Mr. Peter','Mr. Charles','Mr. Moses','Mr. Felix','Mr. Davies','Mr. George','Mr. Victor','Mr. Stephen'];
  guardians_f text[] := array['Mrs. Agnes','Mrs. Beatrice','Mrs. Dorothy','Mrs. Febby','Mrs. Loveness','Mrs. Martha','Mrs. Rhoda','Mrs. Violet'];
  areas text[] := array['Ranchdale','Obama','Kabulonga','Roma','Chelston','Kalingalinga','Mtendere','Woodlands','Northmead','Avondale','Chainama','Ibex Hill'];
  prefixes text[] := array['97','96','95','77','76'];
  cls record;
  j int;
  n int := 0;
  sname text;
  g text;
begin
  for cls in select id, grade, name from public.classes order by grade, stream loop
    for j in 1..8 loop
      n := n + 1;
      g := case when n % 2 = 0 then 'F' else 'M' end;
      sname := surnames[((n * 11) % array_length(surnames, 1)) + 1];
      insert into public.students (student_no, first_name, last_name, gender, date_of_birth, class_id,
        guardian_name, guardian_phone, address, status, enrolled_on)
      values (
        'RA' || lpad(n::text, 5, '0'),
        case when g = 'M' then boys[((n * 7) % array_length(boys, 1)) + 1] else girls[((n * 5) % array_length(girls, 1)) + 1] end,
        sname,
        g,
        (date '2026-01-01' - make_interval(years => cls.grade + 5) + ((n * 37) % 330) * interval '1 day')::date,
        cls.id,
        case when n % 3 = 0 then guardians_m[(n % 8) + 1] else guardians_f[(n % 8) + 1] end || ' ' || sname,
        '+260 ' || prefixes[(n % 5) + 1] || ' ' || lpad(((n * 7919 + 1234567) % 10000000)::text, 7, '0'),
        'House ' || ((n * 13) % 120 + 1) || ', ' || areas[(n % 12) + 1] || ', Lusaka',
        case when n = 17 then 'suspended' when n = 44 then 'transferred' else 'active' end,
        make_date(2026 - (cls.grade - 8), 1, 12)
      );
    end loop;
  end loop;
  perform setval('public.student_no_seq', n);
end $$;

insert into public.fee_structures (term_id, grade, item, amount)
select t.id, g.grade, i.item,
  case i.item
    when 'Tuition' then case when g.grade <= 9 then 4800 when g.grade <= 11 then 5200 else 5600 end
    when 'Development fund' then 350
    else 150
  end
from public.terms t
cross join (values (8),(9),(10),(11),(12)) as g(grade)
cross join (values ('Tuition'),('Development fund'),('Sports and clubs')) as i(item);

-- Payments: terms 1 and 2 mostly cleared in two instalments; term 3 partly paid.
do $$
declare
  s record;
  t record;
  due numeric;
  h int;
  m text;
  first_amt numeric;
  second_amt numeric;
  pay_ref text;
begin
  for t in select * from public.terms order by term_no loop
    for s in
      select st.id, st.student_no, c.grade from public.students st join public.classes c on c.id = st.class_id
      where st.status = 'active' order by st.student_no
    loop
      h := abs(hashtext(s.student_no || '-' || t.term_no)) % 100;
      select sum(amount) into due from public.fee_structures where term_id = t.id and grade = s.grade;
      m := case when h % 5 in (0,1) then 'cash' when h % 5 in (2,3) then 'mobile_money' else 'bank' end;
      if t.term_no < 3 then
        first_amt := round(due * 0.6);
        second_amt := case when h >= 94 then round(due * 0.2) else due - first_amt end;
      else
        if h < 40 then first_amt := round(due * 0.6); second_amt := due - first_amt;
        elsif h < 70 then first_amt := round(due * 0.6); second_amt := 0;
        elsif h < 88 then first_amt := round(due * 0.3); second_amt := 0;
        else first_amt := 0; second_amt := 0;
        end if;
      end if;
      pay_ref := case m when 'mobile_money' then (case when h % 2 = 0 then 'MTN MoMo ' else 'Airtel Money ' end) || lpad((h * 98731 % 1000000000)::text, 10, '0')
                        when 'bank' then 'Zanaco deposit ' || lpad((h * 4517 % 1000000)::text, 6, '0')
                        else '' end;
      if first_amt > 0 then
        insert into public.payments (student_id, term_id, amount, method, reference, paid_on)
        values (s.id, t.id, first_amt, m, pay_ref, t.start_date + (h % 18));
      end if;
      if second_amt > 0 then
        insert into public.payments (student_id, term_id, amount, method, reference, paid_on)
        values (s.id, t.id, second_amt, m, pay_ref, least(t.start_date + 32 + (h % 24), current_date));
      end if;
    end loop;
  end loop;
end $$;

-- Attendance for term 3 school days up to today.
insert into public.student_attendance (student_id, class_id, date, status)
select st.id, st.class_id, d::date,
  case
    when st.student_no in ('RA00005','RA00023','RA00038','RA00061') then
      case when abs(hashtext(st.student_no || d::text)) % 100 < 28 then 'absent' else 'present' end
    else
      case
        when abs(hashtext(st.student_no || d::text)) % 100 < 4 then 'absent'
        when abs(hashtext(st.student_no || d::text)) % 100 < 8 then 'late'
        when abs(hashtext(st.student_no || d::text)) % 100 < 9 then 'excused'
        else 'present'
      end
  end
from public.students st
cross join generate_series(date '2026-09-01', current_date, interval '1 day') as d
where st.status = 'active' and extract(isodow from d) < 6;

insert into public.staff_attendance (staff_id, date, status)
select sf.id, d::date,
  case
    when abs(hashtext(sf.staff_no || d::text)) % 100 < 3 then 'absent'
    when abs(hashtext(sf.staff_no || d::text)) % 100 < 5 then 'leave'
    when abs(hashtext(sf.staff_no || d::text)) % 100 < 9 then 'late'
    else 'present'
  end
from public.staff sf
cross join generate_series(date '2026-09-01', current_date, interval '1 day') as d
where sf.contract_status <> 'ended' and extract(isodow from d) < 6;

-- Audit triggers (added after sample data so it is not logged)
create trigger audit_students after insert or update or delete on public.students for each row execute function public.log_audit();
create trigger audit_staff after insert or update or delete on public.staff for each row execute function public.log_audit();
create trigger audit_classes after insert or update or delete on public.classes for each row execute function public.log_audit();
create trigger audit_terms after insert or update or delete on public.terms for each row execute function public.log_audit();
create trigger audit_fee_structures after insert or update or delete on public.fee_structures for each row execute function public.log_audit();
create trigger audit_payments after insert or update or delete on public.payments for each row execute function public.log_audit();
create trigger audit_user_roles after insert or update or delete on public.user_roles for each row execute function public.log_audit();