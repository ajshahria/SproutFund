# SproutFund

A crowdfunding platform where supporters fund campaigns with credits, creators withdraw what they raise, and an admin approves both.

> **Status:** in development. The features and setup below describe the planned first release.

- **Live site:** https://sproutfund-client.vercel.app
- **Repository:** https://github.com/ajshahria/SproutFund
- **Admin email:** _TODO_
- **Admin password:** _TODO (use a password that is used nowhere else)_

## Features

- Three roles, Supporter, Creator and Admin, each with its own dashboard
- Email/password and Google login, with sessions that survive a page reload
- Campaign browsing with search, filters, sorting and pagination
- Contributions that hold credits until the creator approves or rejects them
- Automatic refunds when a contribution is rejected or a campaign is deleted
- Credit purchases through Stripe Checkout (test mode)
- Creator withdrawal requests with admin approval
- Campaign creation with imgBB image upload and admin review
- In-app notifications, plus emails for key events
- Campaign reporting, with admin tools to dismiss, suspend or delete
- Admin management of users, roles and campaigns
- Responsive layout for mobile, tablet and desktop

## How credits work

| Action | Rule |
| --- | --- |
| Sign up | Supporters get 50 credits and creators get 20, once per email address |
| Buy | 100 credits for $10, 300 for $25, 800 for $60, 1500 for $110 |
| Contribute | Credits are deducted immediately and held as pending |
| Approve or reject | Approval adds credits to the campaign; rejection refunds them in full |
| Withdraw | 20 raised credits = $1, with at least 200 available, in multiples of 20 |

Signup credits cannot be withdrawn. Withdrawal approval only records the payout; no real money moves.

## Tech stack

| Part | Technology |
| --- | --- |
| Client | Next.js (App Router), TypeScript, Tailwind CSS |
| Server | Express, TypeScript, Mongoose, Zod |
| Database | MongoDB Atlas |
| Authentication | Firebase Auth, with a JWT issued by the server |
| Payments | Stripe Checkout |
| Images and email | imgBB, Nodemailer |
| Hosting | Vercel |

The client and server are separate apps in one repository. Only the server changes credits, roles or statuses, and every credit change runs in a MongoDB transaction.

## Folder structure

The planned layout of the `client/` and `server/` folders.

### Client

```text
client/
├── public/images/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # fonts, providers
│   │   ├── globals.css
│   │   ├── not-found.tsx
│   │   ├── (main)/                 # navbar + footer layout
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx            # home
│   │   │   ├── campaigns/page.tsx  # public explore
│   │   │   ├── campaigns/[id]/page.tsx
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   └── dashboard/
│   │       ├── layout.tsx          # PrivateRoute, top bar, sidebar
│   │       ├── page.tsx            # redirects by role
│   │       ├── payment-history/page.tsx   # Supporter + Creator
│   │       ├── supporter-home/page.tsx
│   │       ├── explore/page.tsx
│   │       ├── explore/[id]/page.tsx
│   │       ├── my-contributions/page.tsx
│   │       ├── purchase-credit/page.tsx
│   │       ├── purchase-credit/success/page.tsx
│   │       ├── creator-home/page.tsx
│   │       ├── add-campaign/page.tsx
│   │       ├── my-campaigns/page.tsx
│   │       ├── withdrawals/page.tsx
│   │       ├── admin-home/page.tsx
│   │       ├── manage-users/page.tsx
│   │       ├── manage-campaigns/page.tsx
│   │       ├── withdrawal-requests/page.tsx
│   │       └── reports/page.tsx
│   ├── components/
│   │   ├── ui/          # Button, Input, Modal, Table, Badge, Pagination
│   │   ├── layout/      # Navbar, Footer, Sidebar, TopBar, NotificationBell
│   │   ├── home/        # Hero, TopFunded, Testimonials, HowItWorks...
│   │   ├── campaigns/   # CampaignCard, CampaignFilters, ContributionForm, ReportModal
│   │   └── dashboard/   # StatCard, ReviewTable, WithdrawalForm
│   ├── guards/          # PrivateRoute.tsx, RoleGuard.tsx
│   ├── providers/       # AuthProvider.tsx, QueryProvider.tsx
│   ├── hooks/           # useAuth, useCampaigns, useNotifications
│   ├── lib/             # api.ts, firebase.ts, imgbb.ts, validators.ts
│   ├── constants/       # navigation.ts, categories.ts
│   └── types/index.ts
├── .env.example
└── README.md
```

### Server

```text
server/
├── src/
│   ├── index.ts                # exports the app for Vercel, listens locally
│   ├── app.ts                  # CORS, JSON, routes, error handler
│   ├── config/                 # env.ts, db.ts, firebase.ts, stripe.ts
│   ├── models/                 # one file per collection
│   ├── routes/                 # auth, users, campaigns, contributions,
│   │                           # payments, withdrawals, notifications, reports, stats
│   ├── controllers/            # reads the request, sends the response
│   ├── services/               # credit logic and transactions
│   │   ├── contribution.service.ts
│   │   ├── campaign.service.ts
│   │   ├── payment.service.ts
│   │   ├── withdrawal.service.ts
│   │   ├── notification.service.ts
│   │   └── email.service.ts
│   ├── middleware/             # verifyToken, requireRole, validate, errorHandler
│   ├── validators/             # Zod schemas
│   ├── constants/              # credits.ts, packages.ts
│   └── scripts/seed.ts         # admin user and sample campaigns
├── .env.example
├── vercel.json
└── README.md
```

## Getting started

You need Node.js, npm, and accounts for MongoDB Atlas, Firebase, Stripe (test mode) and imgBB. Emails also need a Gmail app password.

1. Clone this repository.
2. Run `npm install` in both `client/` and `server/`.
3. Create the environment files listed below.
4. Run the server's seed script to create the admin user and sample campaigns.
5. Start the server, then the client, with `npm run dev`.

### Environment variables

**Client: `client/.env.local`**

```env
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_IMGBB_API_KEY=
```

**Server: `server/.env`**

```env
MONGODB_URI=
JWT_SECRET=
CLIENT_URL=
FIREBASE_SERVICE_ACCOUNT_BASE64=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
EMAIL_USER=
EMAIL_APP_PASSWORD=
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

`STRIPE_WEBHOOK_SECRET` lets Stripe tell the server about payments, so buyers get their credits even if they close the tab. In Stripe, add a webhook endpoint for `<server URL>/api/v1/payments/webhook` with the event `checkout.session.completed`, then copy its signing secret. Without it the server still runs, but credits are only added when the buyer returns to the site.

Never commit these files. Values starting with `NEXT_PUBLIC_` are visible in the browser, so keep secrets on the server.
