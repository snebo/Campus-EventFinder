# EventFindr

Discover, RSVP to and host events around campus (UNILAG, Akoka). Built with Angular as a mobile-first web app, running entirely on mock data.

**[Try the live demo](https://campus-eventfinder.vercel.app)**

| Email | Password |
| --- | --- |
| `example@mail.com` | `Password` |

This is a demo account. Changes are kept in memory and reset when the page reloads.

## Features

- **Home feed** with trending and upcoming events and quick filters
- **Search** by keyword, date, location and category
- **Event pages** with details, registration status and related events
- **RSVP and save** events, then track them under Attended, RSVP and Saved
- **Host an event** with form validation, cover image upload and an unsaved-changes warning
- **Account** page to edit your profile, interests and password
- **Sign up and sign in**, with protected routes

## Screenshots

| Sign in | Home | Search | Event details |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/login.png" width="200" alt="Sign in page"> | <img src="docs/screenshots/home.png" width="200" alt="Home feed"> | <img src="docs/screenshots/search.png" width="200" alt="Search with filters"> | <img src="docs/screenshots/event-details.png" width="200" alt="Event details"> |

| Schedule | Host an event | Account |
| :---: | :---: | :---: |
| <img src="docs/screenshots/schedule.png" width="200" alt="Your schedule"> | <img src="docs/screenshots/create-event.png" width="200" alt="Create event form"> | <img src="docs/screenshots/account.png" width="200" alt="Account page"> |

Event cover photos are replaced with colour placeholders in these screenshots.

## Not built yet

- Google sign-in
- Password reset emails (the screen is there, nothing is sent)
- Add to calendar and share buttons
- Maps, which need a Google Static Maps API key in `src/environments/environment.ts`
- A real backend

## Tech stack

Angular 22, TypeScript, RxJS, Tailwind CSS 4, Lucide icons. Deployed on Vercel.

## Run it locally

```bash
npm install
npm start          # http://localhost:4200
npm test           # unit tests
npm run build      # production build in dist/EventFindr/browser
```

The mock data lives in [`src/assets/mock`](src/assets/mock).
