/**
 * The Tattooed Humans casting center: saved email templates, filling them in for one person,
 * the email provider and the check on delivery reports. Copy for the templates comes from
 * the brief Dakota sent on December 17, 2026. Templates he has not written yet start blank.
 */

export type TemplateKind = 'ack' | 'destination' | 'photos' | 'invite' | 'confirm' | 'reschedule' | 'cancel' | 'personal';
export interface Template { subject: string; body: string }
export const SIGNATURE = 'Dakota\nInked Abroad | Tattooed Humans';

export const TEMPLATE_ORDER: [TemplateKind, string][] = [
  ['ack', 'Submission acknowledgement'], ['destination', 'Destination announcement'], ['photos', 'Photograph request'],
  ['invite', 'Filming invitation'], ['confirm', 'Meeting confirmation'], ['reschedule', 'Meeting rescheduling'], ['cancel', 'Cancellation'],
];

export const DEFAULT_TEMPLATES: Record<Exclude<TemplateKind, 'personal'>, Template> = {
  ack: {
    subject: 'Thank you for your interest',
    body: `Hi [First Name],

Thank you for your interest in my new series, Tattooed Humans.

I’m really looking forward to hearing more about your story. The purpose of this series is to travel the world, meet people from all walks of life and discover the stories we carry through tattooing.

I’ve received your submission, and if you’ve opted in to location updates, I’ll be in touch when I’m planning to film in your area.

I hope our paths cross somewhere along the way.

${SIGNATURE}`,
  },
  destination: {
    subject: 'I’m coming to your city',
    body: `Hi [First Name],

I’m excited to let you know that I’ll be bringing Tattooed Humans to [City] from [Start Date] to [End Date].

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

I’ve had the opportunity to read your submission, and I’d love to have you join me for Tattooed Humans.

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

I’m excited to confirm that we’ll be meeting for Tattooed Humans!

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
/** A plain letter: paragraphs, line breaks and tappable links, nothing else. */
export function letterHtml(text: string): string {
  const paragraphs = text.trim().split(/\n{2,}/).map((block) =>
    `<p style="margin:0 0 16px">${escapeHtml(block).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" style="color:#8B2A22">$1</a>').replace(/\n/g, '<br>')}</p>`);
  return `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.55;color:#2A2420;max-width:560px">${paragraphs.join('')}</div>`;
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
