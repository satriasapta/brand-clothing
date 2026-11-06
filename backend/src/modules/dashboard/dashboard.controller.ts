import type { Request, Response } from 'express';
import { ok } from '../../lib/response';
import type { DashboardSummaryQuery } from './dashboard.schema';
import { getDashboardSummary } from './dashboard.service';

export async function getDashboardSummaryHandler(req: Request, res: Response): Promise<void> {
  const { range } = req.query as unknown as DashboardSummaryQuery;
  ok(res, await getDashboardSummary(range));
}
