# SHREE AI ASSISTANT (श्री AI असिस्टेंट)

A premium black + orange AI assistant for Android: real AI chat, Siri-style voice calls, live web search, image generation, code and app building, and authorized phone commands.

Built with **Expo SDK 54 / React Native 0.81 + TypeScript**. Expo compiles this project into a real native Android app (APK/AAB); `expo prebuild` generates the native Kotlin/Gradle project when you need to customize it in Android Studio.

---

## Features

### AI chat
- Real model responses (no canned answers) via a free AI endpoint or your own OpenAI-compatible API.
- Hindi, English and Hinglish, with conversation context.
- Markdown rendering, code blocks with copy, streaming-style thinking state, stop and regenerate.
- Attach photos (vision works when a vision-capable custom model is configured).
- Auto-speak replies, per-message listen, image attachments.

### AI voice call
- Full-screen call UI with animated orb, sound waves, timer, mute, speaker and end-call.
- Speech-to-text + text-to-speech in Hindi/English, male/female voice, speed control.
- Continuous hands-free loop; tap the orb to interrupt Shree.
- Foreground “श्री” wake word toggle while the voice screen is open.
- Every call is saved as a transcript in History.

### Mobile commands (real Android intents)
Open apps (YouTube, WhatsApp, Instagram, Chrome, Camera, Gallery, Settings, and 30+ more), open Wi-Fi/Bluetooth/display/sound/battery/storage/location/accessibility/language/wallpaper settings, brightness, volume panel, flashlight, alarms, timers, reminders, calendar events, calls, SMS, navigation, websites and web search.
- Sensitive actions (calls, messages, alarms, calendar) ask for confirmation.
- Restricted system toggles open the official Android settings page instead of pretending to work.
- Contacts are resolved with permission when you say “call Mom”.

### AI tools
- **Image Studio** – text-to-image, styles, aspect ratios, reference image, save/share.
- **Writer** – stories, poems, essays, emails, captions, scripts, articles.
- **Code Studio** – HTML/CSS/JS/Python/Kotlin/Java/React Native, live HTML preview, export.
- **App Builder** – describe an app → working single-file web app with live preview, or a Kotlin + Jetpack Compose starter project.
- **Translate, Summarize, Study Helper, Email & Captions**.
- **Web Search** – live DuckDuckGo + Wikipedia results summarized with citations.

### History & settings
- Search, rename, pin and delete conversations; chat and voice filters.
- Dark/light themes, language, voice, provider/model/API key, permissions, privacy, data reset.

---

## Run locally

```bash
bun install
bun run typecheck
bun run dev          # Expo dev server (port 4000 in this workspace)
```

Open the preview on web, or scan the QR code with **Expo Go** (most features work; speech recognition, notifications and intent launching need a development build).

## Build an Android APK

### Option A — EAS Build (recommended, no local Android SDK)

```bash
npm i -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

`eas.json` already defines a `preview` profile that produces an installable **APK**. The production profile produces an **AAB** for Play Store.

### Option B — Local Android Studio build

```bash
npx expo prebuild -p android
npx expo run:android
# or open the generated ./android folder in Android Studio and build the APK
```

Requirements: Node/Bun, JDK 17+, Android SDK. `expo prebuild` generates the native Kotlin project, Gradle files and `AndroidManifest.xml` with all permissions and config plugins applied.

---

## AI provider

- **Free (default):** real live responses with no API key, powered by Pollinations.
- **Custom:** Settings → AI Engine → enter any OpenAI-compatible base URL, model and key. Keys stay on the device and are sent only to your provider. For production, proxy requests through your own backend so keys never ship in the app.

Image generation uses the free image endpoint and works without a key. Web search uses public DuckDuckGo and Wikipedia APIs.

## Permissions used

Microphone (voice), camera (flashlight/photo), contacts (call/message by name), notifications (reminders), photos (attachments and saving images), plus standard internet access. Each is requested only when the related feature is used, with an explanation in Settings.

## Android limitations (handled honestly)

- Apps cannot silently toggle Wi-Fi, Bluetooth, mobile data or system volume on modern Android. Shree opens the official panel/settings instead of faking success.
- Background wake word requires a foreground service and special battery permissions; Shree’s wake word listens only while the voice screen is open, with a visible indicator.
- APK compilation cannot run inside a phone app; the App Builder exports ready-to-build web/Kotlin projects and the app itself builds with EAS/Android Studio.
- Shree never records in the background, never accesses passwords/banking data, and never bypasses device security.

## Project structure

```
app/(tabs)/index.tsx     Home
app/(tabs)/chat.tsx      AI chat
app/(tabs)/voice.tsx     Voice call + wake word
app/(tabs)/tools.tsx     AI tools grid
app/(tabs)/history.tsx   Conversations
app/tool/[id].tsx        Image/code/app/writer/search workspaces
app/settings.tsx         Settings & privacy
app/torch.tsx            Flashlight
lib/ai.ts                AI, image and search clients
lib/commands.ts          Intent parser + Android executor
lib/storage.ts           Local persistence
context/                 App state, theme, toast, confirm
components/              Orb, tab bar, markdown, bubbles, UI kit
```
