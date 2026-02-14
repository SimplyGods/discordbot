# API Documentation

## Health
- `GET /api/health`
- `GET /api/status`

## Auth
- `POST /api/auth/discord`
  - body: `{ "discordId": "...", "username": "..." }`
  - setează cookie `session` (JWT)

## Guild settings
- `GET /api/guilds/:guildId`
- `PUT /api/guilds/:guildId`
- `GET /api/guilds/:guildId/tickets`
- `GET /api/guilds/:guildId/logs`
- `GET /api/guilds/:guildId/transcripts`

Endpoint-urile `guilds/*` necesită JWT valid în cookie `session`.
