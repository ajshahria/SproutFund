# SproutFund

SproutFund is a crowdfunding site where supporters fund campaigns with credits, creators withdraw what they raise, and an admin approves both. This folder is the website. The API is in [`../server`](../server).

| | |
| --- | --- |
| **Live site** | https://sproutfund-client.vercel.app |
| **Repository** | https://github.com/ajshahria/SproutFund |
| **Admin email** | `admin@sproutfund.com` |
| **Admin password** | `sproutfundadmin` |

Payments run in Stripe test mode. Use card `4242 4242 4242 4242` with any future date and any CVC. No real money moves.

## Features

- **Three roles:** supporters, creators and admins each have their own dashboard and menu.
- **Login:** use an email and password or Google. You stay logged in after a page reload.
- **Free starting credits:** new supporters get 50 credits and new creators get 20.
- **Explore campaigns:** search, filter by category, goal and deadline, sort five ways, and move through pages.
- **Contributions:** credits are held while the creator decides, and come back in full if the creator rejects.
- **Buy credits:** four packages, paid by card through Stripe Checkout.
- **Create campaigns:** upload a picture, and an admin reviews each campaign before the public sees it.
- **Withdrawals:** creators turn raised credits into dollars, 20 credits for $1, once an admin approves. The payout is only recorded.
- **Payment history:** supporters see their purchases and creators see their payouts.
- **Notifications:** a bell shows new events without a page reload. Important ones also arrive by email.
- **Reports:** supporters and creators can report a campaign. An admin can dismiss the report, or suspend or delete the campaign.
- **Admin tools:** change roles, suspend or remove users, and approve, restore or delete campaigns.
- **Live home page:** the top funded campaigns and site totals come from the database.
- **Works on every screen:** phone, tablet and desktop, with clear loading, empty and error messages.

## Tech stack

| Part | Tools |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, Framer Motion, Swiper, React Icons |
| Data | TanStack Query |
| Forms | React Hook Form, Zod |
| Login | Firebase Authentication |
| Pictures | imgBB |

## Setup

You need Node.js 20.9 or newer.

1. Set up and start the API in [`../server`](../server). It runs on http://localhost:5000.
2. In this folder, install the packages:

   ```bash
   npm ci
   ```

3. Copy `.env.example` to `.env.local` and fill in the values below.
4. Start the site and open http://localhost:3000:

   ```bash
   npm run dev
   ```

### Environment variables

| Name | Where to get it |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | The API address, ending in `/api/v1` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase console, Project settings, your web app |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Same place |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Same place |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Same place |
| `NEXT_PUBLIC_IMGBB_API_KEY` | https://api.imgbb.com |

These values are visible in the browser, so never put a server secret here. Do not commit `.env.local`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site for development |
| `npm run build` | Makes the production build |
| `npm start` | Runs the production build |
| `npm run lint` | Checks the code |

## Folders

```text
src/
├── app/          # pages: (main) is public, dashboard needs a login
├── components/   # home, campaigns, dashboard, layout and shared ui parts
├── constants/    # menu links and categories
├── guards/       # keep pages to the right people
├── hooks/        # login, campaigns and notifications
├── lib/          # API, Firebase, imgBB and form rules
├── providers/    # login state and data cache
└── types/        # shared types
```
