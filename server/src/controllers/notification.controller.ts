import type { RequestHandler } from 'express';
import * as notifications from '../services/notification.service';

export const getNotifications: RequestHandler = async (req, res) => {
  res.json({ data: await notifications.listNotifications(req.user!.user_email) });
};

export const patchNotificationsRead: RequestHandler = async (req, res) => {
  res.json({ data: await notifications.markNotificationsRead(req.user!.user_email) });
};
