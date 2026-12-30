# YorkU Course Helper

Helps YorkU students pick courses by combining **Visual Schedule Builder
(VSB) availability** with **RateMyProfessors ratings** in one place.

## Current status

| Piece | Status |
|---|---|
| RateMyProfessors ratings lookup | Working - tested against the live API (`npm test`) |
| VSB login flow (opens browser, waits for you to log into Passport York) | Working - tested live |
| VSB course search / seat availability scraping | **Not implemented yet** - see below |

### Why VSB scraping isn't done yet

VSB (`https://schedulebuilder.yorku.ca`) sits entirely behind Passport
York SSO. There's no way to reach the course-search page without a real
YorkU login completing in the browser, so the actual page structure
(term pickers, course search fields, seat-availability layout) can't be
inspected or scraped without a real student logging in first.

`lib/vsb.js` currently only handles getting a browser to the login page
and detecting once you've logged in - the selectors for picking a term,
searching a course, and reading seat availability are stubbed with
clear `TODO`-style errors pointing back here.

**To help finish this:** run `npm run inspect:vsb`. It opens a real
browser, you log in and click through to wherever you'd normally search
for a course and see its availability, and the tool snapshots the page
structure (form fields, dropdown options, relevant element ids/classes)
to `.vsb-inspector-output/` (gitignored - it may contain parts of a live
session). Skim those files for anything private, then share them so
`lib/vsb.js` can be filled in against the real page.

## Setup

```
npm install
```

## Usage

```
npm start
```

This opens a visible Chrome window, navigates to VSB, and waits for you
to log in with your Passport York credentials (your password never
touches this code - you type it directly into the real YorkU login
page). Once logged in, it'll prompt you for a professor's name and
print their RateMyProfessors rating. Course-availability scraping will
be added here once `lib/vsb.js` is filled in (see above).

## Tests

```
npm test
```

Runs a smoke test against the live RateMyProfessors API (no mocks - it
calls the real endpoint to make sure our queries still match what RMP
serves).

## Project layout

```
index.js              CLI entry point
lib/rmp.js             RateMyProfessors GraphQL client (no login needed)
lib/vsb.js             VSB browser automation (login flow done; scraping stubbed)
scripts/inspect-vsb.mjs  One-off tool to capture real VSB page structure post-login
tests/rmp.smoke.mjs    Live smoke tests for lib/rmp.js
```
