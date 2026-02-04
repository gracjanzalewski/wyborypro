import { db } from './index';
import { parties, pollsters, apiKeys } from './schema';
import { nanoid } from 'nanoid';

export async function seed() {
  console.log('Seeding database...');

  // Check if already seeded
  const existingParties = await db.select().from(parties).limit(1);
  if (existingParties.length > 0) {
    console.log('Database already seeded, skipping.');
    return;
  }

  const partiesData = [
  
    {
      id: 'inne',
      name: 'Inne',
      shortName: 'Inne',
      color: '#9CA3AF',
      isCoalition: false,
      thresholdPercent: 5.0,
    },
    {
      id: 'niezdecydowani',
      name: 'Niezdecydowani',
      shortName: 'N/D',
      color: '#D1D5DB', 
      isCoalition: false,
      thresholdPercent: 100.0, // Never passes threshold
    },
  ];

  // Polish polling organizations
  const pollstersData = [
    {
      id: 'cbos',
      name: 'Centrum Badania Opinii Społecznej',
      shortName: 'CBOS',
      website: 'https://www.cbos.pl',
    },
    {
      id: 'ibris',
      name: 'IBRiS',
      shortName: 'IBRiS',
      website: 'https://www.ibris.pl',
    },
    {
      id: 'kantar',
      name: 'Kantar Public',
      shortName: 'Kantar',
      website: 'https://www.kantar.com',
    },
    {
      id: 'ipsos',
      name: 'IPSOS',
      shortName: 'IPSOS',
      website: 'https://www.ipsos.com/pl-pl',
    },
    {
      id: 'united-surveys',
      name: 'United Surveys',
      shortName: 'US',
      website: 'https://unitedsurveys.pl',
    },
    {
      id: 'estymator',
      name: 'Estymator',
      shortName: 'Estymator',
      website: 'https://estymator.com.pl',
    },
    {
      id: 'sw-research',
      name: 'SW Research',
      shortName: 'SWR',
      website: 'https://swresearch.pl',
    },
    {
      id: 'pollster',
      name: 'Pollster',
      shortName: 'Pollster',
      website: 'https://pollster.pl',
    },
    {
      id: 'social-changes',
      name: 'Social Changes',
      shortName: 'SC',
      website: 'https://socialchanges.pl',
    },
  ];

  for (const party of partiesData) {
    db.insert(parties)
      .values(party)
      .onConflictDoUpdate({
        target: parties.id,
        set: {
          name: party.name,
          shortName: party.shortName,
          color: party.color,
          isCoalition: party.isCoalition,
          thresholdPercent: party.thresholdPercent,
          updatedAt: new Date(),
        },
      })
      .run();
  }
  console.log(`Inserted ${partiesData.length} parties`);

  for (const pollster of pollstersData) {
    db.insert(pollsters)
      .values(pollster)
      .onConflictDoUpdate({
        target: pollsters.id,
        set: {
          name: pollster.name,
          shortName: pollster.shortName,
          website: pollster.website,
          updatedAt: new Date(),
        },
      })
      .run();
  }
  console.log(`Inserted ${pollstersData.length} pollsters`);

  const testApiKey = {
    id: nanoid(),
    name: 'Test API Key',
    keyHash: 'test-key-hash',
  };
  db.insert(apiKeys)
    .values(testApiKey)
    .onConflictDoNothing()
    .run();
  
  console.log('Created test API key');
  console.log('Seeding complete!');
}

if (import.meta.main) {
  seed().catch(console.error);
}
