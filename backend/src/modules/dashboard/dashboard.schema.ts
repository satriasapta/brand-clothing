import { z } from 'zod';

export const dashboardSummaryQuerySchema = z.object({
  range: z.enum(['today', '7d', '30d', 'all']).default('30d'),
});

export type DashboardRange = z.output<typeof dashboardSummaryQuerySchema>['range'];
export type DashboardSummaryQuery = z.output<typeof dashboardSummaryQuerySchema>;
