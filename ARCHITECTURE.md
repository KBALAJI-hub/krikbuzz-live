# Architecture

## Parts
- `public/index.html`: mobile-first web client. Loads the match over HTTP, then listens on a WebSocket.
- `server.js`: HTTP API, WebSocket hub, auth, chat, AI calls, database and the simulator timer.
- `game.js`: pure cricket logic (next ball, prediction scoring, answers to questions).
- Database: Postgres when `DATABASE_URL` is set, SQLite locally. Tables: `users`, `balls`, `preds`, `chat`.

## Life of a ball
1. Every 2.5 seconds the simulator builds a ball from the previous one.
2. The ball is saved and gets an increasing `seq`.
3. It is added to an in-memory history (latest 20,000) and sent to all connected clients.
4. At the end of an over, predictions are scored.
5. AI commentary is requested afterwards, so it never delays the feed. A template line is used if the AI is unavailable.

## Reconnecting
The client connects with `since=<last seq>`. The server fetches anything older than its memory, then sends the missed balls and subscribes the client in one synchronous step, so no ball falls in between.

## Consistency and security
- Bowling and predictions share one queue, so an over cannot start while a prediction is being saved.
- A unique database constraint allows one prediction per fan per over.
- Passwords are hashed with scrypt. Tokens are HMAC-signed. The admin role is checked on the server.
- Chat: 5 messages per 10 seconds, then a word list and AI moderation (word list only if the AI fails).

## AI grounding
For "Ask the match", the AI or a pattern match only picks the type of question. Code computes every number from stored balls. Commentary containing digits that are not in the ball data is rejected. This does not catch every invented detail.

## Limits
One server instance. At 100,000 fans, sending every message from one process breaks first. The next step would be several WebSocket servers with Redis pub/sub and a single simulator.

## AI assistance
The code and documentation were written with help from an AI assistant (Claude).
