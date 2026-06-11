# StudyRaid

StudyRaid is a mobile study productivity app for NUS Orbital 2026. The final project aims to help students plan academic tasks, run focus sessions, earn XP and streak progress, join cooperative dungeon raids, view analytics, and receive personalised study insights.

This repository contains the current StudyRaid prototype for Orbital milestone evaluation. The prototype proves that the Expo React Native frontend can connect to Supabase Auth and Supabase PostgreSQL with user-specific task persistence, profile display, and an early focus-session flow.

## Prototype Scope

The current StudyRaid prototype supports:

- Email and password registration.
- Email and password login.
- Persisted login session using AsyncStorage.
- Username collection during registration.
- Authenticated dashboard with username display.
- Academic task creation.
- Task persistence in Supabase PostgreSQL.
- Retrieval of only the logged-in user's tasks.
- Task deletion.
- Basic focus timer.
- Focus-session saving in Supabase PostgreSQL.
- Logout.
- Logging back in and seeing previously created tasks.

The current prototype intentionally excludes:

- Dungeon raids.
- XP and streaks.
- Cooperative raid groups.
- Analytics dashboards.
- AI or personalised insights.
- Advanced styling or complex navigation.

## Tech Stack

- Expo React Native SDK 54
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
|-- App.tsx
|-- app.json
|-- babel.config.js
|-- docs/
|   `-- PRD.md
|-- lib/
|   `-- supabase.ts
|-- package.json
|-- supabase/
|   `-- schema.sql
`-- tsconfig.json
```

## Evaluator Demo Instructions

Evaluators can test the prototype without cloning this repository by installing the Android preview build:

```text
https://expo.dev/accounts/allahgek/projects/studyraid/builds/bb434340-6a7d-4dcc-a14b-334267af4a86
```

Use this test account:

```text
Email: <INSERT_TEST_EMAIL>
Password: <INSERT_TEST_PASSWORD>
```

Suggested demo flow:

1. Install and open the preview build.
2. Log in with the test account.
3. Create a task with a title, module code, and due date.
4. Log out.
5. Log back in.
6. Confirm task persistence.
7. Try the focus timer.
8. Confirm there is no crash when a focus session ends.

The no-clone demo uses the team's hosted Supabase project, so evaluators do not need to set up environment variables, run SQL scripts, install dependencies, or clone this repository.

## Supabase Auth Settings for Demo

For easiest evaluator testing, Supabase email confirmation can be temporarily disabled in the Supabase dashboard under Authentication settings.

If email confirmation is enabled, the app tells newly registered users to confirm their email before logging in.

Do not use Supabase service role keys in the frontend. The app should only use the Supabase project URL and publishable or anon key.

## Local Setup

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Fill in `.env`:

```text
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
```

## Supabase Setup

1. Create a Supabase project.
2. Go to Project Settings > API.
3. Copy the project URL into `EXPO_PUBLIC_SUPABASE_URL`.
4. Copy the publishable key or anon public key into `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Go to SQL Editor.
6. Open `supabase/schema.sql` from this repository.
7. Run the SQL script.

The schema creates:

- `public.profiles`
- `public.tasks`
- `public.focus_sessions`

The schema also enables Row Level Security on all three tables, creates policies so users can only access their own rows, and adds an auth trigger that creates a profile when a new Supabase Auth user is created.

## Running the App Locally

Start the Expo development server:

```bash
npx expo start --clear
```

If local network or certificate issues prevent Expo from starting normally, use:

```bash
npx expo start --offline --clear
```

Then open the app using Expo Go, an Android emulator, or an iOS simulator.

## Build Commands

Run the TypeScript checker:

```bash
npm run typecheck
```

Start the Expo development server:

```bash
npx expo start --clear
```

Log in to EAS before building if needed:

```bash
npx eas-cli login
```

Configure EAS if the project has not already been configured:

```bash
npx eas-cli build:configure
```

Create an Android preview APK for internal evaluator testing:

```bash
npx eas-cli build --platform android --profile preview
```

Use the Android APK preview first because it is the easiest format for evaluators to install. After the build finishes, copy the EAS build link into the evaluator section above.

## Current Features

### Authentication

`App.tsx` supports registration, login, logout, and saved session loading. Session persistence is configured in `lib/supabase.ts` using AsyncStorage. Registration sends the username through Supabase auth metadata so the database trigger can create the profile even when email confirmation is enabled.

### Task Persistence

Logged-in users can create tasks with a title, module code, and due date. The app saves tasks to Supabase and retrieves them from the `tasks` table.

### Focus Sessions

Logged-in users can start and stop a basic focus timer. Completed focus sessions are saved to the `focus_sessions` table.

### Row Level Security

The SQL schema enables RLS and includes policies that restrict profile, task, and focus-session access to the owner.

## Future Features

After this prototype, the app can be extended with:

- Full task manager with edit status, priority, and estimated duration.
- Task recommendation engine.
- Distraction detection with React Native AppState.
- XP, levels, and streaks.
- Solo dungeon raid boss system.
- Cooperative raid groups with Supabase Realtime.
- Analytics dashboard.
- Personalised study insights.
