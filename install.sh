#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR"

if [[ $(uname -m) != "aarch64" && $(uname -m) != "arm64" ]]; then
  echo "Acest installer este destinat ARM64." >&2
  exit 1
fi

if ! command -v whiptail >/dev/null 2>&1; then
  sudo apt-get update
  sudo apt-get install -y whiptail
fi

prompt_required_input() {
  local title="$1"
  local default="${2:-}"
  local value=""

  while true; do
    value=$(whiptail --inputbox "$title" 10 100 "$default" 3>&1 1>&2 2>&3) || {
      echo "Instalare anulata." >&2
      exit 1
    }

    if [[ -n "$value" ]]; then
      printf '%s' "$value"
      return 0
    fi

    whiptail --msgbox "Camp obligatoriu. Completeaza valoarea." 8 60
  done
}

prompt_optional_input() {
  local title="$1"
  local default="${2:-}"
  whiptail --inputbox "$title" 10 100 "$default" 3>&1 1>&2 2>&3 || true
}

prompt_required_secret() {
  local title="$1"
  local value=""

  while true; do
    value=$(whiptail --passwordbox "$title" 10 100 3>&1 1>&2 2>&3) || {
      echo "Instalare anulata." >&2
      exit 1
    }

    if [[ -n "$value" ]]; then
      printf '%s' "$value"
      return 0
    fi

    whiptail --msgbox "Camp obligatoriu. Completeaza valoarea." 8 60
  done
}

escape_sql_literal() {
  printf "%s" "$1" | sed "s/'/''/g"
}

run_psql() {
  sudo -u postgres bash -lc "cd /tmp && psql $*"
}

if [[ ! -d "$ROOT_DIR/apps/backend" || ! -d "$ROOT_DIR/apps/dashboard" || ! -f "$ROOT_DIR/package.json" ]]; then
  whiptail --msgbox "Nu am gasit structura proiectului in $ROOT_DIR. Voi clona repo-ul in folderul dorit." 10 90
  REPO_URL=$(prompt_required_input "Git URL repository (ex: https://github.com/SimplyGods/discordbot.git)")
  REPO_BRANCH=$(prompt_optional_input "Branch de deploy" "main")
  DEPLOY_DIR=$(prompt_required_input "Folder deploy" "$HOME/discordbot")

  mkdir -p "$(dirname "$DEPLOY_DIR")"
  if [[ -d "$DEPLOY_DIR/.git" ]]; then
    git -C "$DEPLOY_DIR" fetch --all
    git -C "$DEPLOY_DIR" checkout "$REPO_BRANCH"
    git -C "$DEPLOY_DIR" pull --ff-only origin "$REPO_BRANCH"
  else
    git clone -b "$REPO_BRANCH" "$REPO_URL" "$DEPLOY_DIR"
  fi

  ROOT_DIR="$DEPLOY_DIR"
fi

cd "$ROOT_DIR"

DOMAIN=$(prompt_required_input "Domeniu dashboard (ex: panel.example.com)")
API_DOMAIN=$(prompt_required_input "Domeniu API (ex: api.example.com)")
ADMIN_EMAIL=$(prompt_required_input "Email admin pentru Let's Encrypt")

DB_NAME=$(prompt_required_input "Nume baza de date" "ticket_suite")
DB_USER=$(prompt_required_input "User PostgreSQL" "ticket_user")
DB_PASS=$(prompt_required_secret "Parola PostgreSQL")

DISCORD_TOKEN=$(prompt_required_secret "Discord Bot Token")
DISCORD_CLIENT_ID=$(prompt_required_input "Discord Client ID (Application ID)")
DISCORD_CLIENT_SECRET=$(prompt_required_secret "Discord Client Secret")
DISCORD_GUILD_ID=$(prompt_optional_input "Discord Guild ID (optional pentru deploy comenzi pe un singur server)")

