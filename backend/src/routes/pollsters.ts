import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { db, schema } from '../db';
import { z } from 'zod';

const pollsters = new Hono();

const createPollsterSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  shortName: z.string().min(1),
  website: z.string().url().optional(),
});

const updatePollsterSchema = createPollsterSchema.partial();

pollsters.get('/', async (c) => {
  const allPollsters = await db.select().from(schema.pollsters);
  return c.json(allPollsters);
});

pollsters.get('/:id', async (c) => {
  const id = c.req.param('id');

  const pollster = await db
    .select()
    .from(schema.pollsters)
    .where(eq(schema.pollsters.id, id))
    .limit(1);

  if (!pollster[0]) {
    return c.json({ error: 'Pollster not found' }, 404);
  }

  return c.json(pollster[0]);
});

pollsters.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = createPollsterSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Invalid request body', details: parsed.error.issues }, 400);
  }

  const pollsterData = {
    id: parsed.data.id || nanoid(),
    name: parsed.data.name,
    shortName: parsed.data.shortName,
    website: parsed.data.website,
  };

  await db.insert(schema.pollsters).values(pollsterData);

  return c.json(pollsterData, 201);
});

pollsters.put('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const parsed = updatePollsterSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Invalid request body', details: parsed.error.issues }, 400);
  }

  const pollster = await db
    .select()
    .from(schema.pollsters)
    .where(eq(schema.pollsters.id, id))
    .limit(1);

  if (!pollster[0]) {
    return c.json({ error: 'Pollster not found' }, 404);
  }

  await db
    .update(schema.pollsters)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(schema.pollsters.id, id));

  const updated = await db
    .select()
    .from(schema.pollsters)
    .where(eq(schema.pollsters.id, id))
    .limit(1);

  return c.json(updated[0]);
});

pollsters.delete('/:id', async (c) => {
  const id = c.req.param('id');

  const pollster = await db
    .select()
    .from(schema.pollsters)
    .where(eq(schema.pollsters.id, id))
    .limit(1);

  if (!pollster[0]) {
    return c.json({ error: 'Pollster not found' }, 404);
  }

  await db.delete(schema.pollsters).where(eq(schema.pollsters.id, id));

  return c.json({ success: true });
});

export default pollsters;
