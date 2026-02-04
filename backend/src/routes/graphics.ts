import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db';
import {
  barChartOptionsSchema,
  pieChartOptionsSchema,
  hemicycleOptionsSchema,
  trendOptionsSchema,
  seatCalculationSchema,
  animatedBarChartOptionsSchema,
} from '../utils/validation';
import {
  generateBarChart,
  generatePieChart,
  generateHemicycle,
  generateTrendChart,
  generateAnimatedBarChart,
} from '../services/graphics-engine';
import { calculateSeats, calculateMovingAverage } from '../services/calculation-engine';

const graphics = new Hono();

graphics.get('/:pollId/bar-chart', async (c) => {
  const pollId = c.req.param('pollId');
  const query = c.req.query();
  const parsed = barChartOptionsSchema.safeParse(query);

  if (!parsed.success) {
    return c.json({ error: 'Invalid options', details: parsed.error.issues }, 400);
  }

  const poll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, pollId))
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
    .where(eq(schema.pollResults.pollId, pollId));

  const resultsWithParties = await Promise.all(
    results.map(async (result) => {
      const party = await db
        .select()
        .from(schema.parties)
        .where(eq(schema.parties.id, result.partyId))
        .limit(1);

      return {
        partyId: result.partyId,
        partyName: party[0]?.name || result.partyId,
        shortName: party[0]?.shortName || result.partyId,
        color: party[0]?.color || '#808080',
        percentage: result.percentage,
      };
    })
  );

  const buffer = await generateBarChart(resultsWithParties, {
    ...parsed.data,
    pollsterName: pollster[0]?.name,
    date: poll[0].publishDate,
    sampleSize: poll[0].sampleSize,
    fieldworkStart: poll[0].fieldworkStart,
    fieldworkEnd: poll[0].fieldworkEnd,
  });

  const contentType = parsed.data.format === 'webp' ? 'image/webp' : 'image/png';
  return new Response(buffer, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="poll-${pollId}-bar.${parsed.data.format}"`,
    },
  });
});

graphics.get('/:pollId/bar-chart-animated', async (c) => {
  const pollId = c.req.param('pollId');
  const query = c.req.query();
  const parsed = animatedBarChartOptionsSchema.safeParse(query);

  if (!parsed.success) {
    return c.json({ error: 'Invalid options', details: parsed.error.issues }, 400);
  }

  const poll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, pollId))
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
    .where(eq(schema.pollResults.pollId, pollId));

  const resultsWithParties = await Promise.all(
    results.map(async (result) => {
      const party = await db
        .select()
        .from(schema.parties)
        .where(eq(schema.parties.id, result.partyId))
        .limit(1);

      return {
        partyId: result.partyId,
        partyName: party[0]?.name || result.partyId,
        shortName: party[0]?.shortName || result.partyId,
        color: party[0]?.color || '#808080',
        percentage: result.percentage,
      };
    })
  );

  const buffer = await generateAnimatedBarChart(resultsWithParties, {
    ...parsed.data,
    pollsterName: pollster[0]?.name,
    date: poll[0].publishDate,
    sampleSize: poll[0].sampleSize,
    fieldworkStart: poll[0].fieldworkStart,
    fieldworkEnd: poll[0].fieldworkEnd,
  });

  const contentType = parsed.data.format === 'webm' ? 'video/webm' : 'video/mp4';
  return new Response(buffer, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="poll-${pollId}-bar-animated.${parsed.data.format}"`,
    },
  });
});