DISCORD_REDIRECT_URI_DEFAULT="https://${DOMAIN}/api/auth/callback/discord"
DISCORD_REDIRECT_URI=$(prompt_required_input "Discord OAuth2 Redirect URI" "$DISCORD_REDIRECT_URI_DEFAULT")

FRONTEND_ORIGIN="https://$DOMAIN"
JWT_SECRET=$(prompt_optional_input "JWT Secret (gol = generare automata)")
NEXTAUTH_SECRET=$(prompt_optional_input "NEXTAUTH Secret (gol = generare automata)")

if [[ -z "$JWT_SECRET" ]]; then
  JWT_SECRET=$(openssl rand -hex 32)
fi

if [[ -z "$NEXTAUTH_SECRET" ]]; then
  NEXTAUTH_SECRET=$(openssl rand -hex 32)
fi

DB_PASS_SQL=$(escape_sql_literal "$DB_PASS")

curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs postgresql postgresql-contrib nginx build-essential certbot python3-certbot-nginx
sudo npm i -g pm2

run_psql -tc "SELECT 1 FROM pg_roles WHERE rolname='$(escape_sql_literal "$DB_USER")'" | grep -q 1 || \
  run_psql -c "CREATE USER \"${DB_USER}\" WITH PASSWORD '${DB_PASS_SQL}';"

run_psql -lqt | cut -d \| -f 1 | sed 's/^ *//;s/ *$//' | grep -qx "$DB_NAME" || \
  run_psql -c "CREATE DATABASE \"${DB_NAME}\" OWNER \"${DB_USER}\";"

mkdir -p apps/backend apps/dashboard

cat > apps/backend/.env <<ENV
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}
JWT_SECRET=${JWT_SECRET}
DISCORD_TOKEN=${DISCORD_TOKEN}
DISCORD_CLIENT_ID=${DISCORD_CLIENT_ID}
DISCORD_CLIENT_SECRET=${DISCORD_CLIENT_SECRET}
DISCORD_REDIRECT_URI=${DISCORD_REDIRECT_URI}
DISCORD_GUILD_ID=${DISCORD_GUILD_ID}
FRONTEND_ORIGIN=${FRONTEND_ORIGIN}
ENV

cat > apps/dashboard/.env.local <<ENV
NEXTAUTH_URL=https://${DOMAIN}
NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
DISCORD_CLIENT_ID=${DISCORD_CLIENT_ID}
DISCORD_CLIENT_SECRET=${DISCORD_CLIENT_SECRET}
BACKEND_URL=https://${API_DOMAIN}
ENV

npm install
npm run prisma:generate -w @suite/backend
npm run prisma:migrate -w @suite/backend
npm run build

pm2 delete ticket-backend >/dev/null 2>&1 || true
pm2 delete ticket-dashboard >/dev/null 2>&1 || true
pm2 start ecosystem.config.cjs
pm2 save
sudo env PATH="$PATH" pm2 startup systemd -u "$USER" --hp "$HOME"

sudo tee /etc/nginx/sites-available/discord-ticket-suite >/dev/null <<NGINX
server {
  listen 80;
  server_name ${DOMAIN};

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
  }
}

server {
  listen 80;
  server_name ${API_DOMAIN};

  location / {
    proxy_pass http://127.0.0.1:4000;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
  }
}
NGINX

sudo ln -sf /etc/nginx/sites-available/discord-ticket-suite /etc/nginx/sites-enabled/discord-ticket-suite
sudo nginx -t
sudo systemctl restart nginx

if whiptail --yesno "Vrei configurare automata HTTPS cu Let's Encrypt?" 10 80; then
  sudo certbot --nginx -d "$DOMAIN" -d "$API_DOMAIN" --non-interactive --agree-tos -m "$ADMIN_EMAIL" || true
fi

echo "Instalare completata."
echo "Dashboard: https://${DOMAIN}"
echo "API: https://${API_DOMAIN}"
