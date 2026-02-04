// Have to implement this in frontend and fix up calculations first because they are inaccurate

import type { SeatAllocation, AllocationMethod } from '../../../shared/types';

interface PartyVotes {
  partyId: string;
  partyName: string;
  color: string;
  percentage: number;
  isCoalition: boolean;
  thresholdPercent: number;
}

interface AllocationResult {
  allocations: SeatAllocation[];
  excludedParties: {
    partyId: string;
    partyName: string;
    percentage: number;
    reason: string;
  }[];
}

const POLISH_DISTRICTS: { id: number; name: string; seats: number; voterWeight: number }[] = [
  { id: 1, name: 'Legnica', seats: 12, voterWeight: 0.0232 },
  { id: 2, name: 'Wałbrzych', seats: 8, voterWeight: 0.0155 },
  { id: 3, name: 'Wrocław', seats: 14, voterWeight: 0.0271 },
  { id: 4, name: 'Bydgoszcz', seats: 12, voterWeight: 0.0232 },
  { id: 5, name: 'Toruń', seats: 13, voterWeight: 0.0252 },
  { id: 6, name: 'Lublin', seats: 15, voterWeight: 0.0290 },
  { id: 7, name: 'Chełm', seats: 12, voterWeight: 0.0232 },
  { id: 8, name: 'Zielona Góra', seats: 12, voterWeight: 0.0232 },
  { id: 9, name: 'Łódź', seats: 10, voterWeight: 0.0194 },
  { id: 10, name: 'Piotrków Trybunalski', seats: 9, voterWeight: 0.0174 },
  { id: 11, name: 'Sieradz', seats: 12, voterWeight: 0.0232 },
  { id: 12, name: 'Kraków I (Chrzanów)', seats: 8, voterWeight: 0.0155 },
  { id: 13, name: 'Kraków II', seats: 14, voterWeight: 0.0271 },
  { id: 14, name: 'Nowy Sącz', seats: 10, voterWeight: 0.0194 },
  { id: 15, name: 'Tarnów', seats: 9, voterWeight: 0.0174 },
  { id: 16, name: 'Płock', seats: 10, voterWeight: 0.0194 },
  { id: 17, name: 'Radom', seats: 9, voterWeight: 0.0174 },
  { id: 18, name: 'Siedlce', seats: 12, voterWeight: 0.0232 },
  { id: 19, name: 'Warszawa I', seats: 20, voterWeight: 0.0387 },
  { id: 20, name: 'Warszawa II', seats: 12, voterWeight: 0.0232 },
  { id: 21, name: 'Opole', seats: 12, voterWeight: 0.0232 },
  { id: 22, name: 'Krosno', seats: 11, voterWeight: 0.0213 },
  { id: 23, name: 'Rzeszów', seats: 15, voterWeight: 0.0290 },
  { id: 24, name: 'Białystok', seats: 14, voterWeight: 0.0271 },
  { id: 25, name: 'Gdańsk', seats: 12, voterWeight: 0.0232 },
  { id: 26, name: 'Gdynia', seats: 14, voterWeight: 0.0271 },
  { id: 27, name: 'Bielsko-Biała', seats: 9, voterWeight: 0.0174 },
  { id: 28, name: 'Częstochowa', seats: 7, voterWeight: 0.0136 },
  { id: 29, name: 'Katowice', seats: 9, voterWeight: 0.0174 },
  { id: 30, name: 'Bieruń/Tychy', seats: 9, voterWeight: 0.0174 },
  { id: 31, name: 'Katowice II (Sosnowiec)', seats: 12, voterWeight: 0.0232 },
  { id: 32, name: 'Katowice III (Rybnik)', seats: 9, voterWeight: 0.0174 },
  { id: 33, name: 'Kielce', seats: 16, voterWeight: 0.0310 },
  { id: 34, name: 'Elbląg', seats: 8, voterWeight: 0.0155 },
  { id: 35, name: 'Olsztyn', seats: 10, voterWeight: 0.0194 },
  { id: 36, name: 'Kalisz', seats: 12, voterWeight: 0.0232 },
  { id: 37, name: 'Konin', seats: 9, voterWeight: 0.0174 },
  { id: 38, name: 'Piła', seats: 9, voterWeight: 0.0174 },
  { id: 39, name: 'Poznań', seats: 10, voterWeight: 0.0194 },
  { id: 40, name: 'Koszalin', seats: 8, voterWeight: 0.0155 },
  { id: 41, name: 'Szczecin', seats: 12, voterWeight: 0.0232 },
];

