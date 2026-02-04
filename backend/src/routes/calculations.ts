import { Hono } from 'hono';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { db, schema } from '../db';
import {
  seatCalculationSchema,
  aggregateSchema,
} from '../utils/validation';
import { calculateSeats, calculateAverage, calculateMovingAverage } from '../services/calculation-engine';

const calculations = new Hono();

calculations.get('/seats/:pollId', async (c) => {
  const pollId = c.req.param('pollId');
  const query = c.req.query();
  const parsed = seatCalculationSchema.safeParse(query);

  if (!parsed.success) {
    return c.json({ error: 'Invalid options', details: parsed.error.issues }, 400);
  }

  const { method, totalSeats, applyThreshold, customThreshold } = parsed.data;

  const poll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, pollId))
    .limit(1);

  if (!poll[0]) {
    return c.json({ error: 'Poll not found' }, 404);
  }

  const results = await db
    .select()
    .from(schema.pollResults)
    .where(eq(schema.pollResults.pollId, pollId));

  const parties = await db.select().from(schema.parties);
  const partyMap = new Map(parties.map((p) => [p.id, p]));

  const partyVotes = results.map((result) => {
    const party = partyMap.get(result.partyId);
    const threshold = customThreshold !== undefined
      ? customThreshold
      : (party?.thresholdPercent || 5);
    return {
      partyId: result.partyId,
      partyName: party?.name || result.partyId,
      color: party?.color || '#808080',
      percentage: result.percentage,
      isCoalition: party?.isCoalition || false,
      thresholdPercent: threshold,
    };
  });

  const { allocations, excludedParties } = calculateSeats(
    partyVotes,
    totalSeats,
    method,
    applyThreshold
  );

  const isPolishMethod = !method.endsWith('-simple');
  const actualTotalSeats = isPolishMethod ? 460 : totalSeats;
  const effectiveThreshold = customThreshold !== undefined ? customThreshold : 5;

  return c.json({
    method,
    totalSeats: actualTotalSeats,
    threshold: applyThreshold ? effectiveThreshold : 0,
    allocations,
    excludedParties,
  });
});

calculations.get('/aggregates/monthly', async (c) => {
  const query = c.req.query();
  const parsed = aggregateSchema.safeParse(query);

  if (!parsed.success) {
    return c.json({ error: 'Invalid options', details: parsed.error.issues }, 400);
  }

  const { startDate, endDate, period } = parsed.data;

  const conditions = [];
  if (startDate) {
    conditions.push(gte(schema.polls.publishDate, startDate));
  }
  if (endDate) {
    conditions.push(lte(schema.polls.publishDate, endDate));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const polls = await db
    .select()
    .from(schema.polls)
    .where(whereClause)
    .orderBy(desc(schema.polls.publishDate));

  if (polls.length === 0) {
    return c.json({ error: 'No polls found in date range' }, 404);
  }

  const pollIds = polls.map((p) => p.id);
  const allResults: { partyId: string; percentage: number }[][] = [];

  for (const pollId of pollIds) {
    const results = await db
      .select()
      .from(schema.pollResults)
      .where(eq(schema.pollResults.pollId, pollId));

    allResults.push(results.map((r) => ({ partyId: r.partyId, percentage: r.percentage })));
  }

  const stats = calculateAverage(allResults);

  const parties = await db.select().from(schema.parties);
  const partyMap = new Map(parties.map((p) => [p.id, p]));

  const averages = Array.from(stats.entries())
    .map(([partyId, stat]) => {
      const party = partyMap.get(partyId);
      return {
        partyId,
        partyName: party?.name || partyId,
        color: party?.color || '#808080',
        average: Math.round(stat.average * 10) / 10,
        min: Math.round(stat.min * 10) / 10,
        max: Math.round(stat.max * 10) / 10,
        stdDev: Math.round(stat.stdDev * 100) / 100,
      };
    })
    .filter((a) => a.partyId !== 'niezdecydowani')
    .sort((a, b) => b.average - a.average);

  return c.json({
    period,
    startDate: startDate || polls[polls.length - 1].publishDate,
    endDate: endDate || polls[0].publishDate,
    pollCount: polls.length,
    averages,
  });
});

calculations.get('/trends/:partyId', async (c) => {
  const partyId = c.req.param('partyId');
  const query = c.req.query();

  const startDate = query.startDate as string | undefined;
  const endDate = query.endDate as string | undefined;
  const movingAveragePeriod = parseInt(query.movingAveragePeriod || '3', 10);

  const party = await db
    .select()
    .from(schema.parties)
    .where(eq(schema.parties.id, partyId))
    .limit(1);

  if (!party[0]) {
    return c.json({ error: 'Party not found' }, 404);
  }

  const conditions = [eq(schema.pollResults.partyId, partyId)];
  if (startDate) {
    conditions.push(gte(schema.polls.publishDate, startDate));
  }
  if (endDate) {
    conditions.push(lte(schema.polls.publishDate, endDate));
  }

  const results = await db
    .select({
      pollId: schema.pollResults.pollId,
      percentage: schema.pollResults.percentage,
      publishDate: schema.polls.publishDate,
      pollsterId: schema.polls.pollsterId,
    })
    .from(schema.pollResults)
    .innerJoin(schema.polls, eq(schema.pollResults.pollId, schema.polls.id))
    .where(and(...conditions))
    .orderBy(schema.polls.publishDate);

  const pollsters = await db.select().from(schema.pollsters);
  const pollsterMap = new Map(pollsters.map((p) => [p.id, p]));

  const dataPoints = results.map((r) => ({
    date: r.publishDate,
    percentage: r.percentage,
    pollId: r.pollId,
    pollsterName: pollsterMap.get(r.pollsterId)?.name || r.pollsterId,
  }));

  const movingAverage = calculateMovingAverage(
    dataPoints.map((p) => ({ date: p.date, value: p.percentage })),
    movingAveragePeriod
  );

  return c.json({
    partyId: party[0].id,
    partyName: party[0].name,
    color: party[0].color,
    dataPoints,
    movingAverage,
  });
});

export default calculations;
