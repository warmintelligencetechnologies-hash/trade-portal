# Trade Portal — Setup Guide

## 1. Supabase

1. Create a free project at https://supabase.com
2. Go to **SQL Editor → New Query**, paste the contents of `supabase/schema.sql`, and run it.
3. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role** secret key → `SUPABASE_SERVICE_KEY`

---

## 2. Generate an API Key

The EA and API share a secret key. Generate one:

```
openssl rand -hex 32
```

Or use any strong random string. Save it — you'll need it in two places.

---

## 3. Deploy to Vercel

1. Install the [Vercel CLI](https://vercel.com/docs/cli): `npm i -g vercel`
2. From the `web/` folder:
   ```
   npm install
   vercel
   ```
3. In the Vercel dashboard for your project → **Settings → Environment Variables**, add:
   | Name | Value |
   |------|-------|
   | `SUPABASE_URL` | your Supabase project URL |
   | `SUPABASE_SERVICE_KEY` | your Supabase service role key |
   | `EA_API_KEY` | the key you generated above |

4. Redeploy: `vercel --prod`

Your site is now live at `https://your-app.vercel.app`.

---

## 4. MT5 Expert Advisor

1. Copy `ea/TradePortal.mq5` to your MT5 `MQL5/Experts/` folder.
2. In MetaEditor, open the file and press **F7** to compile.
3. In MT5, go to **Tools → Options → Expert Advisors** and add your Vercel URL
   (e.g. `https://your-app.vercel.app`) to the **Allowed URLs** list.
4. Drag the EA onto any chart. Set the inputs:
   - **API Base URL**: `https://your-app.vercel.app`
   - **EA API Key**: the key you generated above
   - **Poll interval**: 5 (seconds)

---

## How It Works

```
Browser form  →  POST /api/submit-trade  →  Supabase (status: pending)
                                                  ↑
MT5 EA  ←  GET /api/pending-trade (every 5s)  ←──┘
   ↓
Places limit order in MT5
   ↓
POST /api/execute-trade  →  Supabase (status: executed)
```

- **One pending trade per pair**: submitting a second trade for the same pair while one is pending returns a 409 error.
- **20-minute cooldown**: after the EA places a trade on a pair, it ignores new requests for that pair for 20 minutes (tracked in EA memory, resets on EA restart).
- **API key**: only the EA (which knows `EA_API_KEY`) can poll or mark trades — the form does not need the key.
