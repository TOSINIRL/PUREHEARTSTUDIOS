# PureHeartedStudio

This imported site uses plain HTML, CSS, and browser JavaScript. Keep the
existing structure and stack.

## Running on Replit

Use the **Start application** workflow (or the Run button).
The command is `node server.mjs`, using the existing Node.js 20 runtime.
No dependency installation or build step is required.
The server listens on `0.0.0.0:5000` and serves only `index.html`, `css/`,
`js/`, and `assets/`. Refresh the preview after editing site files.

## Browser smoke tests

Run `npm ci` once, then `npm run test:smoke` (or `npm test`).
This development-only Playwright suite uses its own read-only server on port
4173, blocks real email delivery, and leaves the static site and preview workflow
unchanged. Replit's Chromium is detected automatically. See `tests/README.md`
for browser setup elsewhere, coverage, and failure reports.

## Existing booking limitations

The site can be previewed without credentials. Bookings go through Netlify
Forms: the form in `index.html` is named `booking` and `js/main.js` posts the
form body to `/`. No keys sit in the browser code. After deploying on Netlify,
add a form notification for `info@pureheartedstudioz.com` in the Netlify Forms
settings, or requests are stored on Netlify without an email.

The booking calendar is built in `js/main.js`. It opens on the current month and
allows the next three months (`MONTHS_AHEAD`). Every day is marked available
except past days and 24-26 December; it is not connected to a scheduling
service. Review it before accepting real appointments. Fonts and the EmailJS
browser library load from external CDNs.
