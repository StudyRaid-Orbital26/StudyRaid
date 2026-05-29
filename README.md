# StudyRaid

StudyRaid is a mobile study productivity app for NUS Orbital 2026. The final project aims to help students plan academic tasks, run focus sessions, earn XP and streak progress, join cooperative dungeon raids, view analytics, and receive personalised study insights.

This repository currently contains the Milestone 1 technical proof of concept. The goal is not to build the full final app yet. The goal is to prove that the Expo React Native frontend can connect to Supabase Auth and Supabase PostgreSQL with user-specific task persistence.

## Milestone 1 Scope

For Milestone 1, StudyRaid supports:

- Email and password registration.
- Email and password login.
- Persisted login session using AsyncStorage.
- Simple authenticated dashboard.
- Display of the logged-in user's email.
- Academic task creation.
- Task persistence in Supabase PostgreSQL.
- Retrieval of only the logged-in user's tasks.
- Task deletion.
- Logout.
- Logging back in and seeing previously created tasks.

The Milestone 1 scope intentionally excludes:

- Focus timers.
- Dungeon raids.
- XP and streaks.
- Cooperative raid groups.
- Analytics dashboards.
- AI or personalised insights.
- Advanced styling or complex navigation.

## Tech Stack

- Expo React Native
- TypeScript
- Supabase Auth
- Supabase PostgreSQL
- Supabase Row Level Security
- `@supabase/supabase-js`
- `@react-native-async-storage/async-storage`
- `react-native-url-polyfill`

## Project Structure

```text
.
├── App.tsx
├── app.json
├── babel.config.js
├── docs/
│   └── PRD.md
├── lib/
│   └── supabase.ts
├── package.json
├── supabase/
│   └── schema.sql
└── tsconfig.json
```

## Setup Instructions

1. Install dependencies.

```bash
npm install
```

2. Create a local environment file.

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

3. Fill in `.env`.

```text
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
```

Do not put the Supabase service role key in this app. Frontend code should only use the publishable or anon key.

## Supabase Setup

1. Create a Supabase project.
2. Go to Project Settings > API.
3. Copy the project URL into `EXPO_PUBLIC_SUPABASE_URL`.
4. Copy the publishable key or anon public key into `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Go to SQL Editor.
6. Open `supabase/schema.sql` from this repository.
7. Run the SQL script.

The schema creates a `public.tasks` table and enables Row Level Security.

```sql
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  module_code text,
  due_at date,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
```

The RLS policies ensure that users can only view, create, update, and delete their own tasks.

## Running the App

Start the Expo development server:

```bash
npx expo start
```

Then open the app using Expo Go, an Android emulator, an iOS simulator, or the web option if your local setup supports it.

## Current Features

### Authentication

`App.tsx` supports registration, login, logout, and saved session loading. Session persistence is configured in `lib/supabase.ts` using AsyncStorage.

### Task Persistence

Logged-in users can create tasks with a title, module code, and due date. The app saves tasks to Supabase and retrieves them from the `tasks` table.

### Row Level Security

The SQL schema enables RLS and includes policies that restrict task access to the task owner.

## Future Features

After Milestone 1, the app can be extended with:

- Full task manager with edit status, priority, and estimated duration.
- Task recommendation engine.
- Focus session timer.
- Distraction detection with React Native AppState.
- XP, levels, and streaks.
- Solo dungeon raid boss system.
- Cooperative raid groups with Supabase Realtime.
- Analytics dashboard.
- Personalised study insights.

