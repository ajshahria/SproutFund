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
