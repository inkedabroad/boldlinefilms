import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { handleStories, type Applicant, type StoriesStore } from '../../src/server/stories-core';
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
      mailer, notifyTo: env.MAIL_NOTIFY_TO || env.MAIL_REPLY_TO || env.SMTP_USER || '', webhookSecret: env.RESEND_WEBHOOK_SECRET ?? '',
    });
  } catch (error) {
    console.error('stories', error);
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};

export const config: Config = { path: ['/api/stories', '/api/stories/*'] };
