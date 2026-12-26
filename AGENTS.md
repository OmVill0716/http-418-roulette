# HTTP 418 Roulette: agent instructions

## Project context

Read `README.md` and `docs/implementation-contract.md` before changing the app. The project is a small joke game whose main feature is a real HTTP response from `POST /api/brew`: 200 for black tea, 418 for coffee, and 206 for green tea. The 206 response is deliberately a joke, not an example of standards-compliant partial content.

Keep the public design in `docs/` usable by readers who only have this repository. Update the design and implementation contract when agreed behavior changes.

## Delivery workflow

- Keep the initial release within the documented 12-slot game, one title image, three result images, one API endpoint, and Cloudflare Workers Free. Do not add a database, authentication, paid service, or custom domain.
- Claude Code implements one stage at a time with `/goal`. Codex reviews the actual diff and runtime behavior, then makes focused corrections.
- Before edits, inspect the current files and git status. After edits, run the checks relevant to the changed behavior and record the commands and results. Keep a recovery path using the prior git state.
- Maintain screen and component quality with Storybook. Use Playwright for browser screen and behavior checks, E2E through the actual Worker, and the real API contract. Keep deterministic browser fixtures separate from tests that exercise the running Worker.
- Before deploying, confirm the account and plan, describe the risk, and obtain the user's final approval.

## Invariants to verify

- Each round has 12 equally sized slots: one green tea, three to eight black tea, and coffee in the remaining slots. Keep the board fixed until the next round. The server validates the submitted board and stop slot.
- The wheel stops on a slot matching the API result; image, message, displayed status, actual HTTP status, and `X-Teapot-Mood` agree.
- A 418 response is a normal game result despite `response.ok === false`. Network failures, malformed JSON, and conflicting status/result values show a retryable error instead of a fabricated result.
- Starting the wheel makes no request. Stopping makes one request, and a retry uses the same slot.
- The browser Network tab shows real 200, 206, and 418 responses. Verify complete JSON is readable for 206 in the deployed Worker.