const TOTAL_SEJM_SEATS = POLISH_DISTRICTS.reduce((sum, d) => sum + d.seats, 0);
if (TOTAL_SEJM_SEATS !== 460) {
  console.warn(`Warning: District seats sum to ${TOTAL_SEJM_SEATS}, expected 460`);
}

interface Quotient {
  partyId: string;
  value: number;           // Q(i,j) = V(i) / j
  nationalVotes: number;   // V(i)
  divisor: number;         // j
}

function dhondtDistrict(
  parties: { partyId: string; votes: number; nationalVotes: number }[],
  seats: number
): Map<string, number> {
  const seatCounts = new Map<string, number>();

  for (const party of parties) {
    seatCounts.set(party.partyId, 0);
  }

  if (seats === 0 || parties.length === 0) {
    return seatCounts;
  }

  const quotients: Quotient[] = [];

  for (const party of parties) {
    if (party.votes <= 0) continue;

    for (let j = 1; j <= seats; j++) {
      quotients.push({
        partyId: party.partyId,
        value: party.votes / j,
        nationalVotes: party.nationalVotes,
        divisor: j,
      });
    }
  }

  quotients.sort((a, b) => {
    if (b.value !== a.value) {
      return b.value - a.value;
    }
    return b.nationalVotes - a.nationalVotes;
  });

  for (let i = 0; i < seats && i < quotients.length; i++) {
    const winner = quotients[i];
    seatCounts.set(winner.partyId, (seatCounts.get(winner.partyId) || 0) + 1);
  }

  return seatCounts;
}

export function dhondtPolish(
  parties: PartyVotes[],
  applyThreshold: boolean = true
): AllocationResult {
  const excludedParties: AllocationResult['excludedParties'] = [];

  const eligibleParties = parties.filter((party) => {
    if (party.partyId === 'mniejszosc-niemiecka') {
      return true;
    }

    if (party.partyId === 'niezdecydowani' || party.partyId === 'inne') {
      return false;
    }

    if (!applyThreshold) {
      return true;
    }

    const threshold = party.thresholdPercent;
    if (party.percentage < threshold) {
      excludedParties.push({
        partyId: party.partyId,
        partyName: party.partyName,
        percentage: party.percentage,
        reason: `Poniżej progu ${threshold}%${party.isCoalition ? ' (koalicja)' : ''}`,
      });
      return false;
    }

    return true;
  });

  const SIMULATED_TOTAL_VOTES = 18_000_000;
  const nationalVotesMap = new Map<string, number>();

  for (const party of eligibleParties) {
    const votes = Math.round((party.percentage / 100) * SIMULATED_TOTAL_VOTES);
    nationalVotesMap.set(party.partyId, votes);
  }

  const totalSeats = new Map<string, number>();
  for (const party of eligibleParties) {
    totalSeats.set(party.partyId, 0);
  }

  for (const district of POLISH_DISTRICTS) {
    const districtParties = eligibleParties
      .filter((party) => {
        if (party.partyId === 'mniejszosc-niemiecka') {
          return district.id === 21;
        }
        return true;
      })
      .map((party) => {
        const nationalVotes = nationalVotesMap.get(party.partyId) || 0;
        const districtVotes = Math.round(nationalVotes * district.voterWeight);

        return {
          partyId: party.partyId,
          votes: districtVotes,
          nationalVotes: nationalVotes,
        };
      });

    const districtSeats = dhondtDistrict(districtParties, district.seats);

    for (const [partyId, seats] of districtSeats) {
      totalSeats.set(partyId, (totalSeats.get(partyId) || 0) + seats);
    }
  }

  const allocations: SeatAllocation[] = eligibleParties
    .map((party) => ({
      partyId: party.partyId,
      partyName: party.partyName,
      color: party.color,
      seats: totalSeats.get(party.partyId) || 0,
      percentage: party.percentage,
    }))
    .filter((a) => a.seats > 0)
    .sort((a, b) => b.seats - a.seats);

  return { allocations, excludedParties };
}

