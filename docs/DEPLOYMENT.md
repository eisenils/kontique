# Deployment guide: from "it works on my machine" to "others can try it"

Kontique runs as two containers (PostgreSQL + the app) on your VPS, published by your existing Traefik, with
Cloudflare in front. The image is built **on the server**; no Docker Hub or registry is involved.

```
Phone / browser ─HTTPS→ Cloudflare ─→ Traefik (your VPS) ─→ app container :3000 ─→ db container (internal only)
```

## 0. Before you start (one-time checks)

- **DNS (Cloudflare):** an `A` record for your domain (e.g. `kontique.example.com`) pointing to the VPS IP, proxy on (orange cloud).
- **Cloudflare SSL/TLS mode:** _Full (strict)_.
- **Traefik** is running with the Docker provider and shares an external Docker network with your apps.
  You need four names from your Traefik setup (they go into `.env`):
  the **network** (`docker network ls`), the **HTTPS entrypoint** (often `websecure`), the **certificate resolver**
  (the name in Traefik's `certificatesResolvers`), and that `exposedByDefault=false` is fine (our labels opt in).
- **Certificates behind Cloudflare:** if your resolver uses the HTTP challenge, Cloudflare's "Always Use HTTPS" can break renewals;
  the DNS challenge (Cloudflare API token) or a Cloudflare Origin Certificate are the robust options. Use what your other apps use.
- **Server:** Docker Engine + compose plugin (`docker compose version`), Git, ports 80/443 open, SSH access.
- **Firewall:** only 22, 80 and 443 reachable from outside. The database is never published.

## 1. Prepare a release on your machine

```bash
git switch main && git pull
pnpm install
pnpm typecheck && pnpm test && pnpm build                 # everything green?
docker compose -f docker-compose.local.yml up --build     # run the real production image locally, click through it
docker compose -f docker-compose.local.yml down
git status                                                # prisma/migrations committed? nothing unexpected?
git tag v0.1.0 && git push && git push --tags             # a version you can always return to
```

## 2. First deployment on the server

```bash
ssh you@your-vps
git clone <your-repo-url> kontique && cd kontique
git checkout v0.1.0
cp .env.example .env
nano .env
```

Fill in `.env`:

| Variable                                                          | Value                                            |
| ----------------------------------------------------------------- | ------------------------------------------------ |
| `POSTGRES_PASSWORD`                                               | long random: `openssl rand -base64 24`           |
| `AUTH_SECRET`                                                     | long random: `openssl rand -base64 48`           |
| `APP_DOMAIN`                                                      | your domain, e.g. `kontique.example.com`         |
| `TRAEFIK_NETWORK` / `TRAEFIK_ENTRYPOINT` / `TRAEFIK_CERTRESOLVER` | the names from section 0                         |
| `TRAEFIK_NAME`                                                    | `kontique` (unique per instance on this Traefik) |

Lines for local development (`DATABASE_URL`, `APP_URL`) are ignored in production; compose builds them.

```bash
chmod 600 .env                       # only you can read the secrets
docker compose up -d --build         # builds the image, starts db + app (first build takes a few minutes)
docker compose ps                    # both "running"; app becomes "healthy" after ~30 s
docker compose logs -f app           # Ctrl+C to leave; look for "Server listening"
curl -s https://kontique.example.com/api/health      # {"status":"ok","db":"up",…}
```

On every start the container applies pending database migrations and makes sure the built-in categories exist.
Then open `https://<your-domain>` on your phone.

## 3. Create users

There is no public sign-up. Users are created on the server (available from roadmap step 1):

```bash
docker compose exec app node dist/cli.js user:create --email you@example.com --name "Nils"
docker compose exec app node dist/cli.js user:list
docker compose exec app node dist/cli.js user:reset-password --email you@example.com
```

`user:create` and `user:reset-password` print a generated password once; change it in Settings (step 1b).
Delete with `user:delete --email … --yes` (removes all of that user's data).

The first user becomes the owner. Each user only ever sees their own data.

## 4. Share it and collect feedback

**Rule of thumb: never let testers into the instance that holds your real finances.** Run a second, separate copy:

```bash
# on the server, next to the production folder (or in the same folder with a second env file)
cp .env .env.staging
nano .env.staging      # new APP_DOMAIN (e.g. test.kontique.example.com), TRAEFIK_NAME=kontique-staging,
                       # NEW POSTGRES_PASSWORD and NEW AUTH_SECRET
docker compose -p kontique-staging --env-file .env.staging up -d --build
docker compose -p kontique-staging --env-file .env.staging exec app node dist/cli.js user:create --email tester@example.com --name "Tester"
```

`-p kontique-staging` gives that copy its own containers, network and database volume. Add the DNS record for the test domain.

**Limit who can even open the test site** (pick one):

- _Cloudflare Access_ (Zero Trust, free for small groups): protect the test hostname with a policy "emails ending in … / these emails"
  and a one-time PIN. No change on the server.
- _Traefik basic auth_: generate `htpasswd -nb tester 'password'` and add to the `app` labels
  (escape every `$` as `$$` in the compose file):

  ```yaml
  - traefik.http.routers.${TRAEFIK_NAME:-kontique}.middlewares=${TRAEFIK_NAME:-kontique}-auth
  - traefik.http.middlewares.${TRAEFIK_NAME:-kontique}-auth.basicauth.users=tester:$$apr1$$…
  ```

**Getting useful feedback:** send the link plus three tasks (add an expense, find it again, change the language), ask for
screenshots with the phone model, and note what confused them rather than only what broke. Collect it in one list;
each item becomes a task in the next roadmap step.

## 5. Update to a new version

```bash
cd kontique
docker compose exec -T db pg_dump -U "$(grep ^POSTGRES_USER .env | cut -d= -f2)" "$(grep ^POSTGRES_DB .env | cut -d= -f2)" \
  | gzip > ~/backups/kontique-$(date +%F-%H%M).sql.gz     # 1. backup first (mkdir -p ~/backups once)
git fetch --tags && git checkout v0.2.0                   # 2. the new version
docker compose up -d --build                              # 3. rebuild + restart; migrations run automatically
docker compose logs --tail 50 app                         # 4. check; then open the site
docker image prune -f                                     # 5. optional: remove old image layers
```

Expect a few seconds of downtime while the app container restarts.

**Rollback** (migrations are not undone automatically, so restore the backup if the new version changed the schema):

```bash
git checkout v0.1.0
docker compose down                                       # keeps the data volume
docker compose up -d db
gunzip -c ~/backups/kontique-<timestamp>.sql.gz | docker compose exec -T db psql -U <POSTGRES_USER> -d <POSTGRES_DB> \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" -f -   # replaces everything with the backup
docker compose up -d --build
```

Practise the restore once on the test instance, before you need it.

## 6. Everyday operations

| Task                         | Command                                                           |
| ---------------------------- | ----------------------------------------------------------------- |
| Status                       | `docker compose ps`                                               |
| Live logs                    | `docker compose logs -f app` (add `db` for the database)          |
| Restart the app              | `docker compose restart app`                                      |
| Stop everything (data kept)  | `docker compose down`                                             |
| Delete everything incl. data | `docker compose down -v` ⚠️ irreversible                          |
| Disk usage                   | `docker system df`                                                |
| Shell inside the app         | `docker compose exec app sh`                                      |
| Open a SQL prompt            | `docker compose exec db psql -U <POSTGRES_USER> -d <POSTGRES_DB>` |

**Automatic nightly backup** (until the scheduled backup of roadmap step 8 and the in-app backup after v1 exist): add to `crontab -e` on the server

```
15 3 * * *  cd /home/you/kontique && docker compose exec -T db pg_dump -U kontique kontique | gzip > /home/you/backups/kontique-$(date +\%F).sql.gz && find /home/you/backups -name 'kontique-*.sql.gz' -mtime +30 -delete
```

Copy the backups off the server too (rsync to your other machine or object storage). A backup on the same disk is not a backup.

## 7. Security checklist

- [ ] `.env` is `chmod 600`, never in Git; secrets are long and random; staging uses different ones.
- [ ] Only ports 22/80/443 open; SSH key login; the database container publishes no ports.
- [ ] Cloudflare proxy on, SSL mode Full (strict); consider a WAF rate-limit rule on `/api/auth/*` once login exists.
- [ ] Server and Docker updated regularly; `git pull` + rebuild picks up dependency updates only when you decide.
- [ ] Rotating `AUTH_SECRET` signs everybody out (fine, by design).

## 8. Troubleshooting

| Symptom                                              | Likely cause → fix                                                                                                                                             |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Traefik answers 404                                  | router did not pick up the container: wrong `TRAEFIK_NETWORK`, `traefik.enable` missing, `APP_DOMAIN` typo → `docker compose config` shows the resolved labels |
| 502 / 504                                            | app not healthy yet or crashed → `docker compose logs app`; the labels must point to port 3000 (they do)                                                       |
| Certificate errors                                   | resolver name wrong, or the challenge cannot complete behind Cloudflare → see section 0; check Traefik's logs                                                  |
| Container restarts in a loop                         | read `docker compose logs app`: missing migrations folder, invalid `.env` (`AUTH_SECRET` too short), database not ready                                        |
| `ERROR: apps/api/prisma/migrations is missing`       | you never committed the first migration → on your machine `pnpm db:migrate --name init`, commit, push, pull on the server                                      |
| Login works but you are logged out immediately       | `APP_URL` is not the public `https://` address, or the proxy does not forward HTTPS → check `APP_DOMAIN` and Cloudflare SSL mode                               |
| `/api/health` says `db: down`                        | database container unhealthy or password changed after first start (the volume keeps the old one) → `docker compose logs db`                                   |
| Changed `POSTGRES_PASSWORD` and now nothing connects | PostgreSQL only reads it on first initialisation; change it inside the DB (`ALTER USER …`) or recreate the volume if there is no data                          |
