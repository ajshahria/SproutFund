import mongoose from 'mongoose';
import { env } from './env';

let connecting: Promise<unknown> | null = null;

/** Opens the connection once and reuses it while the serverless instance stays warm. */
export async function connectDb(): Promise<void> {
  if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) return;
  connecting ??= mongoose
    .connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
    .finally(() => { connecting = null; });
  await connecting;
}
