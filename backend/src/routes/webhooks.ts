import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { db, schema } from '../db';
import { webhookRegisterSchema } from '../utils/validation';

const webhooks = new Hono();

webhooks.post('/register', async (c) => {
  const body = await c.req.json();
  const parsed = webhookRegisterSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Invalid request body', details: parsed.error.issues }, 400);
  }

  const { url, events } = parsed.data;

  const id = nanoid();
  const secret = nanoid(32);

  await db.insert(schema.webhooks).values({
    id,
    url,
    events: JSON.stringify(events),
    secret,
    isActive: true,
  });

  return c.json({ id, secret }, 201);
});

webhooks.get('/', async (c) => {
  const allWebhooks = await db.select().from(schema.webhooks);

  return c.json(
    allWebhooks.map((w) => ({
      id: w.id,
      url: w.url,
      events: JSON.parse(w.events),
      isActive: w.isActive,
      createdAt: w.createdAt,
    }))
  );
});

webhooks.get('/:id', async (c) => {
  const id = c.req.param('id');

  const webhook = await db
    .select()
    .from(schema.webhooks)
    .where(eq(schema.webhooks.id, id))
    .limit(1);

  if (!webhook[0]) {
    return c.json({ error: 'Webhook not found' }, 404);
  }

  return c.json({
    id: webhook[0].id,
    url: webhook[0].url,
    events: JSON.parse(webhook[0].events),
    isActive: webhook[0].isActive,
    createdAt: webhook[0].createdAt,
  });
});

webhooks.put('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();

  const webhook = await db
    .select()
    .from(schema.webhooks)
    .where(eq(schema.webhooks.id, id))
    .limit(1);

  if (!webhook[0]) {
    return c.json({ error: 'Webhook not found' }, 404);
  }

  const updates: Partial<{ url: string; events: string; isActive: boolean }> = {};

  if (body.url) {
    updates.url = body.url;
  }
  if (body.events) {
    updates.events = JSON.stringify(body.events);
  }
  if (typeof body.isActive === 'boolean') {
    updates.isActive = body.isActive;
  }

  if (Object.keys(updates).length > 0) {
    await db
      .update(schema.webhooks)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.webhooks.id, id));
  }

  const updated = await db
    .select()
    .from(schema.webhooks)
    .where(eq(schema.webhooks.id, id))
    .limit(1);

  return c.json({
    id: updated[0].id,
    url: updated[0].url,
    events: JSON.parse(updated[0].events),
    isActive: updated[0].isActive,
    createdAt: updated[0].createdAt,
  });
});

webhooks.delete('/:id', async (c) => {
  const id = c.req.param('id');

  const webhook = await db
    .select()
    .from(schema.webhooks)
    .where(eq(schema.webhooks.id, id))
    .limit(1);

  if (!webhook[0]) {
    return c.json({ error: 'Webhook not found' }, 404);
  }

  await db.delete(schema.webhooks).where(eq(schema.webhooks.id, id));

  return c.json({ success: true });
});

export default webhooks;

export async function triggerWebhooks(
  event: 'poll.created' | 'poll.updated' | 'poll.deleted',
  payload: unknown
) {
  const activeWebhooks = await db
    .select()
    .from(schema.webhooks)
    .where(eq(schema.webhooks.isActive, true));

  for (const webhook of activeWebhooks) {
    const events = JSON.parse(webhook.events) as string[];
    if (!events.includes(event)) {
      continue;
    }

    try {
      await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Secret': webhook.secret,
          'X-Webhook-Event': event,
        },
        body: JSON.stringify({
          event,
          timestamp: new Date().toISOString(),
          payload,
        }),
      });
    } catch {
      console.error(`Failed to trigger webhook ${webhook.id}:`, webhook.url);
    }
  }
}
