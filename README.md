# Playwright end-to-end suite

[![Tests](https://github.com/syed-ahamed-g-s-mohideen/playwright-sample/actions/workflows/tests.yml/badge.svg)](https://github.com/syed-ahamed-g-s-mohideen/playwright-sample/actions/workflows/tests.yml)
[Latest test report](https://syed-ahamed-g-s-mohideen.github.io/playwright-sample/)

Browser and API tests in Playwright and TypeScript, with GitHub Actions running them.

It tests two public sites made for practice:

- [Sauce Demo](https://www.saucedemo.com), an online shop, for the browser tests
- [Restful Booker](https://restful-booker.herokuapp.com), a hotel booking API, for the API tests

## What it covers

| Area          | Tests                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| Sign in       | Sign in and out, the Enter key, six refusals from one table, a signed-out visitor on every page               |
| Products      | Names, prices and pictures, every sort order, adding and removing, pictures blocked, a known defect           |
| Checkout      | A full order, totals, each required field, cancelling, cart kept, a known defect                              |
| Accessibility | axe scan of six pages, two of them in two states, against WCAG 2.0, 2.1 and 2.2 A and AA                      |
| Booking API   | Access, create, search, change, delete, schemas, bad bodies, unknown ids, 12 known defects marked `test.fail` |

The browser tests run on Chromium, Firefox, WebKit and a phone-sized Chrome.

## Run it

You need Node 22.22.2 or later 22, or 24.15 and later.

```bash
npm ci
npx playwright install
npm test
```

| Command                   | What it does                                 |
| ------------------------- | -------------------------------------------- |
| `npm test`                | Every test on every browser                  |
| `npm run test:smoke`      | Critical paths, Chromium and API             |
| `npm run test:regression` | Tests tagged regression, every browser       |
| `npm run test:ui`         | Browser tests on Chromium                    |
| `npm run test:api`        | API tests                                    |
| `npm run report`          | Opens the report of the last run             |
| `npm run lint`            | ESLint with type, Playwright and JSDoc rules |
| `npm run typecheck`       | TypeScript check                             |

## How it is organized

```text
pages/<page>/selectors.ts     where things are on that page
pages/<page>/<page>.ts        what a user does there and what is verified
api/bookingApi/               endpoints, schemas, test data and the client
utils/                        helpers that are not about one page, users, product catalog and tags
fixtures/                     page objects and the API client, handed to tests
tests/setup/                  signs in once and saves the session
mock/                         a stand-in for the booking API, for pull requests
tests/ui/, tests/api/         the tests
```

## Design choices

- Selectors apart from actions. A page class calls `this.selectors.name`, so a changed page is
  fixed in one file.
- One `configure...` method for each form or panel. It takes what to do as an object, leaves out what is not
  named, and waits until the page shows the result. `check...` methods take what is expected in the same way.
- Each page stands alone. There is no shared component layer. A selector repeated on two pages is
  written twice, so a change to one page cannot break another. Parsing, formatting and sorting helpers live in `utils`.
- Sign in once. A setup project saves the session and the tests start from it. The sign-in tests
  start signed out.
- Every test makes its own data, so tests run in parallel and in any order.
- Known defects are tests marked to fail, so a fix shows up in the report. Each one first checks the
  status that the service gives today, so a service that is down does not pass for a known defect.
- A pull request does not depend on the public sites. Its API tests run against `mock/bookingService.ts`,
  which answers as the service does today: `MOCK_API=true npx playwright test --project=api`. The weekly run
  uses the real service and shows when the two differ.

## Pipeline

| When                   | What runs                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| Pull request           | Lint, format and type check, then the API tests against a stand-in                                |
| Push to main           | The same, and the smoke tests on the public sites                                                 |
| Mondays, and on demand | Lint and types, then the full suite in three shards; merged HTML report published to GitHub Pages |
