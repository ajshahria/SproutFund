import type { ClientSession } from 'mongoose';
import { Notification } from '../models/Notification';

interface NotifyInput {
  message: string;
  toEmail: string;
  actionRoute: string;
}

/** Pass the session when the notification belongs to a transaction. */
export async function notify(input: NotifyInput, session?: ClientSession): Promise<void> {
  await Notification.create([input], { session });
}

export const listNotifications = (email: string) => Notification.find({ toEmail: email }).sort({ time: -1 }).limit(50);

export async function markNotificationsRead(email: string) {
  const { modifiedCount } = await Notification.updateMany({ toEmail: email, is_read: false }, { is_read: true });
  return { updated: modifiedCount };
}