export function dhondt(
  parties: PartyVotes[],
  totalSeats: number,
  applyThreshold: boolean = true
): AllocationResult {
  const excludedParties: AllocationResult['excludedParties'] = [];

  const eligibleParties = parties.filter((party) => {
    if (party.partyId === 'mniejszosc-niemiecka') return true;
    if (party.partyId === 'niezdecydowani' || party.partyId === 'inne') return false;

    if (!applyThreshold) return true;

    const threshold = party.thresholdPercent;
    if (party.percentage < threshold) {
      excludedParties.push({
        partyId: party.partyId,
        partyName: party.partyName,
        percentage: party.percentage,
        reason: `Poniżej progu ${threshold}%${party.isCoalition ? ' (koalicja)' : ''}`,
      });
      return false;
    }
    return true;
  });

  const SIMULATED_TOTAL_VOTES = 18_000_000;
  const partyVotesData = eligibleParties.map((party) => ({
    partyId: party.partyId,
    votes: Math.round((party.percentage / 100) * SIMULATED_TOTAL_VOTES),
    nationalVotes: Math.round((party.percentage / 100) * SIMULATED_TOTAL_VOTES),
  }));

  const seatCounts = dhondtDistrict(partyVotesData, totalSeats);

  const allocations: SeatAllocation[] = eligibleParties
    .map((party) => ({
      partyId: party.partyId,
      partyName: party.partyName,
      color: party.color,
      seats: seatCounts.get(party.partyId) || 0,
      percentage: party.percentage,
    }))
    .filter((a) => a.seats > 0)
    .sort((a, b) => b.seats - a.seats);

  return { allocations, excludedParties };
}

export function sainteLaguePolish(
  parties: PartyVotes[],
  applyThreshold: boolean = true
): AllocationResult {
  return allocateSeatsPolishDistricts(parties, applyThreshold, (n) => 2 * n + 1);
}

export function modifiedSainteLaguePolish(
  parties: PartyVotes[],
  applyThreshold: boolean = true
): AllocationResult {
  return allocateSeatsPolishDistricts(parties, applyThreshold, (n) =>
    n === 0 ? 1.4 : 2 * n + 1
  );
}

