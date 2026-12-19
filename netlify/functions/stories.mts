import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { handleStories, type Applicant, type StoriesStore, type Writer } from '../../src/server/stories-core';
import { resendMailer, sendgridMailer, smtpMailer } from '../../src/server/casting';

// One blob per application, so two people applying at the same moment never overwrite each other.
function blobStore(): StoriesStore {
  const store = getStore({ name: 'stories', consistency: 'strong' });
  return {
    get: async (id) => ((await store.get(`app/${id}`, { type: 'json' })) as Applicant | null) ?? null,
    put: async (applicant) => { await store.setJSON(`app/${applicant.id}`, applicant); },
    remove: async (id) => { await store.delete(`app/${id}`); },
    list: async () => {
      const { blobs } = await store.list({ prefix: 'app/' });
      const all = await Promise.all(blobs.map((blob) => store.get(blob.key, { type: 'json' }) as Promise<Applicant | null>));
      return all.filter((applicant): applicant is Applicant => Boolean(applicant));
    },
    getPhoto: async (id) => (await store.get(`photo/${id}`, { type: 'arrayBuffer' })) ?? null,
    setPhoto: async (id, bytes) => { await store.set(`photo/${id}`, bytes); },
    deletePhoto: async (id) => { await store.delete(`photo/${id}`); },
    hit: async (key) => {
      const count = Number((await store.get(key, { type: 'text' })) ?? 0) + 1;
      await store.set(key, String(count));
      return count;
    },
    getDoc: async (key) => ((await store.get(`doc/${key}`, { type: 'json' })) ?? null) as any,
    putDoc: async (key, value) => { await store.setJSON(`doc/${key}`, value); },
    delDoc: async (key) => { await store.delete(`doc/${key}`); },
    listDocs: async (prefix) => {
      const { blobs } = await store.list({ prefix: `doc/${prefix}` });
      return (await Promise.all(blobs.map((blob) => store.get(blob.key, { type: 'json' })))).filter(Boolean) as any[];
    },
  };
}

/** Write it for me: Claude drafts a casting email in Dakota's voice from his short note. Needs ANTHROPIC_API_KEY. */
function claudeWriter(): Writer | undefined {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return undefined;
  return async (input) => {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5',
        max_tokens: 2000,
        system: [
          'You draft emails for Dakota Weik, a tattoo ethnographer and filmmaker, to people who applied to his series Tattooed Humans, filmed sit down conversations about the stories behind tattoos.',
          'Write in his voice: warm, plain, direct and personal, like the example email you are given. Say what his note asks for and nothing he did not ask for. Invent no dates, places, plans or promises beyond his note and the facts given.',
          'Use positive, direct sentences. Never use dashes or hyphens of any kind.',
          'Open with "Hi" and their first name. Close with "Dakota" on one line and "Inked Abroad | Tattooed Humans" on the next.',
          'If the note mentions a link for choosing times, put [Availability Link] on its own line; for confirming a meeting, [Confirm Meeting Link]; for photographs, [Photo Link].',
          'Reply with only JSON: {"subject": "...", "body": "..."}. Keep the subject short.',
        ].join(' '),
        messages: [{ role: 'user', content: JSON.stringify(input) }],
      }),
    });
    if (!res.ok) throw new Error(`Claude answered ${res.status}`);
    const data = await res.json();
    const text: string = data?.content?.find((c: any) => c.type === 'text')?.text ?? '';
    const parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    return { subject: String(parsed.subject ?? ''), body: String(parsed.body ?? '') };
  };
}

export default async (req: Request) => {
  try {
    const env = process.env;
    // Email goes out through Dakota's own mailbox when SMTP is set, or through Resend if that is set instead.
    const from = env.MAIL_FROM || env.SMTP_USER || '';
    const mailer = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS
      ? smtpMailer({ host: env.SMTP_HOST, port: Number(env.SMTP_PORT) || 465, user: env.SMTP_USER, pass: env.SMTP_PASS, from, replyTo: env.MAIL_REPLY_TO ?? '' })
      : env.SENDGRID_API_KEY && env.MAIL_FROM ? sendgridMailer(env.SENDGRID_API_KEY, env.MAIL_FROM, env.MAIL_REPLY_TO ?? '')
      : env.RESEND_API_KEY && env.MAIL_FROM ? resendMailer(env.RESEND_API_KEY, env.MAIL_FROM, env.MAIL_REPLY_TO ?? '') : null;
    return await handleStories(req, blobStore(), env.HQ_PASSWORD ?? '', {
      mailer, notifyTo: env.MAIL_NOTIFY_TO || env.MAIL_REPLY_TO || env.SMTP_USER || '', webhookSecret: env.RESEND_WEBHOOK_SECRET ?? '', writer: claudeWriter(),
    });
  } catch (error) {
    console.error('stories', error);
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};

export const config: Config = { path: ['/api/stories', '/api/stories/*'] };
