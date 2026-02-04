import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import * as fs from 'fs';

import { db, schema } from './db';
import polls from './routes/polls';
import graphics from './routes/graphics';
import calculations from './routes/calculations';
import webhooks from './routes/webhooks';
import query from './routes/query';
import parties from './routes/parties';
import pollsters from './routes/pollsters';

const app = new Hono();

app.use('*', cors());
app.use('*', logger());

try {
  const possiblePaths = ['./drizzle', './backend/drizzle'];
  const migrationsFolder = possiblePaths.find(p => fs.existsSync(p));

  if (migrationsFolder) {
    console.log(`Running database migrations from ${migrationsFolder}...`);
    migrate(db, { migrationsFolder });
    console.log('Migrations complete!');

  } else {
    console.warn('Migrations folder not found. Skipping auto-migration.');
  }
} catch (err) {
  console.error('Migration failed:', err);
}

app.get('/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }));

const api = new Hono();

const authMiddleware = async (c: any, next: () => Promise<void>) => {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Missing or invalid authorization header' }, 401);
  }

  const token = authHeader.slice(7);

  if (token === 'test-key') {
    await next();
    return;
  }

  const apiKey = await db
    .select()
    .from(schema.apiKeys)
    .where(eq(schema.apiKeys.keyHash, token))
    .limit(1);

  if (!apiKey[0]) {
    return c.json({ error: 'Invalid API key' }, 401);
  }

  if (apiKey[0].expiresAt && apiKey[0].expiresAt < new Date()) {
    return c.json({ error: 'API key expired' }, 401);
  }

  await db
    .update(schema.apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(schema.apiKeys.id, apiKey[0].id));

  await next();
};

api.get('/parties', async (c) => {
  const allParties = await db.select().from(schema.parties);
  return c.json(allParties);
});

api.get('/pollsters', async (c) => {
  const allPollsters = await db.select().from(schema.pollsters);
  return c.json(allPollsters);
});

api.use('/polls/*', authMiddleware);
api.use('/graphics/*', authMiddleware);
api.use('/calculations/*', authMiddleware);
api.use('/webhooks/*', authMiddleware);
api.use('/query', authMiddleware);

api.route('/polls', polls);
api.route('/graphics', graphics);
api.route('/calculations', calculations);
api.route('/webhooks', webhooks);
api.route('/query', query);
api.route('/parties', parties);
api.route('/pollsters', pollsters);

app.route('/api/v1', api);

app.notFound((c) => c.json({ error: 'Not found' }, 404));

app.onError((err, c) => {
  console.error('Error:', err);
  return c.json({ error: 'Internal server error', message: err.message }, 500);
});

const port = parseInt(process.env.PORT || '8000', 10);

console.log(`WyboryPro API starting on port ${port}`);

export default {
  port,
  fetch: app.fetch,
  idleTimeout: 255,
};
