# YourTube

A YouTube like site where you can upload and watch videos, comment like, save, pay for a plan, download videos, and watch together with friends over a live video call.

Live demo: https://yourtube.vidit.me. It runs on free hosting, so the first load after a quiet period can take about a minute while the server wakes up. All payments are test payments.

---

## What it can do

**Basics**
- Sign in with Google, or with an email and password
- Create a channel and upload videos (up to 50 MB each, optionally marked Premium)
- Watch, search, like, save to Watch later, and see your history
- Subscribe to channels, with real subscriber counts
- Videos show their duration and a description. The channel owner can edit the description later
- Every account gets its own avatar. Google accounts use their Google photo, and email accounts get a generated one with their initials. The same avatar is used for the channel

**Comments**
- Write comments in any language, and translate any comment into your language (Gemini API).
- Shows username and time. Location (state and country only) is optional and off by default.
- Spam, abusive words and repeated symbols are blocked automatically.
- Like, dislike and report. Reported comments are held for review, never deleted automatically.
- An admin page lists reported comments where you can keep or delete them.

**Plans and payments**

| Plan | Price (test) | Watch time per video | Downloads per day | Ads |
|---|---|---|---|---|
| Free | ₹0 | 5 min | 1 | Yes |
| Bronze | ₹49 | 7 min | 3 | Yes |
| Silver | ₹99 | 10 min | 5 | No |
| Gold | ₹199 | Unlimited | Unlimited | No |

- Pay with Razorpay (test mode). The plan is updated after the payment is verified, and an invoice email is sent
- Premium videos need a paid plan
- Downloads are saved inside the browser. Gold users can also save the file to their device

**Security and personalisation**
- Light theme when you log in between 10:00 and 12:00 IST, dark theme otherwise. You can change it manually
- A one-time code (OTP) by email when you use a new device, or log in from a new city or state, or create a new account
- The server checks your sign-in on every request

**Player**
- Custom player with play/pause, 10 second skip, volume, full screen, seek bar, time and duration, loading spinner and next video with a countdown
- On Android phones, full screen rotates to landscape for wide videos. iPhones use the native player
- Double tap left or right on a phone to skip 10 seconds
- Keyboard: Space, Left and Right arrows, `F` for full screen, `M` for mute

**Watch party** (hosting needs Silver or Gold)
- Invite link, with play, pause and seek synced for everyone
- Chat, participant list, and a video call with mute, camera on/off, screen share and leave
- Everyone can leave. The host can end the party for everybody
- The host can record the session, saved on the host's computer only. Everyone is told when recording starts

---

## Tech stack

