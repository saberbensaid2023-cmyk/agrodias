insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('worker-documents', 'worker-documents', false, 10485760, array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "workers upload own private documents" on storage.objects for insert to authenticated
with check (bucket_id='worker-documents' and (storage.foldername(name))[1]=(select auth.uid()::text));
create policy "workers read own private documents" on storage.objects for select to authenticated
using (bucket_id='worker-documents' and (storage.foldername(name))[1]=(select auth.uid()::text));
create policy "workers update own private documents" on storage.objects for update to authenticated
using (bucket_id='worker-documents' and (storage.foldername(name))[1]=(select auth.uid()::text))
with check (bucket_id='worker-documents' and (storage.foldername(name))[1]=(select auth.uid()::text));
create policy "workers delete own private documents" on storage.objects for delete to authenticated
using (bucket_id='worker-documents' and (storage.foldername(name))[1]=(select auth.uid()::text));
