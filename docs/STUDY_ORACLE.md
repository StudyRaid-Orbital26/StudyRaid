# Study Oracle: AI-Personalised Study Insights

Study Oracle analyses a signed-in student's stored task and focus-session history and presents personalised behavioural patterns. It uses Gemini through a Supabase Edge Function while keeping StudyRaid's deterministic Smart Task and Deadline Planner as the only task-ranking system.

## Product Boundary

| Feature | Responsibility |
| --- | --- |
| Smart Task and Deadline Planner | Ranks individual tasks and selects what the user should work on next |
| Study Oracle | Explains historical habits, module-level balance or pressure, focus quality, and planning accuracy |
| Analytics | Displays the numerical charts supporting the broader interpretation |

Study Oracle may state that a module has unusual workload pressure, but it must not select an individual task, rank tasks, or present another recommended-task control.

## Data Flow

1. `useStudyOracle` loads the caller's cached `study_insight_reports` row.
2. The Expo client invokes `generate-study-insights` with the user's Supabase session and device timezone offset.
3. `@supabase/server` validates the signed-in user and supplies an RLS-scoped client.
4. The function loads up to 56 days of focus sessions and the user's tasks.
5. Pure deterministic logic generates verified evidence facts.
6. If the source signature and validity window match the cached row, no external API call occurs.
7. Otherwise the function sends aggregate evidence to Gemini's stateless `generateContent` API.
8. Gemini returns structured JSON containing one to three interpretations and evidence references.
9. The function validates category, tone, length, evidence ownership, quantities, emoji absence, and the no-task-recommendation boundary.
10. The function attaches authoritative evidence statements, caches the report, and returns it to the app.

## Evidence Thresholds

The current MVP deliberately begins with two or three records:

- Focus-time, interruption, and planning patterns require at least two usable focus sessions.
- A time-of-day claim requires at least two sessions in the same time period.
- Module balance requires at least two module-linked sessions during the current week.
- Week-to-week consistency requires at least two sessions in both weeks.
- Workload pressure requires at least two active tasks in a module and overdue or near-term deadline evidence.
- Confidence changes from medium to high when at least three supporting records exist.

When no supported fact is available, the function caches a short collection-state report for six hours and does not call Gemini.

## Privacy and Security

- The Gemini key exists only as a Supabase project secret.
- The mobile bundle contains only the Supabase publishable key.
- The Edge Function requires a valid user JWT.
- Database reads and cache writes use the caller's RLS-scoped client.
- `study_insight_reports` allows authenticated users to select, insert, and update only their own row.
- Gemini receives aggregate module codes, counts, durations, percentages, and pattern facts. It does not receive usernames, emails, or raw task titles.
- The Gemini Interactions request uses `store=false`.
- Model output is not trusted merely because it matches the JSON schema; semantic validation runs before caching.

## Setup

Create a Gemini API key in Google AI Studio. Then link the repository to the intended Supabase project and apply migrations:

```powershell
npx supabase login
npx supabase link --project-ref your_project_ref
npx supabase db push
```

Set the server-side secrets and deploy the function:

```powershell
npx supabase secrets set GEMINI_API_KEY=your_google_ai_studio_key
npx supabase functions deploy generate-study-insights
```

Do not place `GEMINI_API_KEY` in `.env`, `.env.local`, `app.json`, `eas.json`, or any variable beginning with `EXPO_PUBLIC_`. The function uses the stable, free-tier-supported `gemini-3.5-flash` model and automatically falls back to `gemini-3.1-flash-lite` for transient provider failures.

For local Edge Function testing, use a gitignored local secret file:

```text
# supabase/functions/.env.local
GEMINI_API_KEY=your_google_ai_studio_key
```

Then run:

```powershell
npx supabase start
npx supabase functions serve generate-study-insights --env-file supabase/functions/.env.local
```

## Validation

Application and deterministic evidence tests:

```powershell
npm run typecheck
npm test
```

Edge Function type validation when Deno is available:

```powershell
deno check --config supabase/functions/generate-study-insights/deno.json supabase/functions/generate-study-insights/index.ts
```

Live verification should cover:

1. A user cannot read or update another user's cached report.
2. One session does not generate a behavioural claim.
3. Two or three suitable sessions generate a report automatically.
4. Raw task titles do not appear in the Gemini request.
5. Reopening Home reuses the cached report when history is unchanged.
6. Completing a focus session changes the source signature and regenerates the report.
7. Gemini downtime leaves a previous cached report visible when one exists.
8. The Oracle never displays a competing recommended task.

## Current Limitations

- The device's current timezone offset is used rather than a saved IANA timezone, so historical daylight-saving changes are approximate.
- Free-tier Gemini availability and quotas are controlled by Google and can change.
- Live RLS, provider failure, and deployed-function checks require a linked Supabase test project and a configured Gemini key.
- The model interprets verified aggregates but cannot establish causation from a small behavioural sample.
