# LeadFinder — Internal Lead Discovery Tool

## Setup

### 1. Run the SQL schema in Supabase
Go to: **Supabase Dashboard → SQL Editor → New Query**
Paste the contents of `database/schema.sql` and click **Run**.

### 2. Install dependencies
```bash
npm install
npx playwright install chromium
```

### 3. Environment variables
The `.env.local` file is pre-configured with your Supabase credentials.

### 4. Run locally
```bash
npm run dev
```
Open http://localhost:3000

### 5. Deploy to Vercel
```bash
npx vercel --prod
```
Add these environment variables in Vercel dashboard:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`  
- `SUPABASE_SERVICE_ROLE_KEY`

> **Note on Playwright + Vercel:** Vercel Serverless Functions have a 300s timeout and limited memory.
> For production scraping, consider using a dedicated server or Railway/Render instead.
> Alternatively, run the scraper locally and only use Vercel for the frontend/API.

## Features
- Google Maps business discovery
- Multi-stage email discovery (Homepage → Contact → About → Footer → Privacy → ToS → Sitemap → FAQ → Search Engine)
- Social media profile extraction (Instagram, Facebook, LinkedIn, TikTok, X, YouTube, Pinterest, Threads, WhatsApp, Telegram)
- Contact form discovery (Contact, Inquiry, Support, Quote, Appointment, Consultation, Lead)
- Contact completeness scoring (0–100)
- Saved lists
- CSV / JSON export with field selection
- Search history
