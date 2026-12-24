# Playwright sample

Browser and API tests written in Playwright and TypeScript, run on every push by GitHub Actions.

They run against two public sites made for test practice:

- [Sauce Demo](https://www.saucedemo.com), an online shop, for the browser tests
- [Restful Booker](https://restful-booker.herokuapp.com), a hotel booking API, for the API tests

## Run it

You need Node 20 or later.

```bash
npm install
npx playwright install chromium
npm test
```

| Command            | What it does                     |
| ------------------ | -------------------------------- |
| `npm test`         | Runs every test                  |
| `npm run test:ui`  | Runs the browser tests only      |
| `npm run test:api` | Runs the API tests only          |
| `npm run report`   | Opens the report of the last run |

## How it is organized

| Folder      | What is in it                                          |
| ----------- | ------------------------------------------------------ |
| `tests/ui`  | Browser tests                                          |
| `tests/api` | API tests                                              |
| `pages`     | Page objects: where things are on each page            |
| `api`       | The booking API client and its test data               |
| `fixtures`  | Shared setup, such as a page that is already signed in |

## Design choices

- **Tests hold the checks, page objects hold the locators.** A changed page is fixed in one place,
  and each test still shows what it proves.
- **Fixtures instead of `beforeEach`.** A test asks for `productsPage` and starts signed in. Tests
  stay independent, so they run in parallel.
- **The API client returns the raw response.** The same client serves tests that expect success and
  tests that expect a refusal.
- **No fixed waits.** Playwright's own waiting assertions are used throughout.
- **A trace is kept when a browser test fails**, so a failure in CI can be replayed step by step.