function allocateSeatsPolishDistricts(
  parties: PartyVotes[],
  applyThreshold: boolean,
  divisorFn: (seatsWon: number) => number
): AllocationResult {
  const excludedParties: AllocationResult['excludedParties'] = [];

  const eligibleParties = parties.filter((party) => {
    if (party.partyId === 'mniejszosc-niemiecka') return true;
    if (party.partyId === 'niezdecydowani' || party.partyId === 'inne') return false;

    if (!applyThreshold) return true;

    const threshold = party.thresholdPercent;
    if (party.percentage < threshold) {
      excludedParties.push({
        partyId: party.partyId,
        partyName: party.partyName,
        percentage: party.percentage,
        reason: `Poniżej progu ${threshold}%${party.isCoalition ? ' (koalicja)' : ''}`,
      });
      return false;
    }
    return true;
  });

  const SIMULATED_TOTAL_VOTES = 18_000_000;
  const nationalVotesMap = new Map<string, number>();

  for (const party of eligibleParties) {
    const votes = Math.round((party.percentage / 100) * SIMULATED_TOTAL_VOTES);
    nationalVotesMap.set(party.partyId, votes);
  }

  const totalSeats = new Map<string, number>();
  for (const party of eligibleParties) {
    totalSeats.set(party.partyId, 0);
  }

  for (const district of POLISH_DISTRICTS) {
    const districtParties = eligibleParties
      .filter((party) => {
        if (party.partyId === 'mniejszosc-niemiecka') {
          return district.id === 21;
        }
        return true;
      })
      .map((party) => {
        const nationalVotes = nationalVotesMap.get(party.partyId) || 0;
        const districtVotes = Math.round(nationalVotes * district.voterWeight);
        return {
          partyId: party.partyId,
          votes: districtVotes,
          nationalVotes: nationalVotes,
        };
      });

    const districtSeats = allocateSeatsInDistrict(districtParties, district.seats, divisorFn);

    for (const [partyId, seats] of districtSeats) {
      totalSeats.set(partyId, (totalSeats.get(partyId) || 0) + seats);
    }
  }

  const allocations: SeatAllocation[] = eligibleParties
    .map((party) => ({
      partyId: party.partyId,
      partyName: party.partyName,
      color: party.color,
      seats: totalSeats.get(party.partyId) || 0,
      percentage: party.percentage,
    }))
    .filter((a) => a.seats > 0)
    .sort((a, b) => b.seats - a.seats);

  return { allocations, excludedParties };
}

function allocateSeatsInDistrict(
  parties: { partyId: string; votes: number; nationalVotes: number }[],
  seats: number,
  divisorFn: (seatsWon: number) => number
): Map<string, number> {
  const seatCounts = new Map<string, number>();

  for (const party of parties) {
    seatCounts.set(party.partyId, 0);
  }

  if (seats === 0 || parties.length === 0) {
    return seatCounts;
  }

  interface Quotient {
    partyId: string;
    value: number;
    nationalVotes: number;
  }

  const quotients: Quotient[] = [];

  for (const party of parties) {
    if (party.votes <= 0) continue;

    for (let j = 0; j < seats; j++) {
      const divisor = divisorFn(j);
      quotients.push({
        partyId: party.partyId,
        value: party.votes / divisor,
        nationalVotes: party.nationalVotes,
      });
    }
  }

  quotients.sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return b.nationalVotes - a.nationalVotes;
  });

  for (let i = 0; i < seats && i < quotients.length; i++) {
    const winner = quotients[i];
    seatCounts.set(winner.partyId, (seatCounts.get(winner.partyId) || 0) + 1);
  }

  return seatCounts;
}

export function sainteLague(
  parties: PartyVotes[],
  totalSeats: number,
  applyThreshold: boolean = true
): AllocationResult {
  return allocateSeatsGeneric(parties, totalSeats, applyThreshold, (n) => 2 * n + 1);
}

export function modifiedSainteLague(
  parties: PartyVotes[],
  totalSeats: number,
  applyThreshold: boolean = true
): AllocationResult {
  return allocateSeatsGeneric(parties, totalSeats, applyThreshold, (n) =>
    n === 0 ? 1.4 : 2 * n + 1
  );
}