graphics.get('/:pollId/pie-chart', async (c) => {
  const pollId = c.req.param('pollId');
  const query = c.req.query();
  const parsed = pieChartOptionsSchema.safeParse(query);

  if (!parsed.success) {
    return c.json({ error: 'Invalid options', details: parsed.error.issues }, 400);
  }

  const poll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, pollId))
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
    .where(eq(schema.pollResults.pollId, pollId));

  const resultsWithParties = await Promise.all(
    results.map(async (result) => {
      const party = await db
        .select()
        .from(schema.parties)
        .where(eq(schema.parties.id, result.partyId))
        .limit(1);

      return {
        partyId: result.partyId,
        partyName: party[0]?.name || result.partyId,
        shortName: party[0]?.shortName || result.partyId,
        color: party[0]?.color || '#808080',
        percentage: result.percentage,
      };
    })
  );

  const buffer = await generatePieChart(resultsWithParties, {
    ...parsed.data,
    pollsterName: pollster[0]?.name,
    date: poll[0].publishDate,
    sampleSize: poll[0].sampleSize,
    fieldworkStart: poll[0].fieldworkStart,
    fieldworkEnd: poll[0].fieldworkEnd,
  });

  const contentType = parsed.data.format === 'webp' ? 'image/webp' : 'image/png';
  return new Response(buffer, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="poll-${pollId}-pie.${parsed.data.format}"`,
    },
  });
});

graphics.get('/:pollId/hemicycle', async (c) => {
  const pollId = c.req.param('pollId');
  const query = c.req.query();
  const optionsParsed = hemicycleOptionsSchema.safeParse(query);
  const calcParsed = seatCalculationSchema.safeParse(query);

  if (!optionsParsed.success) {
    return c.json({ error: 'Invalid options', details: optionsParsed.error.issues }, 400);
  }

  const poll = await db
    .select()
    .from(schema.polls)
    .where(eq(schema.polls.id, pollId))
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
    .where(eq(schema.pollResults.pollId, pollId));

  const parties = await db.select().from(schema.parties);
  const partyMap = new Map(parties.map((p) => [p.id, p]));

  const partyVotes = results.map((result) => {
    const party = partyMap.get(result.partyId);
    return {
      partyId: result.partyId,
      partyName: party?.name || result.partyId,
      color: party?.color || '#808080',
      percentage: result.percentage,
      isCoalition: party?.isCoalition || false,
      thresholdPercent: party?.thresholdPercent || 5,
    };
  });

  const calcOptions = calcParsed.success ? calcParsed.data : { method: 'dhondt' as const, totalSeats: 460, applyThreshold: true };
  const { allocations } = calculateSeats(
    partyVotes,
    calcOptions.totalSeats,
    calcOptions.method,
    calcOptions.applyThreshold
  );

  const buffer = await generateHemicycle(allocations, {
    ...optionsParsed.data,
    pollsterName: pollster[0]?.name,
    date: poll[0].publishDate,
    sampleSize: poll[0].sampleSize,
    fieldworkStart: poll[0].fieldworkStart,
    fieldworkEnd: poll[0].fieldworkEnd,
  });

  const contentType = optionsParsed.data.format === 'webp' ? 'image/webp' : 'image/png';
  return new Response(buffer, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="poll-${pollId}-hemicycle.${optionsParsed.data.format}"`,
    },
  });
});

graphics.get('/trend/:partyId', async (c) => {
  const partyId = c.req.param('partyId');
  const query = c.req.query();
  const parsed = trendOptionsSchema.safeParse(query);

  if (!parsed.success) {
    return c.json({ error: 'Invalid options', details: parsed.error.issues }, 400);
  }

  const party = await db
    .select()
    .from(schema.parties)
    .where(eq(schema.parties.id, partyId))
    .limit(1);

  if (!party[0]) {
    return c.json({ error: 'Party not found' }, 404);
  }

  const allResults = await db
    .select({
      pollId: schema.pollResults.pollId,
      percentage: schema.pollResults.percentage,
      publishDate: schema.polls.publishDate,
    })
    .from(schema.pollResults)
    .innerJoin(schema.polls, eq(schema.pollResults.pollId, schema.polls.id))
    .where(eq(schema.pollResults.partyId, partyId));

  const dataPoints = allResults.map((r) => ({
    date: r.publishDate,
    percentage: r.percentage,
  }));

  const movingAverage = parsed.data.showMovingAverage
    ? calculateMovingAverage(
        dataPoints.map((p) => ({ date: p.date, value: p.percentage })),
        parsed.data.movingAveragePeriod
      )
    : undefined;

  const buffer = await generateTrendChart(
    [
      {
        partyId: party[0].id,
        partyName: party[0].shortName,
        color: party[0].color,
        dataPoints,
        movingAverage,
      },
    ],
    {
      width: parsed.data.width ?? 1200,
      height: parsed.data.height ?? 675,
      format: parsed.data.format ?? 'png',
      quality: parsed.data.quality ?? 90,
      showWatermark: parsed.data.showWatermark ?? true,
      title: parsed.data.title,
      showMovingAverage: parsed.data.showMovingAverage ?? true,
    }
  );

  const contentType = parsed.data.format === 'webp' ? 'image/webp' : 'image/png';
  return new Response(buffer, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="trend-${partyId}.${parsed.data.format}"`,
    },
  });
});

export default graphics;
