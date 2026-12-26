-- Who may do what. Any line that behaves wrongly stops the run.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');

create function public.must_fail(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then return; end;
  raise exception 'should have been refused: %', q;
end $$;
create function public.changes(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; end $$;
create function public.check_that(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'failed: %', what; end if; end $$;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into lb_profiles (id, name) values (auth.uid(), 'Jed');
insert into lb_saves (user_id, data, updated_at) values (auth.uid(), '{"coins":1200}', '2000-01-01');
select check_that((select updated_at > now() - interval '1 minute' from lb_saves), 'the server sets the save time');
select must_fail($$insert into lb_profiles (id, name) values ('00000000-0000-0000-0000-00000000000b', 'Other')$$);
select must_fail($$insert into lb_saves (user_id, data) values ('00000000-0000-0000-0000-00000000000b', '{}')$$);
select must_fail($$update lb_profiles set name = 'ab'$$);
select must_fail($$update lb_profiles set name = 'way too long a name'$$);
select must_fail($$update lb_profiles set name = '<img src=x>'$$);
select must_fail($$update lb_profiles set name = ' Jed '$$);
select must_fail($$update lb_profiles set name = 'Player'$$);
select must_fail($$update lb_saves set data = '[1]'$$);
select must_fail($$delete from lb_saves$$);

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select must_fail($$insert into lb_profiles (id, name) values (auth.uid(), 'JED')$$);
insert into lb_profiles (id, name) values (auth.uid(), 'Khimz PH');
select check_that((select count(*) = 2 from lb_profiles), 'players can read names');
select check_that((select count(*) = 0 from lb_saves), 'another player''s save is invisible');
select check_that(changes($$update lb_saves set data = '{"coins":0}'$$) = 0, 'another player''s save cannot be changed');
select check_that(changes($$update lb_profiles set name = 'Stolen' where name = 'Jed'$$) = 0, 'another player''s name cannot be changed');

reset role;
set role anon;
select must_fail($$select * from lb_profiles$$);
select must_fail($$select * from lb_saves$$);
reset role;
\echo database rules passed