function allocateSeatsGeneric(
  parties: PartyVotes[],
  totalSeats: number,
  applyThreshold: boolean,
  divisorFn: (seatsWon: number) => number
): AllocationResult {
  const excludedParties: AllocationResult['excludedParties'] = [];

  const eligibleParties = parties.filter((party) => {
    if (party.partyId === 'mniejszosc-niemiecka') return true;
    if (party.partyId === 'niezdecydowani' || party.partyId === 'inne') return false;

    if (!applyThreshold) return true;

    const threshold = party.thresholdPercent;
    if (party.percentage < threshold) {
      excludedParties.push({
        partyId: party.partyId,
        partyName: party.partyName,
        percentage: party.percentage,
        reason: `Poniżej progu ${threshold}%${party.isCoalition ? ' (koalicja)' : ''}`,
      });
      return false;
    }
    return true;
  });

  const SIMULATED_TOTAL_VOTES = 18_000_000;

  interface GenericQuotient {
    partyId: string;
    value: number;
    votes: number;
  }

  const quotients: GenericQuotient[] = [];

  for (const party of eligibleParties) {
    const votes = Math.round((party.percentage / 100) * SIMULATED_TOTAL_VOTES);
    if (votes <= 0) continue;

    for (let j = 0; j < totalSeats; j++) {
      const divisor = divisorFn(j);
      quotients.push({
        partyId: party.partyId,
        value: votes / divisor,
        votes: votes,
      });
    }
  }

  quotients.sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return b.votes - a.votes;
  });

  const seatCounts = new Map<string, number>();
  for (const party of eligibleParties) {
    seatCounts.set(party.partyId, 0);
  }

  for (let i = 0; i < totalSeats && i < quotients.length; i++) {
    const winner = quotients[i];
    seatCounts.set(winner.partyId, (seatCounts.get(winner.partyId) || 0) + 1);
  }

  const allocations: SeatAllocation[] = eligibleParties
    .map((party) => ({
      partyId: party.partyId,
      partyName: party.partyName,
      color: party.color,
      seats: seatCounts.get(party.partyId) || 0,
      percentage: party.percentage,
    }))
    .filter((a) => a.seats > 0)
    .sort((a, b) => b.seats - a.seats);

  return { allocations, excludedParties };
}

export function calculateSeats(
  parties: PartyVotes[],
  totalSeats: number,
  method: AllocationMethod,
  applyThreshold: boolean = true
): AllocationResult {
  switch (method) {
    case 'dhondt':
      return dhondtPolish(parties, applyThreshold);
    case 'dhondt-simple':
      return dhondt(parties, totalSeats, applyThreshold);
    case 'sainte-lague':
      return sainteLaguePolish(parties, applyThreshold);
    case 'sainte-lague-simple':
      return sainteLague(parties, totalSeats, applyThreshold);
    case 'modified-sainte-lague':
      return modifiedSainteLaguePolish(parties, applyThreshold);
    case 'modified-sainte-lague-simple':
      return modifiedSainteLague(parties, totalSeats, applyThreshold);
    default:
      throw new Error(`Nieznana metoda alokacji: ${method}`);
  }
}

export function calculateAverage(
  results: { partyId: string; percentage: number }[][]
): Map<string, { average: number; min: number; max: number; stdDev: number }> {
  const partyData = new Map<string, number[]>();

  for (const pollResults of results) {
    for (const result of pollResults) {
      if (!partyData.has(result.partyId)) {
        partyData.set(result.partyId, []);
      }
      partyData.get(result.partyId)!.push(result.percentage);
    }
  }

  const stats = new Map<string, { average: number; min: number; max: number; stdDev: number }>();

  for (const [partyId, percentages] of partyData) {
    const n = percentages.length;
    const sum = percentages.reduce((a, b) => a + b, 0);
    const average = sum / n;
    const min = Math.min(...percentages);
    const max = Math.max(...percentages);

    const squaredDiffs = percentages.map((p) => Math.pow(p - average, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / n;
    const stdDev = Math.sqrt(variance);

    stats.set(partyId, { average, min, max, stdDev });
  }

  return stats;
}

export function calculateMovingAverage(
  dataPoints: { date: string; value: number }[],
  period: number
): { date: string; value: number }[] {
  if (dataPoints.length < period) {
    return [];
  }

  const sorted = [...dataPoints].sort((a, b) => a.date.localeCompare(b.date));
  const result: { date: string; value: number }[] = [];

  for (let i = period - 1; i < sorted.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += sorted[i - j].value;
    }
    result.push({
      date: sorted[i].date,
      value: sum / period,
    });
  }

  return result;
}

export function getPolishDistricts() {
  return POLISH_DISTRICTS.map(d => ({
    id: d.id,
    name: d.name,
    seats: d.seats,
  }));
}
