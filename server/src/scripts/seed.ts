import mongoose from 'mongoose';
import { connectDb } from '../config/db';
import { env } from '../config/env';
import { firebaseAuth } from '../config/firebase';
import { Campaign } from '../models/Campaign';
import { User } from '../models/User';
import { createUser } from '../services/auth.service';

const SUPPORTER = { email: 'nadia.supporter@example.com', name: 'Nadia Karim' };
const CREATOR = { email: 'tomal.creator@example.com', name: 'Tomal Hossain' };

const image = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&q=80`;
const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const CAMPAIGNS = [
  {
    campaign_title: 'Solar Power for Island Homes',
    campaign_story: 'Forty families on a small river island still light their homes with kerosene. We will install a shared solar array and give each home two lamps and a phone charging point. Local technicians will be trained to look after the system.',
    category: 'Technology',
    funding_goal: 6000,
    minimum_contribution: 10,
    deadline: daysFromNow(60),
    reward_info: 'A photo update from the island and your name on the project board.',
    campaign_image_url: image('1509391366360-2e959784a276'),
    status: 'approved',
  },
  {
    campaign_title: 'Rooftop Garden for Our Block',
    campaign_story: 'Our apartment block has a large empty roof and very little green space. We want to turn it into a shared vegetable garden with raised beds, rainwater barrels and weekend planting sessions for children.',
    category: 'Community',
    funding_goal: 1500,
    minimum_contribution: 5,
    deadline: daysFromNow(30),
    reward_info: 'A packet of seeds from our first harvest.',
    campaign_image_url: image('1416879595882-3373a0480b5b'),
    status: 'approved',
  },
  {
    campaign_title: 'Phone Consultations for Rural Clinics',
    campaign_story: 'Patients in three villages travel for hours to see a doctor for simple advice. This campaign pays for phones, data and a weekly rota of volunteer doctors, so nurses at each clinic can call for help straight away.',
    category: 'Health',
    funding_goal: 8000,
    minimum_contribution: 20,
    deadline: daysFromNow(45),
    reward_info: 'A quarterly report showing how many patients were helped.',
    campaign_image_url: image('1576091160399-112ba8d25d1d'),
    status: 'approved',
  },
  {
    campaign_title: 'A Reading Room for Hillside School',
    campaign_story: 'Hillside School has 220 pupils and one shelf of books. We will turn an unused storeroom into a bright reading room with 800 books, low tables and a lending system run by the older pupils.',
    category: 'Education',
    funding_goal: 3000,
    minimum_contribution: 5,
    deadline: daysFromNow(90),
    reward_info: 'Your name on a bookplate inside one of the new books.',
    campaign_image_url: image('1521587760476-6c12a4b040da'),
    status: 'approved',
  },
  {
    campaign_title: 'Recording Our Village Folk Songs',
    campaign_story: 'Many of the songs our grandparents sing have never been written down. We recorded twelve singers in a small home studio and are preparing a free online archive with lyrics and translations.',
    category: 'Art',
    funding_goal: 2000,
    minimum_contribution: 10,
    deadline: daysFromNow(-10),
    reward_info: 'Early access to the full set of recordings.',
    campaign_image_url: image('1511379938547-c1f69419868d'),
    status: 'approved',
  },
  {
    campaign_title: 'Replant the Old Forest Trail',
    campaign_story: 'Last year’s storm brought down hundreds of trees along the forest trail. With help from the local nature club we will plant 1,000 native saplings and care for them through their first two dry seasons.',
    category: 'Environment',
    funding_goal: 4000,
    minimum_contribution: 10,
    deadline: daysFromNow(75),
    reward_info: 'A tagged sapling planted in your name.',
    campaign_image_url: image('1441974231531-c6227db76b6e'),
    status: 'pending',
  },
  {
    campaign_title: 'Repair Lab for Young Engineers',
    campaign_story: 'We want to open a weekend workshop where teenagers learn to repair laptops, fans and radios instead of throwing them away. Funds cover tools, spare parts and a mentor for the first six months.',
    category: 'Technology',
    funding_goal: 5000,
    minimum_contribution: 15,
    deadline: daysFromNow(20),
    reward_info: 'An invitation to the opening day.',
    campaign_image_url: image('1581091226825-a6a2a5aee158'),
    status: 'rejected',
  },
  {
    campaign_title: 'Community Kitchen Friday Meals',
    campaign_story: 'Every Friday our volunteers cook a hot meal for anyone who needs one. We are raising funds for a larger stove, food storage and three months of ingredients so that we can serve 150 people each week.',
    category: 'Community',
    funding_goal: 2500,
    minimum_contribution: 5,
    deadline: daysFromNow(40),
    reward_info: 'A recipe card from our head cook.',
    campaign_image_url: image('1504674900247-0877df9cc836'),
    status: 'suspended',
  },
] as const;

/** Creates the Firebase account, or resets its password to ADMIN_PASSWORD if it exists. */
async function ensureFirebaseAccount(email: string, displayName: string): Promise<string> {
  const login = { password: env.ADMIN_PASSWORD, emailVerified: true };
  let uid: string;
  try {
    uid = (await firebaseAuth().getUserByEmail(email)).uid;
    await firebaseAuth().updateUser(uid, login);
  } catch (err) {
    if ((err as { code?: string }).code !== 'auth/user-not-found') throw err;
    uid = (await firebaseAuth().createUser({ email, displayName, ...login })).uid;
  }
  // Keeps an existing user connected if the Firebase account was recreated
  await User.updateOne({ user_email: email }, { firebase_uid: uid });
  return uid;
}

/** Safe to run again: it only adds what is missing. */
export async function seed(): Promise<void> {
  const adminEmail = env.ADMIN_EMAIL.toLowerCase();
  const adminUid = await ensureFirebaseAccount(adminEmail, 'SproutFund Admin');
  await User.updateOne(
    { user_email: adminEmail },
    { $set: { role: 'admin' }, $setOnInsert: { firebase_uid: adminUid, display_name: 'SproutFund Admin' } },
    { upsert: true },
  );

  for (const { email, name, role } of [
    { ...SUPPORTER, role: 'supporter' as const },
    { ...CREATOR, role: 'creator' as const },
  ]) {
    const uid = await ensureFirebaseAccount(email, name);
    await createUser({ firebase_uid: uid, user_email: email, display_name: name, role });
  }

  for (const campaign of CAMPAIGNS) {
    const { campaign_title } = campaign;
    if (await Campaign.exists({ campaign_title, creator_email: CREATOR.email })) continue;
    await Campaign.create({ ...campaign, creator_name: CREATOR.name, creator_email: CREATOR.email });
  }
}

async function run() {
  try {
    await connectDb();
    await seed();
    console.log(`Seed complete. Log in with ADMIN_PASSWORD as ADMIN_EMAIL, ${SUPPORTER.email} or ${CREATOR.email}.`);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

// Only when started with `npm run seed`, not when imported by a test
if (require.main === module) void run();
