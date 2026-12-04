# Meeting Room Booking Assistant (Node.js + Groq + MCP)

A learning project where employees request meeting rooms in plain English. A Groq-powered agent uses an MCP client to discover and call tools from a separate MCP server over **stdio**. The MCP server owns the room/booking data and is the authority for all booking rules.

> Demo only: rooms and bookings are stored in memory. Restarting the MCP server resets the data. Add a database and real authentication before production use.

## Architecture diagram

```mermaid
flowchart TD
    E[Employee: plain-English request] --> A[Node.js Agent loop\nThink → Act → Observe]
    A <-->|Prompt + tool calls| G[Groq API]
    A --> C[MCP Client]
    C <-->|stdio JSON-RPC| S[MCP Server]
    S --> T[Room tools]
    T <--> D[(In-memory rooms + bookings)]
    T -->|Result or isError + reason + next step| C
    C --> A
    A -->|Answer / confirmation / alternatives| E
```

## Components

- **MCP server (`src/mcpServer.js`)**: stdio server exposing room tools and enforcing the booking rules.
- **MCP client (`src/mcpClient.js`)**: launches the server, connects over stdio, discovers tools via `listTools()`, maps discovered input JSON Schemas to Groq function tools, invokes tools, and closes cleanly.
- **Agent (`src/agent.js`)**: Groq tool-calling loop with `MAX_STEPS = 8`. Every tool passed to Groq comes from the MCP client; no duplicate tool list is hard-coded in the agent.
- **Room data and rules (`src/roomData.js`, `src/roomRules.js`)**: sample data and deterministic validation.

## MCP tools

| Tool | Purpose |
| --- | --- |
| `list_rooms` | List rooms, optionally filtered by capacity and video-call support |
| `check_room_availability` | Check a room for a date/time slot and attendee count |
| `find_available_rooms` | Find free rooms that fit; used for alternatives |
| `book_room` | Book a room; server validates again at booking time |
| `cancel_booking` | Cancel only when employee ID matches the booking owner |

Rejected tool calls return protocol-level `isError: true` and a result containing a reason and next step.

## Booking rules enforced on the server

1. Monday–Friday only, 09:00–19:00.
2. Start/end times must be on 30-minute boundaries.
3. Minimum duration 30 minutes; maximum duration 3 hours.
4. Same-room overlaps are rejected; back-to-back bookings are allowed.
5. Attendees cannot exceed room capacity.
6. Booking must be in the future and no more than 30 days after `ROOM_TODAY` (or the machine's current local date if unset).
7. Only the employee who created a booking can cancel it.
8. Missing employee ID, date, time, attendee count, or purpose must be clarified by the agent, not guessed.
9. The agent checks availability before `book_room`; the server independently rechecks all rules.
10. If a room is busy or too small, the agent should suggest free alternatives and wait for confirmation before booking another room.

## Sample rooms

| Room | Capacity | Video call | Location |
| --- | ---: | --- | --- |
| Everest | 10 | Yes | Floor 4 |
| Nilgiri | 6 | Yes | Floor 3 |
| Ooty | 8 | No | Floor 2 |
| Kodaikanal | 4 | Yes | Floor 2 |

A seed booking reserves Nilgiri on `2027-01-11` from `10:00` to `11:00`, so the third requested test demonstrates conflict handling. IDs and room names returned to the user must come from tool results.

## Requirements and setup (Windows PowerShell)

- Node.js 20 or newer
- Groq API key from [Groq Console](https://console.groq.com/keys)

```powershell
cd meeting-room-booking-assistant
npm install
Copy-Item .env.example .env
notepad .env
```

In `.env`, replace `your_groq_api_key_here` with your real key. Never commit `.env` or paste your key into chat. `.env.example` must contain only a placeholder.

Run rule tests (no API key required):

```powershell
npm run test:rules
```

Run interactive assistant:

```powershell
npm start
```

Try:

```text
I'm E101. Book Everest on 11 Jan 2027, 10:00–11:00, design review, 3 people.
```

## Run the four requested sample prompts

```powershell
npm run demo
```

The demo defaults `ROOM_TODAY` to `2027-01-01`, so the supplied January 11, 2027 requests are in the future and within the 30-day window. This is a deterministic demo clock; unset `ROOM_TODAY` for normal use. Demo requests require a valid Groq API key. The exact natural-language response depends on the model, but expected outcomes are:

1. Room search returns **Everest** and **Nilgiri** (capacity ≥ 6 and video-call support).
2. E101 books Everest from 10:00 to 11:00 for three attendees; a server-generated booking ID is returned.
3. Nilgiri is busy 10:00–11:00, so the assistant explains the rejection and suggests **Ooty** (capacity 8) for 10:30–11:30. It must not book Ooty without confirmation.
4. E102 can book Everest from 15:00 to 16:00 for eight attendees.

## Important implementation notes

- The server rechecks availability inside `book_room`, so the agent's pre-check is not the only protection. For concurrent production traffic, use a database transaction or atomic conflict constraint to prevent race conditions.
- The demo employee ID is user-provided text, not authenticated identity. Production systems should derive identity from secure authentication and authorize cancellation server-side.
- In-memory bookings reset when the MCP server restarts. Add a database for persistence.
- Groq tool-calling support depends on the selected model. If your chosen model has trouble using tools, configure a tool-capable model via `GROQ_MODEL`.
