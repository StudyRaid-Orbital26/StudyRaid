# StudyRaid Evaluator Instructions

This README is for milestone evaluators who want to test StudyRaid without cloning this repository, installing project dependencies, configuring Supabase, or running Expo locally.

The current prototype is distributed as an Android APK built with EAS using the `preview` build profile.

## Current Preview Build

Latest Android preview build:

```text
https://expo.dev/accounts/allahgek/projects/studyraid/builds/d34e4871-02a6-4251-80c7-50b5123c95e4
```

Direct APK download:

```text
https://expo.dev/artifacts/eas/873vFhRI1z79ECr2iJ6rTkJzvSKSoxRLQDuOs2ljghs.apk
```

QR code for downloading the APK:

![StudyRaid Android APK QR code](docs/assets/studyraid-android-apk-qr-d34e4871.png)

This QR code links to the built APK artifact, not to a local Expo development server. Evaluators can use it without cloning the repository.

If the direct APK artifact link stops working, use the EAS build page above and download the Android artifact from Expo. The APK was built from the `System_testing` branch using the `preview` profile, which produces an installable Android APK.

## Expo Development QR Code vs APK QR Code

The QR code shown by `npx expo start` is a development QR code. It is useful for the development team, but it is not the best evaluator path because it depends on:

- A local Expo server running on the developer's machine.
- The evaluator being on the same network or having a reachable tunnel.
- The project dependencies and environment variables being configured locally.
- The developer machine staying online during testing.

The QR code in this README is different. It points to the completed Android APK build, so evaluators can download and install the app directly without running the project locally.

The demo build connects to the hosted Supabase project through the app's EAS environment variables, so evaluators do not need to create a Supabase project, run SQL migrations, or provide local `.env` values.

## Option A: Test on an Android Phone

1. Open the EAS build page or scan the QR code above on an Android phone.
2. Download the APK file.
3. If Android warns that the browser cannot install unknown apps, allow installation from that browser temporarily.
4. Open the downloaded APK and install StudyRaid.
5. Launch StudyRaid from the app drawer.

## Option B: Test Without an Android Phone Using Android Studio

Evaluators who do not have an Android device can run the APK in an Android Emulator.

1. Go to the official Android Studio download page:

```text
https://developer.android.com/studio
```

2. Download and install Android Studio for the evaluator's operating system.
3. Open Android Studio.
4. Open Device Manager. In recent Android Studio versions, this is available from the welcome screen under `More Actions`, or from the top menu under `Tools`.
5. Click `Create Virtual Device`.
6. Choose a phone profile such as `Pixel 7`, `Pixel 8`, or another default Pixel device.
7. Choose a recommended Android system image. If Android Studio asks to download it, click `Download`, accept the license, and wait for the image to install.
8. Finish creating the virtual device.
9. Press the play button beside the virtual device to start the emulator.
10. Download the StudyRaid APK on the computer using the direct APK link above.
11. Install the APK into the emulator using one of these methods.

### Method 1: Drag and Drop

1. Drag the downloaded `.apk` file from the computer into the running Android Emulator window.
2. Wait for Android to install the app.
3. Open StudyRaid from the emulator app drawer.

### Method 2: Android Debug Bridge

1. Open a terminal in the folder containing the downloaded APK.
2. Run:

```bash
adb install 873vFhRI1z79ECr2iJ6rTkJzvSKSoxRLQDuOs2ljghs.apk
```

3. If the APK file has a different local filename, replace the command with that filename.
4. Open StudyRaid from the emulator app drawer.

Official Android documentation for emulator setup is available at:

```text
https://developer.android.com/studio/run/managing-avds
```

## Suggested Evaluation Flow

1. Install and open StudyRaid.
2. Sign up or log in.
3. Create three tasks with different module codes, deadlines, estimated durations, and priority levels.
4. Confirm that the dashboard shows the recommended task and ranked task list.
5. Start a raid from the recommended task.
6. Let the timer run briefly.
7. Background the app once, then return to it to trigger distraction detection.
8. Confirm that the session pauses, the combo resets, and an interruption is recorded.
9. Resume the raid and end it manually.
10. Confirm that the result screen shows boss damage, outcome, XP, and progress.
11. Return to the dashboard and open analytics.
12. Confirm that the focus session contributes to study time, module effort, and interruption insights.

## What Evaluators Should Be Able to Verify

- Authentication works against the hosted Supabase backend.
- Tasks can be created and used by the recommendation engine.
- The app ranks tasks using deadline, priority, estimated duration, and completion status.
- Focus sessions can be started from a task.
- Leaving the app during an active focus session is detected as an interruption.
- Raid results are calculated from focused time and interruptions.
- XP, level, streak, and analytics screens update after a saved session.

## Local Setup and Build Commands

Install dependencies:

```bash
npm install
```

Create an environment file:

```powershell
Copy-Item .env.example .env
```

Fill in `.env`:

```text
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
```

Run the Supabase schema:

1. Create a Supabase project.
2. Open the SQL Editor.
3. Run `supabase/schema.sql`.
4. Confirm `profiles`, `tasks`, `focus_sessions`, `raid_sessions`, and `user_progress` exist.
5. Confirm RLS is enabled and policies are present.

Start Expo:

```bash
npx expo start --clear
```

Run TypeScript validation:

```bash
npm run typecheck
```

Create an Android preview APK:

```bash
npx eas-cli build --platform android --profile preview
```

If local certificate issues affect EAS CLI on this machine, use:

```powershell
$env:NODE_OPTIONS='--use-system-ca'
npx eas-cli build --platform android --profile preview
```
