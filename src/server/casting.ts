/**
 * The Tattooed People casting center: saved email templates, filling them in for one person,
 * the email provider and the check on delivery reports. Copy for the templates comes from
 * the brief Dakota sent on December 17, 2026. Templates he has not written yet start blank.
 */

export type TemplateKind = 'ack' | 'destination' | 'photos' | 'invite' | 'confirm' | 'reschedule' | 'cancel' | 'personal';
export interface Template { subject: string; body: string }
export const SIGNATURE = 'Dakota\nInked Abroad | Tattooed People';
const OLD_SIGNATURE = 'Dakota\nInked Abroad | Tattooed Humans';
/** Templates Dakota saved before the rename carry the old name; they read with the new one. */
export const renamed = (t: Template): Template => ({ subject: t.subject.replace(/Tattooed Humans/g, 'Tattooed People'), body: t.body.replace(/Tattooed Humans/g, 'Tattooed People') });

export const TEMPLATE_ORDER: [TemplateKind, string][] = [
  ['ack', 'Submission acknowledgement'], ['destination', 'Destination announcement'], ['photos', 'Photograph request'],
  ['invite', 'Filming invitation'], ['confirm', 'Meeting confirmation'], ['reschedule', 'Meeting rescheduling'], ['cancel', 'Cancellation'],
];

export const DEFAULT_TEMPLATES: Record<Exclude<TemplateKind, 'personal'>, Template> = {
  ack: {
    subject: 'Thank you for your interest',
    body: `Hi [First Name],

Thank you for your interest in my new series, Tattooed People.

I’m really looking forward to hearing more about your story. The purpose of this series is to travel the world, meet people from all walks of life and discover the stories we carry through tattooing.

I’ve received your submission, and if you’ve opted in to location updates, I’ll be in touch when I’m planning to film in your area.

I hope our paths cross somewhere along the way.

${SIGNATURE}`,
  },
  destination: {
    subject: 'I’m coming to your city',
    body: `Hi [First Name],

I’m excited to let you know that I’ll be bringing Tattooed People to [City] from [Start Date] to [End Date].

I’m currently organizing the people I’ll be meeting and the stories we’ll be sharing during my time there.

If you’re still interested in participating, please let me know your availability using the link below.

[Confirm Availability Link]

I’m looking forward to potentially meeting you and hearing your story.

${SIGNATURE}`,
  },
  photos: {
    subject: 'Photographs of your tattoo',
    body: `Hi [First Name],

Thank you for sharing your tattoo story. I’d love to see the tattoo. Could you send me a few photographs through this private link?

[Photo Link]

The link works for 14 days.

${SIGNATURE}`,
  },
  invite: {
    subject: 'You’ve been selected',
    body: `Hi [First Name],

I’ve had the opportunity to read your submission, and I’d love to have you join me for Tattooed People.

I’ll be in [City] from [Start Date] to [End Date], and I’d love to arrange a time for us to sit down, have a conversation and hear the story behind your tattoo.

Nothing needs to be rehearsed or prepared. I simply want to meet you, hear your story and capture a genuine conversation.

Please let me know which times work best for you using the link below.

[Availability Link]

Looking forward to meeting you!

${SIGNATURE}`,
  },
  confirm: {
    subject: 'Meeting confirmation',
    body: `Hi [First Name],

I’m excited to confirm that we’ll be meeting for Tattooed People!

Here are our meeting details:

Date: [Date]
Time: [Time and Time Zone]
Location: [Meeting Location]
Address: [Address]
Estimated duration: [Duration]

[Additional Instructions]

Please come as yourself. There’s no need to prepare anything or rehearse your story.

If anything changes or you have any questions, simply reply to this email.

Please confirm our meeting using the link below.

[Confirm Meeting Link]

See you soon!

${SIGNATURE}`,
  },
  // Dakota has not written these two yet. Sending stays blocked until he does.
  reschedule: { subject: '', body: '' },
  cancel: { subject: '', body: '' },
};
export const PERSONAL: Template = { subject: '', body: `Hi [First Name],\n\n\n\n${SIGNATURE}` };

/** Placeholders a line may hold alone; when the value is empty the whole line goes. */
const OPTIONAL = new Set(['Additional Instructions']);
export const PLACEHOLDER = /\[([A-Za-z][A-Za-z ]{0,38})\]/g;

