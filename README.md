# Discord Ticket Suite

Platformă full-stack pentru Discord ticketing (bot + API + dashboard), inspirată de TicketTool, construită pentru deploy pe ARM64 Ubuntu fără Docker.

## Stack
- Backend: Fastify + TypeScript + Discord.js v14 + Prisma + PostgreSQL
- Frontend: Next.js 14 (App Router) + TailwindCSS
- Runtime: PM2 + Nginx

## Structură
- `apps/backend` — API, bot, ticket service, Prisma
- `apps/dashboard` — UI dashboard + Discord OAuth
- `apps/backend/prisma/migrations` — migrări Prisma pregătite pentru `migrate deploy`
- `install.sh` — installer interactiv ARM64 (Node, Postgres, Nginx, PM2)

## Funcționalități implementate
- Ticketing: slash commands (`/ticket`, `/close-ticket`, `/reopen-ticket`, `/delete-ticket`)
- Transcript la închidere (HTML + PDF)
- Config guild din API: category, log channel, staff roles, custom welcome message
- Endpoint-uri pentru logs și transcripts
- JWT + cookie httpOnly pentru auth backend
- Rate limiting + cooldown anti-spam la creare ticket
- Health + status endpoints

## Setup local
```bash
npm install
cp apps/backend/.env.example apps/backend/.env
cp apps/dashboard/.env.example apps/dashboard/.env.local
npm run prisma:generate -w @suite/backend
npm run prisma:migrate -w @suite/backend
npm run dev
```

## Deploy ARM64
```bash
chmod +x install.sh
./install.sh
```
Installer-ul cere interactiv toate cheile necesare:
- Discord Bot Token
- Discord Client ID
- Discord Client Secret
- Discord Redirect URI
- JWT secret / NEXTAUTH secret (sau le generează automat)
și le scrie automat în `apps/backend/.env` + `apps/dashboard/.env.local`.

Dacă nu rulezi installerul din root-ul proiectului, scriptul poate clona automat repo-ul într-un folder de deploy pe care îl alegi.

## Documentație
- `docs/manual-install.md`
- `docs/dashboard-guide.md`
- `docs/bot-config.md`
- `docs/api.md`
