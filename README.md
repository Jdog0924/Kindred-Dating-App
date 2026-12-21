# Kindred

**Connection starts with being understood.**

Kindred is an inclusive dating experience designed with transgender adults in mind. It puts identity, personal boundaries, thoughtful discovery, and meaningful connection at the center of dating.

## Experience
- Discover profiles and set age and distance preferences.
- Like or pass, with mutual likes appearing in Matches.
- View profiles, interests, and conversation prompts.
- Continue conversations in a focused messaging interface.
- Manage profile details and discovery preferences.
- Responsive layout with keyboard-friendly controls.

## Run locally
Open index.html in a modern browser. No build step is required. For a local server, run python -m http.server 8000 and visit http://localhost:8000.

## Checks

Node.js 20 or newer is required to run the built-in tests:

```bash
npm test
```

The automated checks cover restoring saved profile details and discovery preferences, updating the owner profile labels, preserving the legacy profile-storage key, and recovering from malformed browser storage. These checks do not replace manual browser testing.

## Technical status
This repository currently contains a browser-based front end. Profile data and interactions use fictional local sample data and browser storage. Sample profile images load from the Unsplash CDN, which can receive IP and request metadata. Google Fonts, analytics, ad trackers, and cookies are not used. There is no production account system, server, cross-device synchronization, real user-to-user messaging, age or identity verification, payment processor, or live moderation service connected. The 18+ concept is not an age gate. Likes, matches, and messages are simulated and stored only in this browser. Do not enter real personal or sensitive information into this local build.

## Product principles
1. Respect names, pronouns, identity, and boundaries.
2. Let members decide what to share and when.
3. Treat safety, reporting, blocking, and moderation as essential.
4. Encourage thoughtful connection rather than endless swiping.
5. Make the experience accessible and comfortable across devices.

## Structure
- index.html: application
- styles.css: visual system
- app.js: interactions and local sample data
- assets/kindred-mark.svg: brand mark
- docs/: product, safety, and business requirements

## Before public launch
A real service requires secure authentication, a protected database, consent and privacy workflows, age assurance, reporting and blocking infrastructure, trained moderation, incident response, secure messaging, payment compliance, accessibility testing, and legal review. These are launch requirements, not features implied by this front end.

## Privacy and visual assets
Privacy, terms, and browser-storage notices are linked from the app. They describe the current prototype, not a reviewed commercial service. Profile photos are loaded from images.unsplash.com; the repository does not yet contain a complete photographer-attribution and license register, so those rights must be checked before commercial use. Profile and message data are stored in localStorage and are not sent to a Kindred server.

The app uses a system font stack rather than Google Fonts. Vercel response headers restrict scripts and styles to the same origin and allow profile images only from the Unsplash image host.


## Privacy, safety, and prototype limits

- This is a local UI prototype with fictional sample profiles. It has no real user accounts, server-side matching, real messaging, payment processing, identity verification, or live moderation.
- The product concept is for adults 18 and older, but this prototype does not verify age or identity. It is not an age-assurance system and must not be used as a live dating service.
- Profile fields, preferences, likes, simulated matches, and demo messages are stored in browser localStorage under `kindred-data` and `kindred-profile`. They are not sent to a Kindred backend.
- Sample profile images load from images.unsplash.com. Those requests can disclose IP and request metadata to the image provider. The app uses a no-referrer policy and does not load Google Fonts, analytics, ad trackers, or cookies.
- The current 40-profile demo uses 18 Unsplash photos and local initial-based placeholders for the remaining profiles. The image records do not include a complete photographer-attribution and license register. Check individual image rights before commercial use or replace them with properly licensed, self-hosted assets.
- Performance, profit, and subscription screens contain illustrative sample figures only. No subscription is created and no payment is processed.
- Privacy, terms, and browser-storage notices are linked from the app. They are prototype notices, not legal review. A real launch needs an identified operator, contact details, age assurance, tested safety operations, and jurisdiction-specific legal review.
- Vercel headers restrict scripts, styles, and network access to the same origin, with images allowed only from the app and Unsplash CDN.
