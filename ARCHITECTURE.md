# Architecture

## Diagram
```mermaid
flowchart LR
  B[Browser] -- HTTP --> S[Node server]
  S -- WebSocket --> B
  T[Simulator timer] --> S
  S --> D[(Postgres or SQLite)]
  S --> L[LLM API]
```

- `public/index.html`: web client. `server.js`: API, WebSocket hub, auth, AI calls, storage, timer. `game.js`: cricket logic.

## Data model
| Table | Columns | Notes |
|---|---|---|
| users | id, email, hash, name, role | email unique; role is fan or admin |
| balls | seq, match, game, data | `seq` increases; `data` is the ball and score as JSON |
| preds | match, game, innings, ovr, uid, bucket, points | unique per match, game, innings, over and user |
| chat | id, match, uid, name, text, created | |

The leaderboard is the sum of `preds.points` per user.

## Flows
- **Ball:** built every 2.5 s, saved, sent to all clients. Predictions are scored when the over ends. AI commentary follows and never delays the feed.
- **Reconnect:** the client sends `since=<seq>`; the server sends every later ball, then subscribes it in the same synchronous step.
- **Ask:** the AI or a pattern picks the question type; code computes the numbers from stored balls.
- **Predictions:** share one queue with bowling, so an over cannot start mid-save.

## Trade-offs
| Choice | Benefit | Cost |
|---|---|---|
| One Node process | Simple, ordered delivery | Cannot scale out; no Redis |
| Recent balls in memory (20,000) | Fast, gap-free replay | Uses memory; only one instance possible |
| Template commentary first | Feed never waits for AI | Not every ball gets AI text |
| AI only classifies questions | It cannot make up figures | Few question types; a question can be misread |
| Word list if moderation AI fails | Chat stays available | Weaker blocking |
| Free Postgres | No cost | Expires after 30 days |

At 100,000 fans, sending each message from one process breaks first. Next step: several WebSocket servers, Redis pub/sub and one simulator.
