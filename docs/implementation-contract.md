# Implementation contract

This document describes the API, constraints, and acceptance criteria for the first release. See the [game design](design.md) for the application structure and request flow.

## Idea and game

The player stops a wheel to choose a drink for the teapot. DevTools Network shows the actual HTTP response. Each round starts with a new board of 12 equal-sized slots. Choose a uniform black-tea count from 3 through 8, reserve one green-tea slot, and fill the rest with coffee. Spread the more common drink between the other slots so that no three adjacent slots show the same drink, including across the end of the array. Randomize the green-tea position among those gaps and rotate the starting board. Show the counts before spinning and keep the board fixed for the round, including retries.

Start the wheel locally. On Stop, capture the slot under the pointer and slow through one full turn, ending at the captured angle. Skip the final turn when reduced motion is enabled. After the wheel stops, send one `POST /api/brew` request. Show the supplied result image, message, and actual HTTP status. Prevent duplicate Stop requests and allow the same slot to be retried after a failure.

## API contract

`POST /api/brew` accepts JSON with a `slot` integer from 0 to 11 and a `board` array of 12 drink IDs ordered clockwise from the top of the wheel. The server validates the slot and the board composition. Missing or invalid input returns HTTP 400. A game result contains `slot`, `status`, `result`, `message`, and `image`. The JSON `status` equals the actual HTTP status. The response sets `Content-Type: application/json`, `Cache-Control: no-store`, and the listed mood header for game results.

| result | HTTP status | X-Teapot-Mood | message | image |
| --- | ---: | --- | --- | --- |
| `black_tea` | 200 | `happy` | 紅茶なら大歓迎！ | `/assets/teapot_black_tea.webp` |
| `coffee` | 418 | `annoyed` | コーヒーは勘弁 | `/assets/teapot_coffee.webp` |
| `green_tea` | 206 | `reluctant` | 緑茶なら…まあいいだろう | `/assets/teapot_green_tea.webp` |

Share the 12-slot board between server and client. Before showing the result, validate `response.status`, the JSON, and the exact submitted slot. Read 418 as a game result even though `response.ok` is false.

The 206 response deliberately uses Partial Content outside its standard meaning. It does not use Range or partial transfer. Confirm that the deployed Worker and browsers deliver the full JSON. HTTP/2 and HTTP/3 need not carry a reason phrase; the numeric code is authoritative.

## Delivery bounds

Use Next.js App Router, React, TypeScript, Canvas, CSS Modules, Route Handlers, vinext, Wrangler, and Cloudflare Workers on the Free plan. Serve static assets and the API from one origin. No database, authentication, ranking, persistent score, additional drinks, or paid dependencies are part of the first release.

Develop with Node.js and npm managed by Volta. The versions used for development are pinned in `package.json`. Use vinext's development and build commands and Cloudflare's local Worker runtime for Worker checks. Docker is outside the initial setup because the project has no local database or other service to run.

The title screen displays `/assets/teapot_title.webp` before enabling play. Starting the game opens the roulette without drawing. The wheel shows its stopping position before the result screen opens. The result screen offers a return to the roulette and to the title. The three result WebPs use the filenames in the API table.

The app runs on Cloudflare Workers Free. See the [deployment record](deployment.md) for the public URL, deployed commit, and verification results. Verify the account and plan and obtain deployment approval under `AGENTS.md` before subsequent releases.

## Acceptance evidence

- **Storybook preserves screen and component quality.** Keep stories for the wheel, spin button, result display, error display, and the composed game screen. Use the real components and cover idle, spinning, all three outcomes, and retryable errors. Review layout, readability, and control states at desktop and mobile widths.
- **Playwright verifies screens and behavior in the browser.** Cover all three outcomes, desktop and mobile widths, agreement between the stop position and the displayed result, duplicate presses, and retry after invalid or failed responses. Use controlled responses for scenarios that require a specific outcome or timing.
- **Playwright E2E connects the game screen to the running Worker.** Verify that spinning makes no request. Stop from the actual screen, observe the real POST response, and verify that the displayed result agrees. The API contract test sends each slot to the Worker and checks HTTP status, headers, JSON, and invalid input.

- All three API responses have matching status, JSON, mood header, and no-store behavior.
- A repeated-Stop test confirms one request per spin. Retries reuse the selected slot.
- The wheel has the correct slot counts, and the stop slot, image, and status agree for each result.
- PC and mobile layouts work. The Worker runtime serves full JSON for 206 and shows 200/206/418 in Network.
