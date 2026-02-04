import { z } from 'zod';

export const createPollSchema = z.object({
  pollsterId: z.string().min(1, 'Pollster ID is required'),
  publishDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  fieldworkStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  fieldworkEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sampleSize: z.number().int().positive().optional(),
  methodology: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  results: z.array(
    z.object({
      partyId: z.string().min(1),
      percentage: z.number().min(0).max(100),
    })
  ).min(1, 'At least one result is required'),
});

export const updatePollSchema = createPollSchema.partial();

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const pollsQuerySchema = paginationSchema.extend({
  pollsterId: z.string().optional(),
  partyId: z.string().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sortBy: z.enum(['publishDate', 'createdAt']).default('publishDate'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

const booleanString = z.union([
  z.literal('true').transform(() => true),
  z.literal('false').transform(() => false),
  z.boolean(),
]).default(true);

const booleanStringDefaultTrue = booleanString;

export const graphicsOptionsSchema = z.object({
  width: z.coerce.number().int().positive().max(4000).default(1200),
  height: z.coerce.number().int().positive().max(4000).default(675),
  format: z.enum(['png', 'webp']).default('png'),
  quality: z.coerce.number().int().min(1).max(100).default(90),
  showThreshold: booleanStringDefaultTrue,
  showWatermark: booleanStringDefaultTrue,
  title: z.string().optional(),
});

export const barChartOptionsSchema = graphicsOptionsSchema.extend({
  orientation: z.enum(['horizontal', 'vertical']).default('horizontal'),
  sortBy: z.enum(['percentage', 'name']).default('percentage'),
});

export const animatedBarChartOptionsSchema = z.object({
  width: z.coerce.number().int().positive().max(4000).default(1200),
  height: z.coerce.number().int().positive().max(4000).default(675),
  format: z.enum(['mp4', 'webm']).default('mp4'),
  showThreshold: booleanStringDefaultTrue,
  showWatermark: booleanStringDefaultTrue,
  title: z.string().optional(),
  fps: z.coerce.number().int().min(15).max(60).default(30),
  duration: z.coerce.number().min(0.5).max(10).default(2),
  holdDuration: z.coerce.number().min(0).max(10).default(3),
  easing: z.enum(['linear', 'easeOut', 'easeOutBounce', 'snap']).default('easeOut'),
  stagger: z.coerce.number().min(0).max(1).default(0.1),
});

export const pieChartOptionsSchema = graphicsOptionsSchema.extend({
  innerRadius: z.coerce.number().min(0).max(1).default(0),
  showLabels: booleanStringDefaultTrue,
});

export const hemicycleOptionsSchema = graphicsOptionsSchema.extend({
  totalSeats: z.coerce.number().int().positive().default(460),
  rows: z.coerce.number().int().positive().default(10),
});

export const trendOptionsSchema = graphicsOptionsSchema.extend({
  partyIds: z.string().transform((s) => s.split(',')).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  showMovingAverage: booleanStringDefaultTrue,
  movingAveragePeriod: z.coerce.number().int().positive().default(3),
});

export const seatCalculationSchema = z.object({
  method: z.enum([
    'dhondt',
    'dhondt-simple',
    'sainte-lague',
    'sainte-lague-simple',
    'modified-sainte-lague',
    'modified-sainte-lague-simple',
  ]).default('dhondt'),
  totalSeats: z.coerce.number().int().positive().default(460),
  applyThreshold: booleanStringDefaultTrue,
  customThreshold: z.coerce.number().min(0).max(100).optional(),
});

export const aggregateSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  period: z.enum(['week', 'month', 'quarter']).default('month'),
});

export const webhookRegisterSchema = z.object({
  url: z.string().url(),
  events: z.array(z.enum(['poll.created', 'poll.updated', 'poll.deleted'])).min(1),
});

export const querySchema = z.object({
  query: z.string().min(1),
  context: z.object({
    partyIds: z.array(z.string()).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    pollsterIds: z.array(z.string()).optional(),
  }).optional(),
});

export type CreatePollInput = z.infer<typeof createPollSchema>;
export type UpdatePollInput = z.infer<typeof updatePollSchema>;
export type PollsQueryInput = z.infer<typeof pollsQuerySchema>;
export type GraphicsOptions = z.infer<typeof graphicsOptionsSchema>;
export type BarChartOptions = z.infer<typeof barChartOptionsSchema>;
export type AnimatedBarChartOptions = z.infer<typeof animatedBarChartOptionsSchema>;
export type PieChartOptions = z.infer<typeof pieChartOptionsSchema>;
export type HemicycleOptions = z.infer<typeof hemicycleOptionsSchema>;
export type TrendOptions = z.infer<typeof trendOptionsSchema>;
export type SeatCalculationInput = z.infer<typeof seatCalculationSchema>;
export type AggregateInput = z.infer<typeof aggregateSchema>;
export type WebhookRegisterInput = z.infer<typeof webhookRegisterSchema>;
export type QueryInput = z.infer<typeof querySchema>;
