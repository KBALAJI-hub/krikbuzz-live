# Krikbuzz Live
Needs Node 22.13+. `npm install && npm test && npm start`, then open http://localhost:3000

Environment: `SECRET` (token signing), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `LLM_KEY`, and optionally `LLM_URL`, `LLM_MODEL`
(any OpenAI-compatible endpoint, Groq by default), `DB`, `PORT`. Without `LLM_KEY`, commentary is templated,
moderation is a word list and Ask handles only common phrasings.
Deploy to a host with WebSockets and a persistent disk (point `DB` at it). Run one instance.

## Walkthrough answers
**Missed balls.** Every ball gets an increasing `seq` and is saved before it is sent. The client reconnects with
`since=<last seq>`. The server replays and then subscribes in one synchronous block, so there is no gap.

**No invented stats.** For Ask, the LLM only picks an intent; code computes every number from stored balls.
Unknown intents are refused. A misread intent can still answer the wrong question, but with real data.
Commentary gets one ball only, and lines with digits not in that data are dropped. Numbers written as words
or invented non-numeric claims are not caught.

**100,000 fans.** The single Node process breaks first: 100k sockets, and each ball or chat message is looped
over all of them. Chat grows worst. Next are blocking SQLite writes and LLM rate limits.
Fix: several WebSocket nodes behind a load balancer, Redis pub/sub, one simulator, Postgres,
shared rate limits, batched chat.

## Choices and limits
- Overs are numbered 1-20, innings 1-2. Only the next unstarted over accepts predictions.
- 3 points means the adjacent bucket.
- Moderation falls back to the word list if the LLM fails.
- Not built: Redis scaling, innings summary, push, PWA, voice. Tests cover game logic only, not the HTTP contract.

Live: https://krikbuzz-live-ah7v.onrender.com
