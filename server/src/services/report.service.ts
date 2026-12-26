import { Report } from '../models/Report';
import { AppError } from '../utils/AppError';
import type { CreateReportInput, NewReportStatus } from '../validators/report.validator';
import { getPublicCampaign } from './campaign.service';

interface Reporter {
  user_email: string;
  display_name: string;
}

export async function createReport({ campaign_id, reason }: CreateReportInput, reporter: Reporter) {
  const campaign = await getPublicCampaign(campaign_id);
  try {
    return await Report.create({
      campaign_id: campaign._id,
      campaign_title: campaign.campaign_title,
      creator_email: campaign.creator_email,
      reporter_name: reporter.display_name,
      reporter_email: reporter.user_email,
      reason,
    });
  } catch (err) {
    // The unique index on campaign and reporter
    if ((err as { code?: unknown }).code !== 11000) throw err;
    throw new AppError(409, 'You have already reported this campaign', 'ALREADY_REPORTED');
  }
}

export const listReports = () => Report.find().sort({ date: -1 });

export async function closeReport(id: string, status: NewReportStatus) {
  const report = await Report.findOneAndUpdate({ _id: id, status: 'open' }, { status }, { returnDocument: 'after' });
  if (report) return report;
  if (!(await Report.exists({ _id: id }))) throw new AppError(404, 'Report not found', 'NOT_FOUND');
  throw new AppError(409, 'This report is already closed', 'REPORT_CLOSED');
}
