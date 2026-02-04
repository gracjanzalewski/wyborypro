import { Hono } from 'hono';
import { eq, desc, asc, and, gte, lte, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { db, schema } from '../db';
import {
  createPollSchema,
  updatePollSchema,
  pollsQuerySchema,
} from '../utils/validation';
import type { PollWithResults } from '../../../shared/types';

const polls = new Hono();

polls.get('/', async (c) => {
  const query = c.req.query();
  const parsed = pollsQuerySchema.safeParse(query);

  if (!parsed.success) {
    return c.json({ error: 'Invalid query parameters', details: parsed.error.issues }, 400);
  }

  const { page, limit, pollsterId, startDate, endDate, sortBy, sortOrder } = parsed.data;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (pollsterId) {
    conditions.push(eq(schema.polls.pollsterId, pollsterId));
  }
  if (startDate) {
    conditions.push(gte(schema.polls.publishDate, startDate));
  }
  if (endDate) {
    conditions.push(lte(schema.polls.publishDate, endDate));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.polls)
    .where(whereClause);
  const total = countResult[0]?.count || 0;

  const orderColumn = sortBy === 'publishDate' ? schema.polls.publishDate : schema.polls.createdAt;
  const orderFn = sortOrder === 'desc' ? desc : asc;

  const pollsList = await db
    .select()
    .from(schema.polls)
    .where(whereClause)
    .orderBy(orderFn(orderColumn))
    .limit(limit)
    .offset(offset);

  const pollsWithResults: PollWithResults[] = await Promise.all(
    pollsList.map(async (poll) => {
      const pollster = await db
        .select()
        .from(schema.pollsters)
        .where(eq(schema.pollsters.id, poll.pollsterId))
        .limit(1);

      const results = await db
        .select()
        .from(schema.pollResults)
        .where(eq(schema.pollResults.pollId, poll.id));

      const resultsWithParties = await Promise.all(
        results.map(async (result) => {
          const party = await db
            .select()
            .from(schema.parties)
            .where(eq(schema.parties.id, result.partyId))
            .limit(1);

          return {
            ...result,
            party: party[0],
          };
        })
      );

      return {
        ...poll,
        pollster: pollster[0],
        results: resultsWithParties,
      } as PollWithResults;
    })
  );

  return c.json({
    polls: pollsWithResults,
    total,
    page,
    limit,
  });
});

polls.get('/:id', async (c) => {
  const id = c.req.param('id');

  const poll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, id))
    .limit(1);

  if (!poll[0]) {
    return c.json({ error: 'Poll not found' }, 404);
  }

  const pollster = await db
    .select()
    .from(schema.pollsters)
    .where(eq(schema.pollsters.id, poll[0].pollsterId))
    .limit(1);

  const results = await db
    .select()
    .from(schema.pollResults)
    .where(eq(schema.pollResults.pollId, id));

  const resultsWithParties = await Promise.all(
    results.map(async (result) => {
      const party = await db
        .select()
        .from(schema.parties)
        .where(eq(schema.parties.id, result.partyId))
        .limit(1);

      return {
        ...result,
        party: party[0],
      };
    })
  );

  return c.json({
    ...poll[0],
    pollster: pollster[0],
    results: resultsWithParties,
  });
});

polls.post('/create', async (c) => {
  const body = await c.req.json();
  const parsed = createPollSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Invalid request body', details: parsed.error.issues }, 400);
  }

  const { results, ...pollData } = parsed.data;

  const pollster = await db
    .select()
    .from(schema.pollsters)
    .where(eq(schema.pollsters.id, pollData.pollsterId))
    .limit(1);

  if (!pollster[0]) {
    return c.json({ error: 'Pollster not found' }, 400);
  }

  for (const result of results) {
    const party = await db
      .select()
      .from(schema.parties)
      .where(eq(schema.parties.id, result.partyId))
      .limit(1);

    if (!party[0]) {
      return c.json({ error: `Party not found: ${result.partyId}` }, 400);
    }
  }

  const pollId = nanoid();
  await db.insert(schema.polls).values({
    id: pollId,
    ...pollData,
  });

  for (const result of results) {
    await db.insert(schema.pollResults).values({
      id: nanoid(),
      pollId,
      partyId: result.partyId,
      percentage: result.percentage,
    });
  }

  const createdPoll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, pollId))
    .limit(1);

  const createdResults = await db
    .select()
    .from(schema.pollResults)
    .where(eq(schema.pollResults.pollId, pollId));

  return c.json(
    {
      ...createdPoll[0],
      pollster: pollster[0],
      results: createdResults,
    },
    201
  );
});

polls.put('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const parsed = updatePollSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Invalid request body', details: parsed.error.issues }, 400);
  }

  const existingPoll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, id))
    .limit(1);

  if (!existingPoll[0]) {
    return c.json({ error: 'Poll not found' }, 404);
  }

  const { results, ...pollData } = parsed.data;

  if (Object.keys(pollData).length > 0) {
    await db
      .update(schema.polls)
      .set({ ...pollData, updatedAt: new Date() })
      .where(eq(schema.polls.id, id));
  }

  if (results) {
    await db.delete(schema.pollResults).where(eq(schema.pollResults.pollId, id));

    for (const result of results) {
      await db.insert(schema.pollResults).values({
        id: nanoid(),
        pollId: id,
        partyId: result.partyId,
        percentage: result.percentage,
      });
    }
  }

  const updatedPoll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, id))
    .limit(1);

  const pollster = await db
    .select()
    .from(schema.pollsters)
    .where(eq(schema.pollsters.id, updatedPoll[0].pollsterId))
    .limit(1);

  const updatedResults = await db
    .select()
    .from(schema.pollResults)
    .where(eq(schema.pollResults.pollId, id));

  return c.json({
    ...updatedPoll[0],
    pollster: pollster[0],
    results: updatedResults,
  });
});

polls.delete('/:id', async (c) => {
  const id = c.req.param('id');

  const existingPoll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, id))
    .limit(1);

  if (!existingPoll[0]) {
    return c.json({ error: 'Poll not found' }, 404);
  }

  await db.delete(schema.polls).where(eq(schema.polls.id, id));

  return c.json({ success: true });
});

export default polls;
