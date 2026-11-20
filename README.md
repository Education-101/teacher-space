# EduManage Teacher

The teacher app of EduManage (Expo + React Native + TypeScript). It uses the
same server as the desktop app (`Education-Desktop/server`).

| Tab | What the teacher does |
|---|---|
| My lessons | the day's lessons from the timetable (week A / B included); the lesson going on now (or next) on top; any other day with the arrows |
| A lesson | the class list: everyone starts present, tap a student for absent, tap again for late, then **Save attendance**; the exit icon sends a student out of class with a reason |
| Equipment | report something broken in a room: the room (today's lesson room first), the equipment from the room's list or *Other*, what is wrong, a photo; then follow the school's answer |
| Notices | the school's answers to the reports |
| Settings | language, password, signing out |

What happens next:

- An **absence** or a **late arrival** notifies the student's parents (and the
  student) in the student/parent app, and appears in the desktop app under
  *Student feedback*.
- **Sending a student out** notifies the parents with the reason, and shows as
  *new* in the desktop app's *Student feedback*.
- A **report** appears in the desktop app's *Equipment reports*; when the
  school changes its status or answers, the teacher gets a notice.

Attendance is taken on the day of the lesson, for the teacher's own lessons
only; after that, the school corrects it in the desktop app.

The teacher's account is made by the school in the desktop app (Teachers → the
phone icon → *Create account*); the app asks for a new password at the first
sign-in. English, French and Arabic (right to left).

## Try it

1. Start the demo server from the desktop project, reachable from phones on the
   same Wi-Fi:

   ```bash
   cd ../Education-Desktop/server
   HOST=0.0.0.0 npm run demo
   ```

   (PowerShell: `$env:HOST="0.0.0.0"; npm.cmd run demo`)

2. Start the app:

   ```bash
   npm install
   npm start          # scan the QR code with Expo Go on your phone
   npm run web        # or try it in the browser
   ```

3. The app reaches the server at the address it was started with. For a phone
   on the Wi-Fi, start it with your computer's address (`ipconfig` shows it):

   ```bash
   EXPO_PUBLIC_API_URL=http://192.168.1.6:4000 npm start
   ```

   (PowerShell: `$env:EXPO_PUBLIC_API_URL="http://192.168.1.6:4000"; npm.cmd start`)

   For the school's real app, build it with the school's internet address the
   same way; people never type an address.

4. Sign in as `teacher@demo.school`, password `demo-password` (filled in for
   you in development builds). Every Al Noor class has a class list in the demo.

## Push notifications

The notices list always works. Lock-screen notifications need a development or
store build with an EAS project (not Expo Go on Android):

```bash
npx eas-cli@latest init
npx eas-cli@latest build --profile development --platform android
```

## Checks

```bash
npx tsc --noEmit           # types
npm run check-i18n         # every text has French and Arabic
```

## Layout

    src/app/            screens (Expo Router): login, change-password,
                        (tabs)/ (lessons, equipment, notices, settings),
                        lesson/[id] (attendance), report-new
    src/components/     shared pieces: ui.tsx, LanguagePicker
    src/lib/            api (server calls), auth (sign-in state), i18n + fr/ar,
                        push, storage, types