| Part | Technology |
|---|---|
| Frontend | Next.js 16 (pages router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Inter font, lucide-react, sonner |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB Atlas |
| Login | Firebase Authentication (Google and Email/Password) |
| Video storage | Multer receives the file, then it is stored in MongoDB (GridFS). Small videos are cached in the server's memory |
| Real time | Socket.IO (rooms, sync, chat) and WebRTC (calls) |
| Payments | Razorpay (test mode) |
| Emails | Resend (invoices and OTP codes) |
| Translation | Google Gemini API |
| Location lookup | BigDataCloud free client API |
| Call relay | Cloudflare Realtime TURN (optional) |
| Hosting | Vercel (website) and Render (backend) |

---

## Folder layout

```
.
├── server/                 Backend (Express)
│   ├── index.js            Starts the server
│   ├── Modals/             Database models
│   ├── controllers/        The actual logic
│   ├── routes/             URL paths
│   └── filehelper/         Helpers: security gate, sockets, video storage, comment filter, plans, avatars
└── yourtube/               Frontend (Next.js)
    └── src/
        ├── pages/          Every page of the site
        ├── components/     Buttons, player, comments, header, and so on
        └── lib/            Login, firebase, axios, offline downloads, subscriptions
```

---

## Before you start

You need free accounts for these services. Do them in the order you want, but you need the keys before the app fully works.

| Service | What it is for | Needed? |
|---|---|---|
| MongoDB Atlas | Stores everything | Yes |
| Firebase | Sign-in | Yes |
| Razorpay | Test payments | For plans |
| Resend | Sends OTP and invoice emails | Yes, sign-in uses OTP |
| Google AI Studio | Gemini key for translation | For translate |
| Cloudflare | Relay for calls across networks | Optional |

You also need **Node.js 20 or newer** and **Git** installed. Check with:

```bash
node -v
git --version
```

---

## Setup, step by step

### Step 1. Get the code

```bash
git clone <your-repository-url> yourtube
cd yourtube
```

### Step 2. Install packages

```bash
cd server
npm install
cd ../yourtube
npm install
cd ..
```

### Step 3. Create the database (MongoDB Atlas)

1. Sign up at mongodb.com/atlas and create a free cluster.
2. Create a database user with a username and password. Remember both.
3. Open **Network Access** and add your IP address. If your IP changes often, you can allow `0.0.0.0/0` for a demo. Use a strong password if you do.
4. Click **Connect → Drivers** and copy the connection string. It starts with `mongodb+srv://`. The free cluster has 512 MB, and uploaded videos are stored in it, which is why each video is limited to 50 MB.
5. Put your password in it and add `/yourtube` before the `?`, for example:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/yourtube?retryWrites=true&w=majority
   ```

If your password has special characters like `@` or `#`, URL-encode them.

### Step 4. Set up Firebase (sign-in)

1. Go to console.firebase.google.com and create a project.
2. Go to **Authentication → Sign-in method** and enable **Google** and **Email/Password**.
3. Go to **Authentication → Settings → Authorized domains** and make sure `localhost` is there. Add your website address here later too.
4. Go to **Project settings → General**, add a **Web app**, and copy the `firebaseConfig` it shows.
5. Open `yourtube/src/lib/firebase.js` and replace the values in `firebaseConfig` with yours.
6. Keep the `apiKey` value handy. The backend needs the same one in Step 9.

The Firebase web config is not secret, since every browser receives it. Your `server/.env` is the part that must stay private.

### Step 5. Razorpay test keys

1. Sign up at razorpay.com and switch the dashboard to **Test Mode**.
2. Go to **Account & Settings → API Keys** and generate a key.
3. Copy the **Key ID** (starts with `rzp_test_`) and the **Key Secret**.

No KYC is needed for test mode. When the payment window opens, choose **Card** and use one of these test cards:

| Network | Card number | Type | Category | Notes |
|---|---|---|---|---|
| Visa | `4100 2800 0000 1007` | Debit | Consumer | Use a random CVV and any future date |
| Mastercard | `5555 5100 0008 1006` | Credit | Business | Use a random CVV and any future date |

No real money moves in test mode.

### Step 6. Email with Resend

1. Sign up at resend.com.
2. Add a domain you own under **Domains**, and add the DNS records it shows. A subdomain such as `yourtube.yourdomain.com` works well.
3. Wait until it shows as verified, then create an API key with sending access.
4. Choose an address on that domain for `EMAIL_FROM`, for example `YourTube <billing@yourtube.yourdomain.com>`.

Without a verified domain, Resend only lets you send test emails to your own address. OTP codes for other users won't arrive.

### Step 7. Gemini key (translation)

1. Go to aistudio.google.com and create an API key.
2. Copy it. The free tier is enough, but it has rate limits.

### Step 8. Cloudflare TURN (optional)

Calls work between devices on the same network without this. If friends join from a different network, add it:

1. In the Cloudflare dashboard, open **Realtime → TURN** and create a TURN key.
2. Copy the **Token ID** and **API Token**. The API token is shown only once.

### Step 9. Create `server/.env`

Create a file named `.env` inside the `server` folder and paste this, replacing every value:

```env
PORT=5000
DB_URL=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/yourtube?retryWrites=true&w=majority

FIREBASE_API_KEY=the_apiKey_from_firebase.js

ADMIN_EMAIL=you@example.com

RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxx

RESEND_API_KEY=re_xxxxxxxx
EMAIL_FROM=YourTube <billing@yourtube.yourdomain.com>

GEMINI_API_KEY=xxxxxxxx

# Optional
GEMINI_MODEL=gemini-3.5-flash-lite
CF_TURN_KEY_ID=
CF_TURN_API_TOKEN=
```

What each one does:

| Variable | Meaning |
|---|---|
| `PORT` | Port the backend runs on. Leave as 5000 |
| `DB_URL` | MongoDB connection string from Step 3 |
| `FIREBASE_API_KEY` | The `apiKey` from your Firebase config. The server uses it to check sign-ins |
| `ADMIN_EMAIL` | The email you sign in with that should see the **Reported comments** page. Must match exactly |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Test keys from Step 5 |
| `RESEND_API_KEY` | Resend key from Step 6 |
| `EMAIL_FROM` | Sender address on your verified domain |
| `GEMINI_API_KEY` | Key from Step 7 |
| `GEMINI_MODEL` | Optional. Change it if Google retires the default model |
| `CF_TURN_KEY_ID` / `CF_TURN_API_TOKEN` | Optional TURN relay from Step 8 |

Variable names are case-sensitive, so `ADMIN_EMAIL` is not the same as `ADMIN_EMAIl`.

**Never commit this file.** It is listed in `.gitignore`.

### Step 10. Create `yourtube/.env.local`

Create `.env.local` inside the `yourtube` folder:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
```

This tells the website where the backend is. It must include `http://` or `https://`, with no quotes and no trailing slash.

### Step 11. Start everything

Open two terminals.

**Terminal 1, the backend:**

```bash
cd server
node index.js
```

You should see `server running on port 5000` and `Mongodb connected`.

**Terminal 2, the website:**

```bash
cd yourtube
npm run dev
```

Open **http://localhost:3000**.

### Step 12. First sign-in

1. Click **Sign in** and use Google, or **Other sign-in options** for email and password.
2. A 6-digit code is emailed to you. Enter it. This happens on every new device, and when your city changes.
3. Create a channel from the profile menu, then upload a small mp4.

---

## Trying the features

**Use two accounts.** Open a private window to sign in as a second user. If you use email sign-up, a catch-all address on your domain gives you plenty of test emails.

**Change a plan for testing.** In the Atlas data browser, open the `users` collection and edit the `plan` field to `free`, `bronze`, `silver` or `gold`.

**Reset downloads.** Delete your records in the `downloads` collection.

**Watch the limits quickly.** In `server/filehelper/plans.js`, lower `minutes` for a plan. Restart the backend afterwards, then change it back.

**Review reported comments.** Sign in as `ADMIN_EMAIL`, open the profile menu, and click **Reported comments**.

**Watch party.** Sign in as a Silver or Gold user, open a video, click **Watch party**, copy the invite link, and open it as another user. Then click **Join call**. Use **Leave** to go back, or **End party** (host only) to close it for everyone.

**Test payments.** Open **Plans**, click Upgrade, and pay with one of the test cards from Step 5.

**Subscriptions.** Sign in as a second user and subscribe to the first user's channel. The count updates on the channel page and under the video.

---

## Testing on a phone or another device

Browsers allow the camera and microphone only on `localhost` or over HTTPS. To test from a phone, use a free Cloudflare quick tunnel. It needs no account.

1. Install `cloudflared` from Cloudflare's downloads page.
2. Start the backend, then run `cloudflared tunnel --url http://localhost:5000`. Copy the address it prints.
3. Put that address in `yourtube/.env.local` as `NEXT_PUBLIC_BACKEND_URL`.
4. Build and start the site:
   ```bash
   cd yourtube
   npm run build
   npm start
   ```
5. In a third terminal, run `cloudflared tunnel --url http://localhost:3000` and open that address on your phone.

The addresses change every time you restart a tunnel. When the backend address changes, update `.env.local` and rebuild the site. On the phone, use email sign-in, because Google sign-in needs the temporary address added to Firebase's authorized domains.

---

## Deploying for free (Vercel and Render)

The website goes on Vercel and the backend goes on Render. Both have free plans. Deploy the backend first, because the website needs its address.

### Backend on Render

1. Push the repository to GitHub.
2. In Render, click **New → Web Service** and pick the repository.
3. Set **Root Directory** to `server`, **Build Command** to `npm install` and **Start Command** to `node index.js`. Choose the free plan.
4. Under **Environment**, add every variable from the `server/.env` in Step 9.
5. Use a **separate database** for the hosted version. Change the name in `DB_URL`, for example `.../yourtube-demo?...`, so your test data stays out of it.
6. In Atlas **Network Access**, allow `0.0.0.0/0`, because Render's addresses change.
7. Deploy. Opening the service address should show that the backend is working.

### Website on Vercel

1. In Vercel, click **Add New → Project** and import the same repository.
2. Set **Root Directory** to `yourtube`. Leave the framework as Next.js.
3. Under **Environment Variables**, add `NEXT_PUBLIC_BACKEND_URL` with the Render address. It must start with `https://` and have no slash at the end.
4. Deploy. After you change this variable later, redeploy, because the value is built into the site.
5. Add the website's address under Firebase **Authorized domains**.

Vercel may put preview deployments behind a login. If other people need to open the site, check **Settings → Deployment Protection**.

### Things to know about free hosting

- Render's free plan sleeps after about 15 minutes without visitors. The first request afterwards takes around a minute. A free pinger such as cron-job.org, calling `/video/getall` every 10 minutes, keeps it awake while people are reviewing it.
- Videos load in pieces and can buffer on a slow free server. Small, compressed videos start fastest.
- Watch parties are kept in memory, so a server restart ends them. Calls between different networks need the Cloudflare TURN keys from Step 8.

---

## Troubleshooting

| Problem | What to check |
|---|---|
| `Invalid scheme, expected connection string to start with "mongodb://"` | `DB_URL` in `server/.env` is missing or still a placeholder |
| Server stops with a MongoDB timeout | Your IP isn't allowed in Atlas **Network Access** |
| Videos don't load or "Network Error" | Is the backend running? Does `NEXT_PUBLIC_BACKEND_URL` match? Did you restart the frontend after changing it? |
| Login says "Could not sign in" | `FIREBASE_API_KEY` is wrong, or email sending failed. Check the backend terminal |
| No OTP email | Resend domain not verified, or `EMAIL_FROM` isn't on that domain |
| Google sign-in error `auth/unauthorized-domain` | Add the site's domain under Firebase **Authorized domains** |
| "Admins only" page | `ADMIN_EMAIL` doesn't exactly match your sign-in email, or the backend wasn't restarted |
| Payment popup does nothing | Wrong Razorpay keys, or you are in Live mode instead of Test mode |
| Translate fails | Wrong `GEMINI_API_KEY`, or the free quota is used up. Check the backend terminal |
| Camera or microphone blocked | Use `localhost` or HTTPS, and allow permissions in the browser |
| Call doesn't connect across networks | Add the Cloudflare TURN keys from Step 8 |
| Site loads but nothing works after deploying | `NEXT_PUBLIC_BACKEND_URL` is missing `https://`, has a slash at the end, or you did not redeploy after changing it |
| Vercel blocks the deploy because Next.js is vulnerable | Update it with `npm install next@latest react@latest react-dom@latest` inside `yourtube`, then push |
| Google sign-in popup closes by itself | The site's address is not under Firebase **Authorized domains** |
| Videos buffer for a while before playing | The free server is slow or just woke up. Use small videos and try again |
| Old videos show but will not play | They were uploaded before videos moved into MongoDB. Upload them again |
| Two accounts have the same avatar | Sign in again once. Email accounts get their generated avatar on the next sign-in |

---

## Contact

email me at mail@vidit.me [ mail AT vidit DOT me].
