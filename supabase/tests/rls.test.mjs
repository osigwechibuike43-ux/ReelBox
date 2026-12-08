// Verifies the migration and its Row Level Security rules in an embedded Postgres (PGlite).
// Run: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
const db = new PGlite()
const stub = `
create role anon; create role authenticated; create role service_role;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema public, auth, storage to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
grant all on storage.objects to anon, authenticated;
`
await db.exec(stub)
const sql = fs.readFileSync(new URL('../migrations/20261207000000_reelbox_init.sql', import.meta.url), 'utf8')
await db.exec(sql)
console.log('migration applied OK')
await db.exec(sql) // idempotency
console.log('re-run (idempotent) OK')
const u1 = '11111111-1111-1111-1111-111111111111', u2 = '22222222-2222-2222-2222-222222222222'
await db.exec(`insert into auth.users values ('${u1}','a@x.com','{"full_name":"Ada"}'), ('${u2}','b@x.com','{}');
`)
console.log('profiles auto-created:', (await db.query('select id, display_name, role from rb_profiles order by id')).rows)
const as = async (uid, q) => { await db.exec(`reset role; select set_config('request.jwt.sub', '${uid}', false); set role authenticated;`); try { return await db.query(q) } finally { await db.exec('reset role') } }
const expectFail = async (label, uid, q) => { try { await as(uid, q); console.log('FAIL (should be denied):', label) } catch (e) { console.log('denied as expected:', label, '-', e.message.split('\n')[0]) } }
await expectFail('user escalates own role', u1, `update rb_profiles set role='admin' where id='${u1}'`)
await as(u1, `insert into rb_watchlist (user_id, media_type, tmdb_id, title) values ('${u1}','movie',550,'Fight Club')`)
await expectFail('insert watchlist for another user', u1, `insert into rb_watchlist (user_id, media_type, tmdb_id, title) values ('${u2}','movie',1,'x')`)
console.log('u2 sees u1 watchlist rows:', (await as(u2, 'select * from rb_watchlist')).rows.length)
await expectFail('non-admin creates video', u1, `insert into rb_videos (slug,title,storage_path,license_note) values ('a','A','a/x.mp4','own it')`)
await expectFail('bad rating', u1, `insert into rb_reviews (user_id, media_type, tmdb_id, title, rating) values ('${u1}','movie',1,'X',11)`)
await as(u1, `insert into rb_reviews (user_id, media_type, tmdb_id, title, rating, body) values ('${u1}','movie',1,'X',9,'great')`)
console.log('review visible to u2:', (await as(u2, 'select rating from rb_reviews')).rows)
await db.exec(`update rb_profiles set role='admin' where id='${u2}'`)
await as(u2, `insert into rb_videos (slug,title,storage_path,license_note,is_published) values ('draft-one','Draft','d/x.mp4','own it',false)`)
console.log('draft visible to admin:', (await as(u2, 'select slug from rb_videos')).rows.length, '| to user:', (await as(u1, 'select slug from rb_videos')).rows.length)
await as(u1, `select rb_increment_view((select id from rb_videos limit 1))`)
await as(u1, `update rb_profiles set display_name='Ada Lovelace' where id='${u1}'`)
console.log('user can edit own display name:', (await db.query(`select display_name from rb_profiles where id='${u1}'`)).rows[0].display_name)
console.log('user cannot edit other profile (rows changed):', (await as(u1, `update rb_profiles set display_name='hacked' where id='${u2}' returning id`)).rows.length)
await expectFail('non-admin uploads to rb-videos bucket', u1, `insert into storage.objects (bucket_id, name) values ('rb-videos','x/y.mp4')`)
console.log('admin deletes others review:', (await as(u2, `delete from rb_reviews where user_id='${u1}' returning id`)).rows.length === 1)
