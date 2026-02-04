import type {
  PollWithResults,
  PollsListResponse,
  CreatePollRequest,
  UpdatePollRequest,
  AggregateResponse,
  TrendResponse,
  QueryRequest,
  QueryResponse,
} from '../../../shared/types';

const API_BASE = '/api/v1';
const API_KEY = 'test-key'; // Replace this in prod if you plan to use this lol

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${API_KEY}`,
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// Polls
export async function getPolls(params?: {
  page?: number;
  limit?: number;
  pollsterId?: string;
  startDate?: string;
  endDate?: string;
}): Promise<PollsListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  if (params?.pollsterId) searchParams.set('pollsterId', params.pollsterId);
  if (params?.startDate) searchParams.set('startDate', params.startDate);
  if (params?.endDate) searchParams.set('endDate', params.endDate);

  const query = searchParams.toString();
  return fetchApi<PollsListResponse>(`/polls${query ? `?${query}` : ''}`);
}

export async function getPoll(id: string): Promise<PollWithResults> {
  return fetchApi<PollWithResults>(`/polls/${id}`);
}

export async function createPoll(data: CreatePollRequest): Promise<PollWithResults> {
  return fetchApi<PollWithResults>('/polls/create', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updatePoll(
  id: string,
  data: UpdatePollRequest
): Promise<PollWithResults> {
  return fetchApi<PollWithResults>(`/polls/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deletePoll(id: string): Promise<void> {
  await fetchApi(`/polls/${id}`, { method: 'DELETE' });
}

// Parties
export interface Party {
  id: string;
  name: string;
  shortName: string;
  color: string;
  logoUrl?: string;
  isCoalition: boolean;
  thresholdPercent: number;
}

export interface CreatePartyRequest {
  id?: string;
  name: string;
  shortName: string;
  color: string;
  logoUrl?: string;
  isCoalition?: boolean;
  thresholdPercent?: number;
}

export async function getParties(): Promise<Party[]> {
  return fetchApi<Party[]>('/parties');
}

export async function createParty(data: CreatePartyRequest): Promise<Party> {
  return fetchApi<Party>('/parties', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateParty(id: string, data: Partial<CreatePartyRequest>): Promise<Party> {
  return fetchApi<Party>(`/parties/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteParty(id: string): Promise<void> {
  await fetchApi(`/parties/${id}`, { method: 'DELETE' });
}

// Bulk import polls
export async function importPolls(polls: CreatePollRequest[]): Promise<{ imported: number; errors: string[] }> {
  const results = { imported: 0, errors: [] as string[] };

  for (const poll of polls) {
    try {
      await createPoll(poll);
      results.imported++;
    } catch (err) {
      results.errors.push(`Failed to import poll from ${poll.pollsterId} on ${poll.publishDate}: ${err}`);
    }
  }

  return results;
}

// Pollsters
export interface Pollster {
  id: string;
  name: string;
  shortName: string;
  website?: string;
}

export interface CreatePollsterRequest {
  id?: string;
  name: string;
  shortName: string;
  website?: string;
}

export async function getPollsters(): Promise<Pollster[]> {
  return fetchApi<Pollster[]>('/pollsters');
}

export async function createPollster(data: CreatePollsterRequest): Promise<Pollster> {
  return fetchApi<Pollster>('/pollsters', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updatePollster(id: string, data: Partial<CreatePollsterRequest>): Promise<Pollster> {
  return fetchApi<Pollster>(`/pollsters/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deletePollster(id: string): Promise<void> {
  await fetchApi(`/pollsters/${id}`, { method: 'DELETE' });
}

export async function getMonthlyAggregates(params?: {
  startDate?: string;
  endDate?: string;
  period?: 'week' | 'month' | 'quarter';
}): Promise<AggregateResponse> {
  const searchParams = new URLSearchParams();
  if (params?.startDate) searchParams.set('startDate', params.startDate);
  if (params?.endDate) searchParams.set('endDate', params.endDate);
  if (params?.period) searchParams.set('period', params.period);

  const query = searchParams.toString();
  return fetchApi<AggregateResponse>(
    `/calculations/aggregates/monthly${query ? `?${query}` : ''}`
  );
}

export async function getPartyTrend(
  partyId: string,
  params?: {
    startDate?: string;
    endDate?: string;
    movingAveragePeriod?: number;
  }
): Promise<TrendResponse> {
  const searchParams = new URLSearchParams();
  if (params?.startDate) searchParams.set('startDate', params.startDate);
  if (params?.endDate) searchParams.set('endDate', params.endDate);
  if (params?.movingAveragePeriod)
    searchParams.set('movingAveragePeriod', params.movingAveragePeriod.toString());

  const query = searchParams.toString();
  return fetchApi<TrendResponse>(`/calculations/trends/${partyId}${query ? `?${query}` : ''}`);
}

export function getBarChartUrl(pollId: string, options?: Record<string, string>): string {
  const searchParams = new URLSearchParams(options);
  const query = searchParams.toString();
  return `${API_BASE}/graphics/${pollId}/bar-chart${query ? `?${query}` : ''}`;
}

export function getPieChartUrl(pollId: string, options?: Record<string, string>): string {
  const searchParams = new URLSearchParams(options);
  const query = searchParams.toString();
  return `${API_BASE}/graphics/${pollId}/pie-chart${query ? `?${query}` : ''}`;
}

export function getAnimatedBarChartUrl(pollId: string, options?: Record<string, string>): string {
  const searchParams = new URLSearchParams(options);
  const query = searchParams.toString();
  return `${API_BASE}/graphics/${pollId}/bar-chart-animated${query ? `?${query}` : ''}`;
}

export function getTrendChartUrl(partyId: string, options?: Record<string, string>): string {
  const searchParams = new URLSearchParams(options);
  const query = searchParams.toString();
  return `${API_BASE}/graphics/trend/${partyId}${query ? `?${query}` : ''}`;
}

export async function query(data: QueryRequest): Promise<QueryResponse> {
  return fetchApi<QueryResponse>('/query', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