/** Replaces every placeholder that has a value. Anything without a value stays in brackets so it can be caught. */
export function fill(text: string, values: Record<string, string | undefined>): string {
  const lines = text.split('\n').filter((line) => {
    const only = line.trim().match(/^\[([A-Za-z ]+)\]$/);
    return !(only && OPTIONAL.has(only[1]) && !values[only[1]]);
  });
  return lines.join('\n').replace(PLACEHOLDER, (whole, name: string) => (values[name] ? values[name]! : whole)).replace(/\n{3,}/g, '\n\n');
}
export const unresolved = (text: string) => [...new Set([...text.matchAll(PLACEHOLDER)].map((m) => m[1]))];

export const longDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '';
export const clockTime = (time: string) => {
  if (!/^\d{2}:\d{2}$/.test(time)) return '';
  const [h, m] = time.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export interface Outgoing { to: string; subject: string; text: string; html: string; headers?: Record<string, string> }
export type SendResult = { ok: true; id: string } | { ok: false; error: string };
export interface Mailer { send(mail: Outgoing): Promise<SendResult> }

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const linkify = (html: string) => html.replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" style="color:#8B2A22;text-decoration:underline">$1</a>');
const paragraphs = (text: string, style: string) =>
  text.trim().split(/\n{2,}/).filter(Boolean).map((block) => `<p style="${style}">${linkify(escapeHtml(block)).replace(/\n/g, '<br>')}</p>`).join('');

/**
 * The written letter: paper, the Inked Abroad logo, the message in a book face and Dakota's signature.
 * Images load from the site (origin). Without an origin it falls back to a plain letter.
 */
export function letterHtml(text: string, origin = ''): string {
  if (!origin) return `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.55;color:#2A2420;max-width:560px">${paragraphs(text, 'margin:0 0 16px')}</div>`;
  // The typed sign off becomes the handwritten signature; anything after it (a stop link) goes small at the foot.
  // Templates saved before the rename still sign off as Tattooed Humans; both are recognised.
  const sign = text.lastIndexOf(SIGNATURE) >= 0 ? SIGNATURE : OLD_SIGNATURE;
  const at = text.lastIndexOf(sign);
  const body = at >= 0 ? text.slice(0, at) : text;
  const after = at >= 0 ? text.slice(at + sign.length) : '';
  const ink = '#2A2420', paper = '#F7F2EA', page = '#EAE1D3';
  const p = `margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.65;color:${ink}`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;padding:0;background:${page}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${page}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:${paper};border:1px solid ${ink}">
<tr><td style="padding:6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${ink}">
<tr><td align="center" style="padding:34px 28px 10px"><img src="${origin}/email/inked-abroad-logo.png" width="230" alt="Inked Abroad" style="display:block;width:230px;max-width:70%;height:auto;border:0"></td></tr>
<tr><td align="center" style="padding:14px 28px 0"><img src="${origin}/email/tattooed-people.png" width="140" alt="Tattooed People." style="display:block;width:140px;max-width:45%;height:auto;border:0"></td></tr>
<tr><td style="padding:22px 40px 0"><div style="border-top:2px solid ${ink};border-bottom:1px solid ${ink};height:3px;line-height:3px;font-size:0">&nbsp;</div></td></tr>
<tr><td style="padding:30px 40px 4px">${paragraphs(body, p)}</td></tr>
${at >= 0 ? `<tr><td style="padding:0 40px 6px"><img src="${origin}/email/signature.png" width="150" alt="Dakota" style="display:block;width:150px;height:auto;border:0"></td></tr>
<tr><td style="padding:0 40px 34px;font-family:Georgia,serif;font-size:15px;line-height:1.5;color:${ink}"><strong style="font-weight:700">Dakota Weik</strong><br><span style="color:#5C4F45">Inked Abroad | Tattooed People</span></td></tr>` : ''}
<tr><td style="padding:0 40px"><div style="border-top:1px solid ${ink};height:1px;line-height:1px;font-size:0">&nbsp;</div></td></tr>
<tr><td align="center" style="padding:16px 40px 26px;font-family:Georgia,serif;font-size:12px;line-height:1.6;color:#5C4F45">${after.trim() ? paragraphs(after, 'margin:0 0 6px;font-size:12px;color:#5C4F45') : ''}<a href="https://inkedabroadfilm.com" style="color:#5C4F45;text-decoration:none;letter-spacing:2px;text-transform:uppercase">inkedabroadfilm.com</a></td></tr>
</table></td></tr></table>
</td></tr></table></body></html>`;
}

/** Resend. A message counts as sent only when Resend accepts it and returns its id. */
export function resendMailer(apiKey: string, from: string, replyTo: string): Mailer {
  return {
    async send(mail) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
          body: JSON.stringify({ from, to: [mail.to], reply_to: replyTo || undefined, subject: mail.subject, text: mail.text, html: mail.html, headers: mail.headers }),
        });
        const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
        if (res.ok && data.id) return { ok: true, id: data.id };
        return { ok: false, error: data.message || `The email service refused it (${res.status}).` };
      } catch {
        return { ok: false, error: 'The email service could not be reached.' };
      }
    },
  };
}

const b64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
/** Checks that a delivery report really came from Resend (Svix signing). */
export async function verifyWebhook(secret: string, headers: Headers, body: string, now = Date.now()): Promise<boolean> {
  const id = headers.get('svix-id') || '', stamp = headers.get('svix-timestamp') || '', sigs = headers.get('svix-signature') || '';
  if (!secret || !id || !stamp || !sigs) return false;
  if (Math.abs(now / 1000 - Number(stamp)) > 300) return false;
  let raw: Uint8Array;
  try { raw = Uint8Array.from(atob(secret.replace(/^whsec_/, '')), (c) => c.charCodeAt(0)); } catch { return false; }
  const key = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = b64(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${stamp}.${body}`)));
  return sigs.split(' ').some((part) => {
    const sig = part.split(',')[1] || '';
    if (sig.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  });
}

