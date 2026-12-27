# SproutFund Server

The REST API for SproutFund, a crowdfunding platform that runs on credits. It is the only part of the project that changes credits, roles or statuses.

**Stack:** Node.js, Express 5, TypeScript, MongoDB with Mongoose, Zod, Firebase Admin, Stripe, Nodemailer. Hosted on Vercel.

## Setup

You need Node.js 20 or newer, and:

- **MongoDB:** a MongoDB Atlas database. Credit changes use transactions, so a plain local `mongod` does not work; it must be a replica set.
- **Firebase:** a project with Email/Password and Google sign-in turned on, and a service account key.
- **Stripe:** a secret key in test mode.
- **Gmail:** an account with an app password, for sending emails.

In the `server/` folder:

1. Run `npm install`.
2. Copy `.env.example` to `.env` and fill it in. See the next section.
3. Run `npm run seed` to create the admin, two demo users and sample campaigns.
4. Run `npm run dev`. The API starts on `http://localhost:5000`.
5. Open `http://localhost:5000/api/v1/health`. It answers `"database": "connected"` when the database works.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API and restarts it when a file changes |
| `npm run build` | Checks the types and compiles to `dist/` |
| `npm start` | Runs the compiled API |
| `npm run seed` | Adds the admin, demo users and campaigns that are missing |
| `npm test` | Runs all tests on a temporary in-memory database, without your `.env` |

The seed gives the admin and both demo users the password in `ADMIN_PASSWORD`. Running it again resets their passwords to that value.

## Environment variables

The server does not start if a required one is missing. Never commit `.env`.

| Name | Required | Value |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Connection string, including the database name |
| `JWT_SECRET` | Yes | A long random text that signs login tokens |
| `CLIENT_URL` | Yes | Address of the website, without a slash at the end. Only this address may call the API from a browser |
| `FIREBASE_SERVICE_ACCOUNT_BASE64` | Yes | The service account JSON file, encoded as Base64 |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | No | Signing secret of the Stripe webhook. See below |
| `EMAIL_USER` | Yes | Gmail address that sends the emails |
| `EMAIL_APP_PASSWORD` | Yes | App password of that Gmail account |
| `ADMIN_EMAIL` | Yes | Email of the admin the seed creates |
| `ADMIN_PASSWORD` | Yes | Password for the seeded accounts. Use one you use nowhere else |
| `PORT` | No | Local port, `5000` if not set |

These print a value for `JWT_SECRET`, and the Base64 text of a service account file:

```bash
node -p "crypto.randomBytes(32).toString('hex')"
node -p "fs.readFileSync('service-account.json', 'base64')"
```

### Stripe webhook

With the webhook, buyers get their credits even if they close the tab after paying. Without it, credits are only added when the buyer returns to the website.

In Stripe, add a webhook endpoint for `<server URL>/api/v1/payments/webhook` with the event `checkout.session.completed`, then save its signing secret as `STRIPE_WEBHOOK_SECRET`.

## API

Every path starts with `/api/v1`. Private routes need the header `Authorization: Bearer <token>`, with the token from `POST /auth/session`. It is valid for 7 days.

**Access:** *Public* needs no login, *Any user* needs a login, and the others need that role.

### Login and users

| Method | Path | Access | What it does |
| --- | --- | --- | --- |
| POST | `/auth/session` | Public | Swaps a Firebase ID token for a login token. Creates new users, who need a verified email and a role |
| GET | `/users/me` | Any user | Your own account and credits |
| GET | `/users` | Admin | All users |
| PATCH | `/users/:id/role` | Admin | Changes a role: `supporter`, `creator` or `admin` |
| PATCH | `/users/:id/status` | Admin | Sets `active` or `suspended` |
| DELETE | `/users/:id` | Admin | Removes a user, and refunds the supporters of their campaigns |

### Campaigns

| Method | Path | Access | What it does |
| --- | --- | --- | --- |
| GET | `/campaigns` | Public | Approved campaigns that have not ended. Filters: `search`, `category`, `minGoal`, `maxGoal`, `deadlineBefore`, `sort`, `page`, `limit` |
| GET | `/campaigns/top` | Public | The 6 campaigns that raised the most |
| GET | `/campaigns/:id` | Public | One approved campaign |
| POST | `/campaigns` | Creator | Adds a campaign, which waits for an admin |
| GET | `/campaigns/mine` | Creator | Your campaigns |
| PATCH | `/campaigns/:id` | Creator | Edits the title, story or reward of your campaign |
| GET | `/campaigns/all` | Admin | All campaigns. Filter: `status` |
| PATCH | `/campaigns/:id/status` | Admin | Sets `approved`, `rejected` or `suspended` |
| DELETE | `/campaigns/:id` | Creator, Admin | Deletes a campaign and refunds its supporters. Creators can only delete their own |

