# YorkU Course Helper

A command-line tool for YorkU students planning their schedule. Right
now it looks up **RateMyProfessors ratings for multiple professors in
one run** (with a sorted summary at the end) so you're not tab-switching
between RMP and your course list. The end goal is to fold in **Visual
Schedule Builder (VSB) course availability and "what is this professor
teaching this semester"** too, so ratings and real-time seat data live
in one place - that part is in progress (see below).

## Current status

| Piece | Status |
|---|---|
| RateMyProfessors ratings lookup (multiple professors per run, with a sorted summary) | Working - tested against the live API (`npm test` and live runs) |
| VSB login flow (opens browser, waits for you to log into Passport York) | Working - tested live, but not currently wired into `npm start` (see below) |
| VSB course search / seat availability scraping, and "which courses is this professor teaching this semester" | **Not implemented yet** - see below |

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
for a course (or an instructor's name) and see results, and the tool
snapshots the page structure (form fields, dropdown options, relevant
element ids/classes) to `.vsb-inspector-output/` (gitignored - it may
contain parts of a live session). Skim those files for anything
private, then share them so `lib/vsb.js` can be filled in against the
real page.

Specifically still needed: a snapshot taken *after* searching a course
code and generating a schedule (to see seat/section data), and a
snapshot taken after typing a professor's name into the course search
box (VSB's search field is labelled "Course Number, Title,
Instructor..." - typing a name there is how "what is this professor
teaching this semester" will eventually work).

## Setup

```
npm install
```

## Usage

```
npm start
```

Prompts you for a professor's name, prints their RateMyProfessors
rating, then asks for another - repeat for as many professors as you
want and press Enter on a blank prompt to finish. If you looked up more
than one, it prints a summary sorted by rating. No browser opens for
this yet; VSB integration (course availability, and which courses a
professor teaches this semester) will be added back into this flow once
`lib/vsb.js` is filled in (see above) - right now it would just add a
multi-minute login wait for a feature that doesn't exist yet.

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
