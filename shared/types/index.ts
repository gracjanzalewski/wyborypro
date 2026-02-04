export interface Party {
  id: string;
  name: string;
  shortName: string;
  color: string;
  logoUrl?: string;
  isCoalition: boolean;
  thresholdPercent: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Pollster {
  id: string;
  name: string;
  shortName: string;
  website?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Poll types
export interface Poll {
  id: string;
  pollsterId: string;
  publishDate: string;
  fieldworkStart?: string;
  fieldworkEnd?: string;
  sampleSize?: number;
  methodology?: string;
  sourceUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PollResult {
  id: string;
  pollId: string;
  partyId: string;
  percentage: number;
  createdAt: Date;
}

export interface PollWithResults extends Poll {
  pollster: Pollster;
  results: (PollResult & { party: Party })[];
}

export interface ApiKey {
  id: string;
  name: string;
  keyHash: string;
  lastUsedAt?: Date;
  createdAt: Date;
  expiresAt?: Date;
}

export interface Webhook {
  id: string;
  url: string;
  events: WebhookEvent[];
  secret: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type WebhookEvent = 'poll.created' | 'poll.updated' | 'poll.deleted';

export interface SeatAllocation {
  partyId: string;
  partyName: string;
  color: string;
  seats: number;
  percentage: number;
}

export type AllocationMethod =
  | 'dhondt'
  | 'dhondt-simple'
  | 'sainte-lague'
  | 'sainte-lague-simple'
  | 'modified-sainte-lague'
  | 'modified-sainte-lague-simple';

export type ChartType = 'bar' | 'pie' | 'hemicycle' | 'trend';

export interface GraphicsOptions {
  width?: number;
  height?: number;
  format?: 'png' | 'webp';
  quality?: number;
  showThreshold?: boolean;
  showWatermark?: boolean;
  title?: string;
}

export interface BarChartOptions extends GraphicsOptions {
  orientation?: 'horizontal' | 'vertical';
  sortBy?: 'percentage' | 'name';
}

export interface PieChartOptions extends GraphicsOptions {
  innerRadius?: number;
  showLabels?: boolean;
}

export interface HemicycleOptions extends GraphicsOptions {
  totalSeats?: number;
  rows?: number;
}

export interface TrendOptions extends GraphicsOptions {
  partyIds?: string[];
  startDate?: string;
  endDate?: string;
  showMovingAverage?: boolean;
  movingAveragePeriod?: number;
}

export interface CreatePollRequest {
  pollsterId: string;
  publishDate: string;
  fieldworkStart?: string;
  fieldworkEnd?: string;
  sampleSize?: number;
  methodology?: string;
  sourceUrl?: string;
  results: {
    partyId: string;
    percentage: number;
  }[];
}

export interface UpdatePollRequest extends Partial<CreatePollRequest> {}

export interface PollsListResponse {
  polls: PollWithResults[];
  total: number;
  page: number;
  limit: number;
}

export interface SeatCalculationResponse {
  method: AllocationMethod;
  totalSeats: number;
  threshold: number;
  allocations: SeatAllocation[];
  excludedParties: {
    partyId: string;
    partyName: string;
    percentage: number;
    reason: string;
  }[];
}

export interface AggregateResponse {
  period: string;
  startDate: string;
  endDate: string;
  pollCount: number;
  averages: {
    partyId: string;
    partyName: string;
    color: string;
    average: number;
    min: number;
    max: number;
    stdDev: number;
  }[];
}

export interface TrendResponse {
  partyId: string;
  partyName: string;
  color: string;
  dataPoints: {
    date: string;
    percentage: number;
    pollId: string;
    pollsterName: string;
  }[];
  movingAverage?: {
    date: string;
    value: number;
  }[];
}

export interface QueryRequest {
  query: string;
  context?: {
    partyIds?: string[];
    startDate?: string;
    endDate?: string;
    pollsterIds?: string[];
  };
}

export interface QueryResponse {
  intent: string;
  data: unknown;
  graphics?: {
    type: ChartType;
    url: string;
  };
  naturalLanguageResponse: string;
}

export interface WebhookRegisterRequest {
  url: string;
  events: WebhookEvent[];
}

export interface WebhookRegisterResponse {
  id: string;
  secret: string;
}
