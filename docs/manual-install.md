# Ghid instalare manuală (Ubuntu 22.04+ ARM64)

1. Instalează Node.js LTS, PostgreSQL, Nginx, PM2.
2. Clonează proiectul și rulează `npm install`.
3. Configurează `apps/backend/.env` și `apps/dashboard/.env.local`.
4. Rulează `npm run prisma:generate -w @suite/backend`.
5. Rulează migrări Prisma (`npm run prisma:migrate -w @suite/backend`).
6. Build complet: `npm run build`.
7. Start cu PM2 folosind `ecosystem.config.cjs`.
8. Configurează reverse proxy în Nginx pentru porturile 3000 și 4000.

> Repo-ul conține migrări Prisma gata de deploy în `apps/backend/prisma/migrations`.
