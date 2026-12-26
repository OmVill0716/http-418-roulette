---
name: roulette-verification
description: Verify HTTP 418 Roulette screen and component quality in Storybook and browser behavior, E2E, and Worker API responses with Playwright.
---

# Roulette verification

Read `docs/design.md` and the acceptance criteria in `docs/implementation-contract.md`. Choose the checks that match the change.

- Use Storybook to inspect the affected components and game states at desktop and mobile widths.
- Use controlled Playwright responses for edge cases that need specific outcomes or timing. Use a running Worker for E2E and API contract checks.
- Verify 418 as a game result and read the full JSON body for 206. For behavior changes, check agreement between the wheel, displayed result, and the actual response.
- Report the checks run, their results, and any verification that still requires an implemented feature or a deployed Worker.