/**
 * Sends through Dakota's own email account (Gmail, Outlook, IONOS or any mailbox with SMTP).
 * Emails leave from his real address and a copy lands in his Sent folder when the provider keeps one.
 */
export function smtpMailer(opts: { host: string; port: number; user: string; pass: string; from: string; replyTo: string }): Mailer {
  return {
    async send(mail) {
      try {
        const nodemailer = (await import('nodemailer')).default;
        const transport = nodemailer.createTransport({ host: opts.host, port: opts.port, secure: opts.port === 465, auth: { user: opts.user, pass: opts.pass } });
        const info = await transport.sendMail({ from: opts.from, to: mail.to, replyTo: opts.replyTo || undefined, subject: mail.subject, text: mail.text, html: mail.html, headers: mail.headers });
        if (info.accepted?.length) return { ok: true, id: String(info.messageId || Date.now()).replace(/[^A-Za-z0-9.@_-]/g, '') };
        return { ok: false, error: 'Your mail server did not accept it.' };
      } catch (error) {
        const code = (error as { code?: string }).code;
        return { ok: false, error: code === 'EAUTH' ? 'Your email password was refused. Check SMTP_PASS in Netlify.' : 'Your mail server could not be reached.' };
      }
    },
  };
}

/** SendGrid, the service already connected to the Halls of Ink. Sent only when SendGrid accepts it (202). */
export function sendgridMailer(apiKey: string, from: string, replyTo: string): Mailer {
  const parse = (value: string) => { const m = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/); return m ? { name: m[1] || undefined, email: m[2] } : { email: value.trim() }; };
  return {
    async send(mail) {
      try {
        const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: mail.to }] }], from: parse(from), reply_to: replyTo ? parse(replyTo) : undefined,
            subject: mail.subject, content: [{ type: 'text/plain', value: mail.text }, { type: 'text/html', value: mail.html }],
            headers: mail.headers && Object.keys(mail.headers).length ? mail.headers : undefined,
          }),
        });
        if (res.status === 202) return { ok: true, id: (res.headers.get('x-message-id') || String(Date.now())).replace(/[^A-Za-z0-9._-]/g, '') };
        const data = (await res.json().catch(() => ({}))) as { errors?: { message?: string }[] };
        return { ok: false, error: data.errors?.[0]?.message || `SendGrid refused it (${res.status}).` };
      } catch {
        return { ok: false, error: 'SendGrid could not be reached.' };
      }
    },
  };
}
