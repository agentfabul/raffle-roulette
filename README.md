# 🎰 Raffle Roulette — Spin • Draw • Win

A premium, **frontend-only** raffle platform for Christmas parties, New Year, birthdays, weddings, company and school events, reunions and any custom celebration. Built with React, Vite, Tailwind CSS, Framer Motion and Three.js (React Three Fiber).

> No database, no backend, no accounts. Everything runs and is stored in the browser.

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
npm run preview  # serve the production build
npm test         # unit tests for the random picker, import parser and raffle rules
```

The first visit loads a demo event (28 participants, 4 prizes) so you can try every screen immediately. Remove it from **My Events** or **Settings → Delete all data**.

## Features

| Area | Highlights |
|---|---|
| **Dashboard** | Totals, active-event hero with the 3D drum, event overview, recent events and winners, quick actions |
| **Events** | Create / edit / delete / duplicate / archive / restore / preview, logo and background uploads, 8 theme presets (Golden Gala, Christmas, New Year, Birthday, Wedding, Corporate, School, Custom), custom colours, decoration toggles, saved custom presets, offline QR code |
| **Participants** | Add one or many, paste from Excel, CSV and `.xlsx` import, automatic ticket numbers, duplicate ticket / name detection with one-click fix, photos, categories, search / filter / sort / multi-select, CSV / JSON export, Team Picker |
| **Prizes** | Images, quantities, drawing sequence (auto progression), claimed / unclaimed tracking, assign prize to winner |
| **Drawing modes** | Classic 3D Drum · Lucky Wheel · Slot Machine · Mystery Box · Random Number · Last Person Standing |
| **Announcements** | Countdown, golden spotlight, confetti, fireworks, synthesised fanfare and applause, photo, styles: instant / mystery suspense / lucky ticket first; "winner absent — redraw" |
| **Presentation mode** | Full-screen stage for projectors and LED walls, welcome screen with countdown, keyboard shortcuts, auto-hiding controls |
| **Winners & History** | Search, filter, delete, redraw, CSV / JSON export, printable reports with event statistics |
| **Settings** | Light / dark mode, raffle defaults, per-effect toggles, per-sound toggles with custom uploads, optional admin PIN, full backup & restore |

### Fair random selection

Winners are drawn with `crypto.getRandomValues` using rejection sampling (no modulo bias) in `src/utils/randomPicker.js`. The winner is chosen **before** any animation starts (`src/hooks/useRaffle.js`); each mode only animates to the pre-chosen result and never decides it.

### Keyboard shortcuts

| Key | Action |
|---|---|
| Space / Enter | Start drawing · continue after a reveal |
| F | Toggle full screen (presentation) |
| M | Mute / unmute (presentation) |
| W | Welcome screen (presentation) |
| Q | Exit presentation |
| Esc | Leave full screen / close dialogs |

## Data & privacy

- Structured data → `localStorage` (key `raffle-roulette:v1`); images and custom sounds → IndexedDB (`raffle-roulette-media`).
- Data is **browser- and device-specific** and does not sync across devices. Clearing browser data deletes it, so export a backup from **Settings → Backup & restore** before an event.
- Several tabs of the app on the same browser stay in sync (for example an admin tab plus a presentation window).
- The admin PIN is a local convenience lock stored as a SHA-256 hash. It is **not** secure authentication.
- QR codes are generated offline. A hosted public registration link would need a backend and is a future feature.

## Deploying to Vercel

The repo is ready for static hosting:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`
- `vercel.json` rewrites every route to `index.html`, so deep links such as `/participants` work after a refresh.

Push to GitHub, import the repository in Vercel and accept the detected Vite settings.

## Project structure

```
src/
  components/   UI building blocks, drawing modes (RaffleMachine3D, LuckyWheel, SlotMachine,
                MysteryBox, RandomNumber, Elimination), WinnerModal, PresentationMode, effects
  components/ui Modal, Toggle, ImageUpload, EmptyState, StatCard, …
  pages/        Dashboard, Events, Participants, Prizes, Raffle, Winners, History, Settings, About
  hooks/        useEvents, useParticipants, useRaffle (drawing engine), useMedia, useMediaSession
  store/        StoreContext (state + actions + persistence), defaults & demo data
  theme/        Theme presets and ThemeProvider (CSS variables)
  utils/        randomPicker, raffleLogic, storage, importCSV, exportCSV, exportJSON,
                participants, sound (Web Audio), image, print, notify, admin
```
