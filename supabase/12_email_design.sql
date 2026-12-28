-- The design of every email the portal sends: a card on a light background, with the portal's blue and logo.
-- Run in the SQL Editor after 05, 09 and 11 (running it again is safe). Running 05 or 09 again brings the
-- plain design back: run this file once more after them. The texts of the emails stay in those files.
-- Email programs ignore modern CSS, so the layout uses tables with the style on each element.
begin;

create or replace function private.send_mail(p_to text, p_subject text, p_lines text[], p_label text, p_url text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  address text := (select decrypted_secret from vault.decrypted_secrets where name = 'mail_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'mail_secret');
  font constant text := 'font-family:''Segoe UI'',Tahoma,Arial,sans-serif;';
  content text;
begin
  if address is null or secret is null or coalesce(p_to, '') = '' then return; end if;

  -- The first line is the greeting.
  select string_agg('<p style="margin:0 0 14px;' || font
      || case when n = 1 then 'font-size:16px;font-weight:bold;color:#172033' else 'font-size:15px;color:#475569' end
      || ';line-height:1.9;text-align:center">' || replace(private.html(line), E'\n', '<br>') || '</p>', '' order by n)
    into content
    from unnest(p_lines) with ordinality as l (line, n);

  if p_url is not null then
    content := content
      || '<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:24px auto 10px"><tr>'
      || '<td align="center" bgcolor="#103B9B" style="border-radius:10px"><a href="' || private.html(p_url)
      || '" style="display:inline-block;padding:14px 34px;' || font
      || 'font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:10px">'
      || private.html(p_label) || '</a></td></tr></table>';
  end if;

  perform net.http_post(
    url := address,
    body := jsonb_build_object(
      'secret', secret,
      'sender', 'بوابة التدريب الميداني',
      'to', p_to,
      'subject', p_subject,
      'html',
        '<div dir="rtl" style="margin:0;padding:0;background-color:#EAF0FA">'
        -- Shown next to the subject in the list of emails, not inside the email.
        || '<div style="display:none;max-height:0;overflow:hidden;font-size:1px;color:#EAF0FA">'
        || private.html(coalesce(p_lines[2], '')) || '</div>'
        || '<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#EAF0FA" style="background-color:#EAF0FA">'
        || '<tr><td align="center" style="padding:36px 12px">'
        || '<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:560px;background-color:#ffffff;border:1px solid #D9E3F3;border-radius:16px;overflow:hidden">'
        || '<tr><td align="center" bgcolor="#103B9B" style="background-color:#103B9B;padding:30px 24px 26px">'
        || '<img src="https://ftp-sandy.vercel.app/email-logo.png" width="76" height="76" alt="" style="display:block;margin:0 auto 12px;border:0">'
        || '<div style="' || font || 'font-size:21px;font-weight:bold;line-height:1.5;color:#ffffff;text-align:center">بوابة التدريب الميداني</div>'
        || '<div style="' || font || 'font-size:13px;line-height:1.7;color:#D5E0F7;text-align:center">كلية الدراسات المتوسطة - جامعة الأزهر</div>'
        || '</td></tr>'
        || '<tr><td align="center" style="padding:32px 28px 26px">'
        || '<h1 style="margin:0 0 20px;' || font || 'font-size:21px;line-height:1.6;color:#103B9B;text-align:center">'
        || private.html(p_subject) || '</h1>' || content || '</td></tr>'
        || '<tr><td align="center" bgcolor="#F5F8FD" style="background-color:#F5F8FD;border-top:1px solid #E3EAF6;padding:16px 24px;'
        || font || 'font-size:12px;line-height:1.8;color:#64748B;text-align:center">'
        || 'هذه رسالة تلقائية من بوابة التدريب الميداني.</td></tr>'
        || '</table></td></tr></table></div>'),
    timeout_milliseconds := 30000);
end $$;

create or replace function private.send_mail(p_to text, p_subject text, p_lines text[]) returns void
language sql security definer set search_path = '' as $$
  select private.send_mail(p_to, p_subject, p_lines, null, null)
$$;

revoke all on function private.send_mail(text, text, text[], text, text), private.send_mail(text, text, text[])
  from public, anon, authenticated;

commit;
