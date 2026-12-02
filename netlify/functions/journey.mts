import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { handleJourney, type Entry, type JourneyStore } from '../../src/server/journey-core';

// Photos and the entry list live in Netlify Blobs, which needs no extra account or keys.
function blobStore(): JourneyStore {
  const store = getStore({ name: 'journey', consistency: 'strong' });
  return {
    getIndex: async () => ((await store.get('index', { type: 'json' })) as Entry[] | null) ?? [],
    setIndex: async (entries) => { await store.setJSON('index', entries); },
    getPhoto: async (id) => (await store.get(`photo/${id}`, { type: 'arrayBuffer' })) ?? null,
    setPhoto: async (id, bytes) => { await store.set(`photo/${id}`, bytes); },
    deletePhoto: async (id) => { await store.delete(`photo/${id}`); },
  };
}

export default async (req: Request) => {
  try {
    return await handleJourney(req, blobStore(), process.env.HQ_PASSWORD ?? '');
  } catch (error) {
    console.error('journey', error);
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};

export const config: Config = { path: ['/api/journey', '/api/journey/*'] };
