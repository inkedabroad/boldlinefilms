import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { handleStories, type Applicant, type StoriesStore } from '../../src/server/stories-core';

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
  };
}

export default async (req: Request) => {
  try {
    return await handleStories(req, blobStore(), process.env.HQ_PASSWORD ?? '');
  } catch (error) {
    console.error('stories', error);
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};

export const config: Config = { path: ['/api/stories', '/api/stories/*'] };
