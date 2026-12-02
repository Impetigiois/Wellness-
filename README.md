# Officer Wellness PWA

## Deploy to GitHub Pages
1. Create a repository and upload everything in this folder (keep the `icons/` folder).
2. Settings → Pages → Source: "Deploy from a branch" → `main`, `/ (root)`.
3. Open the HTTPS address GitHub gives you.

## Add to home screen
- iPhone: open in Safari → Share → Add to Home Screen.
- Android: open in Chrome → menu → Install app / Add to Home screen.

## Before launch
- Replace the placeholder peer advisors, wellness email, agency name and sample events in `config.js`.
- Confirm "Confidential" and "Free" badges with each counseling provider and your contract. Call every number.
- Have a clinician review the family and toolkit text, and a fitness/nutrition professional review the generators.
- A public Pages site is visible to anyone, including advisor phone numbers.

## Privacy
Entries are kept in the browser's localStorage and the app sends no analytics.
It is not encrypted: anyone with the unlocked phone can read it. Clearing browser data,
or iOS storage cleanup, can erase it. A home-screen app on iOS has storage separate from Safari.
All `username.github.io` sites share one origin, so use an account or custom domain dedicated to this app.
"Send to Wellness Email" leaves the device and may become a department record.
