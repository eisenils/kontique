# Deployment guide

Kontique runs as two containers (PostgreSQL + the app) on your VPS, published by your existing Traefik, with
Cloudflare in front. The image is built **on the server**; no registry is involved.

```
Phone / browser ─HTTPS→ Cloudflare ─→ Traefik (your VPS) ─→ app container :3000 ─→ db container (internal only)
```

## 0. One-time checks

**Cloudflare**

- DNS: an `A` record for your domain (e.g. `kontique.example.com`) pointing to the VPS IP, proxy on.
- SSL/TLS mode: _Full (strict)_.
- Rocket Loader: off. The app's Content-Security-Policy only allows its own scripts.
- Do not add a "cache everything" rule for this hostname.
- Recommended: a WAF rate-limiting rule for `/api/auth/*` (see "Client IPs" below).

**Server**

- Docker Engine with the compose plugin (`docker compose version`), Git.
- Only ports 22, 80 and 443 reachable from outside (check the provider's firewall too).

**Traefik:** `.env` needs three names from your setup. Find them with:

```bash
docker ps --format '{{.Names}}\t{{.Image}}'                                   # the Traefik container's name
docker inspect <traefik> --format '{{json .NetworkSettings.Networks}}'        # → TRAEFIK_NETWORK
docker inspect <traefik> --format '{{json .Config.Cmd}}'                      # → entrypoint, certificate resolver
```

If the last command shows no settings, they are in Traefik's `traefik.yml`. The entrypoint is the one listening on
`:443`; the resolver is the name under `certificatesResolvers`. If Traefik uses the HTTP challenge behind Cloudflare,
certificate renewal can fail; the DNS challenge or a Cloudflare Origin Certificate avoid that.

## 1. Prepare a release (your machine)

```bash
git switch main && git pull
pnpm install
pnpm typecheck && pnpm test && pnpm build
docker compose -f docker-compose.local.yml up --build     # the production image on http://localhost:3000
docker compose -f docker-compose.local.yml exec app node dist/cli.js user:create --email test@example.com --name Test
# sign in, click through, then:
docker compose -f docker-compose.local.yml down -v        # -v removes this local test data only
git status                                                # clean, prisma/migrations committed
git tag v0.1.0 && git push && git push --tags
```

## 2. First deployment (server)

For a private repository, create a read-only deploy key first (`ssh-keygen -t ed25519`, then add the `.pub` file
under the repository's _Deploy keys_).

```bash
git clone <your-repo-url> kontique && cd kontique
git checkout v0.1.0
cp .env.example .env && chmod 600 .env
openssl rand -hex 24          # → POSTGRES_PASSWORD (hex: "/" from base64 would break the database URL)
openssl rand -base64 48       # → AUTH_SECRET
nano .env
```

| Variable               | Value                                            |
| ---------------------- | ------------------------------------------------ |
| `POSTGRES_PASSWORD`    | the hex string                                   |
| `AUTH_SECRET`          | the base64 string                                |
| `APP_DOMAIN`           | domain only, no `https://`                       |
| `TRAEFIK_NETWORK`      | from section 0                                   |
| `TRAEFIK_ENTRYPOINT`   | from section 0                                   |
| `TRAEFIK_CERTRESOLVER` | from section 0                                   |
| `TRAEFIK_NAME`         | `kontique` (unique per instance on this Traefik) |

`DATABASE_URL` and `APP_URL` are only for local development; compose builds them in production.

```bash
docker compose config --quiet                  # no output = compose file and .env are fine
docker compose up -d --build                   # first build takes a few minutes
docker compose ps                              # app becomes "healthy" after about 30 s
docker compose logs --tail 50 app              # migrations applied, categories seeded, "Server listening"
curl -s https://<your-domain>/api/health       # {"status":"ok","db":"up",…}
```

## 3. Create users

There is no public sign-up.

```bash
docker compose exec app node dist/cli.js user:create --email you@example.com --name "Nils"
docker compose exec app node dist/cli.js user:list
docker compose exec app node dist/cli.js user:reset-password --email you@example.com
```

`user:create` and `user:reset-password` print a generated password once; change it in Settings.
`user:delete --email … --yes` removes the user and all their data. The first user becomes the owner.

## 4. A separate test instance for feedback

**Never let testers into the instance that holds your real finances.**

```bash
cp .env .env.staging
nano .env.staging      # new APP_DOMAIN, TRAEFIK_NAME=kontique-staging, NEW POSTGRES_PASSWORD and AUTH_SECRET
docker compose -p kontique-staging --env-file .env.staging up -d --build
docker compose -p kontique-staging --env-file .env.staging exec app node dist/cli.js user:create --email tester@example.com --name "Tester"
```

Add the DNS record for the test domain. The copy has its own containers, database volume and image
(`kontique-staging:local`), so building it never changes what production runs.

Limit who can open it with _Cloudflare Access_ (allow specific emails, one-time PIN), or with Traefik basic auth
(`htpasswd -nb tester 'password'`, escape every `$` as `$$` in the compose file):

```yaml
- traefik.http.routers.${TRAEFIK_NAME:-kontique}.middlewares=${TRAEFIK_NAME:-kontique}-auth
- traefik.http.middlewares.${TRAEFIK_NAME:-kontique}-auth.basicauth.users=tester:$$apr1$$…
```

## 5. Update

```bash
cd kontique && mkdir -p ~/backups
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \
  > ~/backups/kontique-before-update-$(date +%F-%H%M).sql     # 1. backup
git fetch --tags && git checkout <new-tag>                    # 2. new version
docker compose up -d --build                                  # 3. rebuild, migrations run on start
docker compose ps && docker compose logs --tail 50 app        # 4. check
docker image prune -f                                         # 5. optional
```

Expect a few seconds of downtime.

## 6. Rollback

If the new version did **not** add a migration:

```bash
git checkout <previous-tag>
docker compose up -d --build
```

If it did, also restore the backup. **This replaces all data with the state of the backup.**

```bash
docker compose stop app
git checkout <previous-tag>
docker compose up -d --wait db
docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 --single-transaction -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" -f -' < ~/backups/kontique-before-update-<timestamp>.sql
docker compose up -d --build
```

Practise this once on the test instance before you need it.

## 7. Everyday operations

| Task                         | Command                                  |
| ---------------------------- | ---------------------------------------- |
| Status                       | `docker compose ps`                      |
| Live logs                    | `docker compose logs -f app` (or `db`)   |
| Restart the app              | `docker compose restart app`             |
| Stop everything (data kept)  | `docker compose down`                    |
| Delete everything incl. data | `docker compose down -v` ⚠️ irreversible |
| Disk usage                   | `docker system df`                       |

**Nightly backup** (until roadmap step 8): `mkdir -p ~/backups`, then add to `crontab -e`:

```
15 3 * * *  cd /home/you/kontique && docker compose exec -T db pg_dump -U kontique kontique > /home/you/backups/kontique-$(date +\%F).sql && gzip -f /home/you/backups/kontique-*.sql && find /home/you/backups -name 'kontique-*.sql.gz' -mtime +30 -delete
```

Copy the backups off the server too. To restore a `.sql.gz`, pipe `gunzip -c <file>` into the restore command of
section 6 instead of using `<`.

## Client IPs

The app trusts `X-Forwarded-For` only from private-network proxies (Traefik), so a visitor cannot fake their address.
Behind Cloudflare the app therefore sees a Cloudflare address, not the visitor's. The login limit (10 per 15 minutes
per address and email) then counts per Cloudflare address and can allow more attempts than that. The WAF rule in
Cloudflare sees the real visitor and closes the gap.

## 8. Security checklist

- [ ] `.env` is `chmod 600`, never in Git; secrets are long and random; staging uses different ones.
- [ ] Only ports 22/80/443 open; SSH key login; the database publishes no ports.
- [ ] Cloudflare proxy on, SSL mode Full (strict), WAF rule on `/api/auth/*`.
- [ ] Server and Docker updated regularly.
- [ ] Rotating `AUTH_SECRET` invalidates access cookies; to end all sessions use `user:reset-password`.

## 9. Troubleshooting

| Symptom                                         | Likely cause → fix                                                                                                              |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Traefik answers 404                             | wrong `TRAEFIK_NETWORK` / entrypoint, `APP_DOMAIN` typo, or the app is unhealthy → `docker compose ps`, `docker compose config` |
| 502 / 504                                       | app crashed or still starting → `docker compose logs app`                                                                       |
| Certificate errors                              | wrong resolver name, or the challenge cannot complete → section 0, Traefik's logs                                               |
| Container restarts in a loop                    | `docker compose logs app`: missing migrations folder, invalid `.env`, database not reachable                                    |
| `Invalid URL` or database login errors on start | `POSTGRES_PASSWORD` contains `/`, `?` or `#` → use hex                                                                          |
| Sign-in answers 403 `invalid_origin`            | `APP_DOMAIN` differs from the address in the browser (e.g. `www.`)                                                              |
| `/api/health` says `db: down`                   | database stopped, or password changed after first start (the volume keeps the old one)                                          |
| Changed `POSTGRES_PASSWORD`, nothing connects   | PostgreSQL reads it only on first start → `ALTER USER …` inside the DB                                                          |
