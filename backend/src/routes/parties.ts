import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { db, schema } from '../db';
import { z } from 'zod';

const parties = new Hono();

const createPartySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  shortName: z.string().min(1),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  logoUrl: z.string().url().optional(),
  isCoalition: z.boolean().default(false),
  thresholdPercent: z.number().min(0).max(100).default(5),
});

const updatePartySchema = createPartySchema.partial();

parties.get('/', async (c) => {
  const allParties = await db.select().from(schema.parties);
  return c.json(allParties);
});

parties.get('/:id', async (c) => {
  const id = c.req.param('id');

  const party = await db
    .select()
    .from(schema.parties)
    .where(eq(schema.parties.id, id))
    .limit(1);

  if (!party[0]) {
    return c.json({ error: 'Party not found' }, 404);
  }

  return c.json(party[0]);
});

parties.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = createPartySchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Invalid request body', details: parsed.error.issues }, 400);
  }

  const partyData = {
    id: parsed.data.id || nanoid(),
    name: parsed.data.name,
    shortName: parsed.data.shortName,
    color: parsed.data.color,
    logoUrl: parsed.data.logoUrl,
    isCoalition: parsed.data.isCoalition,
    thresholdPercent: parsed.data.thresholdPercent,
  };

  await db.insert(schema.parties).values(partyData);

  return c.json(partyData, 201);
});

parties.put('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const parsed = updatePartySchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Invalid request body', details: parsed.error.issues }, 400);
  }

  const party = await db
    .select()
    .from(schema.parties)
    .where(eq(schema.parties.id, id))
    .limit(1);

  if (!party[0]) {
    return c.json({ error: 'Party not found' }, 404);
  }

  await db
    .update(schema.parties)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(schema.parties.id, id));

  const updated = await db
    .select()
    .from(schema.parties)
    .where(eq(schema.parties.id, id))
    .limit(1);

  return c.json(updated[0]);
});

parties.delete('/:id', async (c) => {
  const id = c.req.param('id');

  const party = await db
    .select()
    .from(schema.parties)
    .where(eq(schema.parties.id, id))
    .limit(1);

  if (!party[0]) {
    return c.json({ error: 'Party not found' }, 404);
  }

  await db.delete(schema.parties).where(eq(schema.parties.id, id));

  return c.json({ success: true });
});

export default parties;
