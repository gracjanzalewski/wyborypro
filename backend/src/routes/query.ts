// This MIGHT be used in the future, we'll see /shrug

import { Hono } from 'hono';
import { eq, desc } from 'drizzle-orm';
import { db, schema } from '../db';
import { querySchema } from '../utils/validation';
import { calculateSeats } from '../services/calculation-engine';

const query = new Hono();

query.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = querySchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Invalid request body', details: parsed.error.issues }, 400);
  }

  const { query: queryText, context: _context } = parsed.data;
  const lowerQuery = queryText.toLowerCase();

  if (lowerQuery.includes('latest') || lowerQuery.includes('recent') || lowerQuery.includes('newest')) {
    const latestPoll = await db
      .select()
      .from(schema.polls)
      .orderBy(desc(schema.polls.publishDate))
      .limit(1);

    if (!latestPoll[0]) {
      return c.json({
        intent: 'latest_poll',
        data: null,
        naturalLanguageResponse: 'No polls found in the database.',
      });
    }

    const pollster = await db
      .select()
      .from(schema.pollsters)
      .where(eq(schema.pollsters.id, latestPoll[0].pollsterId))
      .limit(1);

    const results = await db
      .select()
      .from(schema.pollResults)
      .where(eq(schema.pollResults.pollId, latestPoll[0].id));

    const parties = await db.select().from(schema.parties);
    const partyMap = new Map(parties.map((p) => [p.id, p]));

    const formattedResults = results
      .map((r) => ({
        party: partyMap.get(r.partyId)?.shortName || r.partyId,
        percentage: r.percentage,
      }))
      .sort((a, b) => b.percentage - a.percentage);

    const resultsText = formattedResults
      .map((r) => `${r.party}: ${r.percentage}%`)
      .join(', ');

    return c.json({
      intent: 'latest_poll',
      data: {
        poll: latestPoll[0],
        pollster: pollster[0],
        results: formattedResults,
      },
      graphics: {
        type: 'bar',
        url: `/api/v1/graphics/${latestPoll[0].id}/bar-chart`,
      },
      naturalLanguageResponse: `The latest poll is from ${pollster[0]?.name} (${latestPoll[0].publishDate}): ${resultsText}`,
    });
  }

  const partyKeywords: Record<string, string> = {
    'inni': 'inni',
    'niezdecydowani': 'niezdecydowani',
  };

  for (const [keyword, partyId] of Object.entries(partyKeywords)) {
    if (lowerQuery.includes(keyword)) {
      const party = await db
        .select()
        .from(schema.parties)
        .where(eq(schema.parties.id, partyId))
        .limit(1);

      if (!party[0]) continue;

      const latestResult = await db
        .select({
          percentage: schema.pollResults.percentage,
          publishDate: schema.polls.publishDate,
          pollsterId: schema.polls.pollsterId,
        })
        .from(schema.pollResults)
        .innerJoin(schema.polls, eq(schema.pollResults.pollId, schema.polls.id))
        .where(eq(schema.pollResults.partyId, partyId))
        .orderBy(desc(schema.polls.publishDate))
        .limit(1);

      if (!latestResult[0]) {
        return c.json({
          intent: 'party_support',
          data: { party: party[0], latestPercentage: null },
          naturalLanguageResponse: `No polling data found for ${party[0].name}.`,
        });
      }

      const pollster = await db
        .select()
        .from(schema.pollsters)
        .where(eq(schema.pollsters.id, latestResult[0].pollsterId))
        .limit(1);

      return c.json({
        intent: 'party_support',
        data: {
          party: party[0],
          latestPercentage: latestResult[0].percentage,
          date: latestResult[0].publishDate,
          pollster: pollster[0]?.name,
        },
        graphics: {
          type: 'trend',
          url: `/api/v1/graphics/trend/${partyId}`,
        },
        naturalLanguageResponse: `${party[0].name} has ${latestResult[0].percentage}% support in the latest poll from ${pollster[0]?.name} (${latestResult[0].publishDate}).`,
      });
    }
  }

  if (lowerQuery.includes('seat') || lowerQuery.includes('mandate') || lowerQuery.includes('sejm')) {
    const latestPoll = await db
      .select()
      .from(schema.polls)
      .orderBy(desc(schema.polls.publishDate))
      .limit(1);

    if (!latestPoll[0]) {
      return c.json({
        intent: 'seat_projection',
        data: null,
        naturalLanguageResponse: 'No polls found for seat projection.',
      });
    }

    const results = await db
      .select()
      .from(schema.pollResults)
      .where(eq(schema.pollResults.pollId, latestPoll[0].id));

    const parties = await db.select().from(schema.parties);
    const partyMap = new Map(parties.map((p) => [p.id, p]));

    const partyVotes = results.map((r) => {
      const party = partyMap.get(r.partyId);
      return {
        partyId: r.partyId,
        partyName: party?.name || r.partyId,
        color: party?.color || '#808080',
        percentage: r.percentage,
        isCoalition: party?.isCoalition || false,
        thresholdPercent: party?.thresholdPercent || 5,
      };
    });

    const { allocations } = calculateSeats(partyVotes, 460, 'dhondt', true);

    const seatsText = allocations
      .map((a) => `${a.partyName}: ${a.seats}`)
      .join(', ');

    return c.json({
      intent: 'seat_projection',
      data: {
        poll: latestPoll[0],
        allocations,
        totalSeats: 460,
        method: 'dhondt',
      },
      graphics: {
        type: 'hemicycle',
        url: `/api/v1/graphics/${latestPoll[0].id}/hemicycle`,
      },
      naturalLanguageResponse: `Based on the latest poll, projected Sejm seats (d'Hondt): ${seatsText}`,
    });
  }

  return c.json({
    intent: 'unknown',
    data: null,
    naturalLanguageResponse:
      'I can help you with: latest polls, party support (e.g., "How is PiS doing?"), seat projections, and poll trends. Please try a more specific query.',
    suggestedQueries: [
      'What is the latest poll?',
      'How is KO polling?',
      'What are the projected Sejm seats?',
      'Show PiS trend',
    ],
  });
});

export default query;