`sort` is `newest`, `ending_soon`, `most_funded`, `goal_low` or `goal_high`.

### Contributions

| Method | Path | Access | What it does |
| --- | --- | --- | --- |
| POST | `/contributions` | Supporter | Contributes credits, which are held until the creator decides |
| GET | `/contributions/mine` | Supporter | Your contributions. Filters: `status`, `page`, `limit` |
| GET | `/contributions/review` | Creator | Contributions waiting for your decision |
| PATCH | `/contributions/:id/approve` | Creator | Adds the credits to the campaign |
| PATCH | `/contributions/:id/reject` | Creator | Returns the credits to the supporter |

### Payments and withdrawals

| Method | Path | Access | What it does |
| --- | --- | --- | --- |
| POST | `/payments/checkout` | Supporter | Returns a Stripe payment page for a credit package |
| POST | `/payments/confirm` | Supporter | Adds the credits of a paid session, once |
| GET | `/payments/mine` | Supporter | Your purchases |
| POST | `/payments/webhook` | Stripe | Adds the credits when Stripe reports a payment, once |
| POST | `/withdrawals` | Creator | Requests a withdrawal, in multiples of 20 credits. You need at least 200 available. 20 credits are worth $1 |
| GET | `/withdrawals/mine` | Creator | Your withdrawals. Filter: `status` |
| GET | `/withdrawals/pending` | Admin | Withdrawals waiting for approval |
| PATCH | `/withdrawals/:id/approve` | Admin | Approves a withdrawal. Only records it; no real money moves |

Packages: `credits_100` ($10), `credits_300` ($25), `credits_800` ($60) and `credits_1500` ($110).

### Notifications, reports and numbers

| Method | Path | Access | What it does |
| --- | --- | --- | --- |
| GET | `/notifications` | Any user | Your 50 newest notifications |
| PATCH | `/notifications/read` | Any user | Marks yours as read |
| POST | `/reports` | Supporter, Creator | Reports a campaign, once per person |
| GET | `/reports` | Admin | All reports |
| PATCH | `/reports/:id` | Admin | Closes a report as `resolved` or `dismissed` |
| GET | `/stats/public` | Public | Totals for the home page |
| GET | `/stats/dashboard` | Any user | Totals for your role |
| GET | `/health` | Public | Whether the API and database work |

### Answers

```jsonc
{ "data": {}, "meta": { "page": 1, "limit": 12, "total": 40, "totalPages": 4 } } // meta only on lists with pages
{ "message": "You do not have enough credits", "code": "INSUFFICIENT_CREDITS" }  // errors
```

| Status | Meaning |
| --- | --- |
| 400 | The request is not valid |
| 401 | Not logged in, or the login has expired |
| 403 | Not allowed: wrong role, suspended account or unverified email |
| 404 | Not found |
| 409 | Not possible right now, such as too few credits or an already reviewed contribution |
| 429 | Too many requests |
| 500, 503 | A problem on the server, or something it needs is not available |

### Good to know

- **Retries:** new campaigns, contributions and withdrawals accept an optional `request_id` of 16 to 64 letters, digits, `-` or `_`. Sending the same ID again returns the first result instead of saving it twice.
- **Suspension:** while a creator or campaign is suspended, nobody can contribute, and the creator can only reject contributions. A suspended creator cannot withdraw or be paid.
- **Limits:** each IP address can make 30 changes in 15 minutes to each of `/auth`, `/payments` and `/reports`, and 100 to `/contributions`. The Stripe webhook is not limited.

## Deploy to Vercel

1. Create a Vercel project from this repository, with `server` as its root directory.
2. Add the environment variables above, with `CLIENT_URL` set to the live website. `PORT` is not needed.
3. In MongoDB Atlas, allow access from any IP address, because Vercel's addresses change.
4. Deploy, then open `<server URL>/api/v1/health`.
5. Add the Stripe webhook, save its secret and deploy again.
6. Set `NEXT_PUBLIC_API_URL` in the client to `<server URL>/api/v1`, and add the website's domain to the authorized domains in Firebase.
