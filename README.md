# Birthday Counter

A local-first desktop birthday tracker and age visualizer (Electron + React).

**[Try the web demo](https://khinmaungoo221.github.io/birthday-calculator-demo/)**. It runs the same
interface in the browser with sample birthdays. Data stays in your browser's local storage, and calendar
files download instead of opening the Mac share sheet. Use **Reset** in the corner to start over.

## Run

```bash
npm install
npm run dev        # development window with hot reload
npm test           # date math + iCalendar unit tests
npm run build:mac  # release/Birthday Counter-<version>-arm64.dmg (unsigned)
npm run dev:web    # browser demo (dev server)
npm run build:web  # browser demo, static files in dist-web/
```

## Where data lives

Everything is stored on this computer only:
`~/Library/Application Support/Birthday Counter/birthdays.json`.
Data from the earlier "Lofi Birthdays" version is copied over automatically on first launch.
No network requests are made. Back up that file to keep your list safe.

## iPhone / iPad reminders

Use the calendar icon on a card, or **Export all (.ics)**, to save a yearly, all-day
iCalendar file with an optional alert. Then:

1. **AirDrop** it from the share sheet, then tap the file on the iPhone and choose **Add All**; or
2. **Open in Calendar** on the Mac and import it into an **iCloud** calendar, which syncs to the iPhone/iPad; or
3. Send it through Messages or Mail and tap it on the iPhone.

Re-importing updates existing events, because each person's event has a stable UID.
Feb 29 birthdays repeat on the last day of February.
