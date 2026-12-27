# Krikbuzz Live

Real-time cricket match centre with a simulated T20 demo match (id `demo`).

**Live:** https://krikbuzz-live-ah7v.onrender.com (free hosting: the first visit can take about a minute)

## Setup
Needs Node 22.13+.

    npm install
    npm test
    npm start          # http://localhost:3000

Set the variables listed in `.env.example` in your shell or host. Without `LLM_KEY`, commentary is templated and moderation uses a word list.
Contract checks against a running server: `node check.mjs <base-url>`

## Test login
| Role | Email | Password |
|---|---|---|
| Fan | fan@example.com | KrikbuzzFan1 |

The admin password is not stored in this public repo; it is shared privately with evaluators.

## Feature status
| Feature | Status |
|---|---|
| M1 Auth and roles | Done. Fan restrictions checked; admin simulate not yet tested |
| M2 Live feed and replay | Done. Scorecard totals have limited test coverage |
| M3 Realtime | Done. 50-client check passed on the live link |
| M4 Predictions and leaderboard | Done. Over-end scoring not tested end to end |
| M5 Chat, rate limit, moderation | Done. Falls back to a word list if the AI fails |
| M6 AI commentary and Ask | Partial: free AI quota means many balls use a template; Ask supports limited question types |
| M7 Product quality | Basic responsive and accessible UI |
| G1, G2, bonus features | Not built |

## AI usage log
| Task | AI assistance (Claude) | My part |
|---|---|---|
| Application code | Wrote the server, game logic, web client and unit tests | Installed and ran it |
| Contract checks | Wrote `check.mjs` | Ran it locally and on the live link |
| Fixes | Diagnosed the AI quota limit, over numbering and commentary prompt | Applied the changes and switched to Gemini |
| Database | Moved storage to Postgres | Set up and deployed it on Render |
| Documentation | Drafted README, ARCHITECTURE and `.env.example` | Added them to the repo |

The app itself calls Gemini for commentary, question classification and chat moderation.
