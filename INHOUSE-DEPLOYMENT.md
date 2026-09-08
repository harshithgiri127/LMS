# Snapdeal Learning Hub — In-house deployment

This repository contains the complete LMS source:

- `artifacts/lms` — React/Vite frontend
- `artifacts/api-server` — Express API and CX login bootstrap
- `lib/db` — PostgreSQL schema and Drizzle database client
- `lib/api-client-react` — generated API client and React Query hooks
- `artifacts/lms/public` — training video files and static assets

The supported in-house layout is:

```text
Browser → Nginx :80/:443
             ├── /       → artifacts/lms/dist/public
             └── /api/*  → API server :8080 → PostgreSQL
```

The browser and API must be served from the same hostname. The frontend already
calls relative `/api/...` URLs, so no API URL needs to be compiled into the
frontend.

For local development, the Vite server proxies `/api` to
`http://127.0.0.1:8080` by default. Set `API_PROXY_TARGET` if your API is on a
different host or port.

## 1. Server prerequisites

Use a Linux server reachable by the company network with:

- Node.js 20 or newer (the development workspace currently uses Node.js 24)
- pnpm 10 or newer
- PostgreSQL 14 or newer
- Nginx
- `openssl` for generating the session secret

Install pnpm with the organization's approved Node package-management method.
Do not commit `.env` files, database passwords, or employee password exports.

## Quick local development

After creating the database and environment file, open two terminals:

Terminal 1 — API:

```bash
cd /opt/snapdeal-learning-hub
set -a
. /etc/snapdeal-learning-hub/lms.env
set +a
PORT=8080 NODE_ENV=development pnpm --filter @workspace/api-server run dev
```

Terminal 2 — frontend:

```bash
cd /opt/snapdeal-learning-hub
PORT=22419 BASE_PATH=/ NODE_ENV=development \
  pnpm --filter @workspace/lms run dev
```

Open `http://127.0.0.1:22419`. The frontend proxies its `/api` requests to the
API on port 8080. This is for development only; use the Nginx/systemd setup
below for the in-house service.

## 2. Create the PostgreSQL database

Run this as a PostgreSQL administrator, using a password managed by the
company's secret-management process:

```sql
CREATE ROLE snapdeal_lms LOGIN PASSWORD 'REPLACE_WITH_A_STRONG_DB_PASSWORD';
CREATE DATABASE snapdeal_lms OWNER snapdeal_lms;
```

If the role or database already exists, do not recreate it. Back up an existing
database before applying schema changes.

## 3. Copy and install the source

Copy the project directory to the server, for example:

```bash
sudo mkdir -p /opt/snapdeal-learning-hub
sudo chown "$USER":"$USER" /opt/snapdeal-learning-hub
cd /opt/snapdeal-learning-hub

# Copy/extract the project here, then:
pnpm install --frozen-lockfile
```

The project archive should include `pnpm-lock.yaml`. Do not copy
`node_modules`, `dist`, or `.env` from another machine; install dependencies on
the target server.

## 4. Configure environment variables

Create a protected environment file outside the repository:

```bash
sudo install -d -m 750 /etc/snapdeal-learning-hub
sudo sh -c 'umask 077; cp .env.example /etc/snapdeal-learning-hub/lms.env'
sudo chmod 600 /etc/snapdeal-learning-hub/lms.env
sudoedit /etc/snapdeal-learning-hub/lms.env
```

Set at least:

```dotenv
DATABASE_URL=postgresql://snapdeal_lms:DB_PASSWORD@127.0.0.1:5432/snapdeal_lms
SESSION_SECRET=GENERATE_A_UNIQUE_LONG_RANDOM_VALUE
PORT=8080
NODE_ENV=production
BASE_PATH=/
```

Generate the session secret rather than typing a predictable value:

```bash
openssl rand -hex 32
```

The same `SESSION_SECRET` must remain in place across restarts. Changing it
invalidates all active LMS sessions.

## 5. Apply the database schema

Load the environment and push the schema:

```bash
cd /opt/snapdeal-learning-hub
set -a
. /etc/snapdeal-learning-hub/lms.env
set +a

pnpm --filter @workspace/db run push
```

For an existing database, review the migration prompt and take a backup first.
Do **not** use `push-force` against an existing company database: it can offer
to delete records that are not represented by the current schema.

When the API starts for the first time, it idempotently creates the approved CX
login accounts that are missing from the database. It does not overwrite
existing employee profiles or password hashes.

## 6. Build the frontend and API

```bash
cd /opt/snapdeal-learning-hub
set -a
. /etc/snapdeal-learning-hub/lms.env
set +a

pnpm run typecheck:libs
pnpm --filter @workspace/lms run typecheck
pnpm --filter @workspace/api-server run typecheck

pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/lms run build
```

The outputs are:

- API: `artifacts/api-server/dist/index.mjs`
- Frontend: `artifacts/lms/dist/public`

## 7. Test the API before putting it behind Nginx

Start the API manually once:

```bash
cd /opt/snapdeal-learning-hub
set -a
. /etc/snapdeal-learning-hub/lms.env
set +a
pnpm --filter @workspace/api-server run start
```

From another terminal, check health:

```bash
curl -fsS http://127.0.0.1:8080/api/healthz
```

Expected response:

```json
{"status":"ok"}
```

Stop the foreground process after the check. The API needs PostgreSQL to be
available before it starts because the CX-account bootstrap runs at startup.

## 8. Run the API with systemd

Create `/etc/systemd/system/snapdeal-learning-hub-api.service`:

```ini
[Unit]
Description=Snapdeal Learning Hub API
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
Type=simple
User=snapdeal-lms
Group=snapdeal-lms
WorkingDirectory=/opt/snapdeal-learning-hub
EnvironmentFile=/etc/snapdeal-learning-hub/lms.env
ExecStart=/usr/bin/node --enable-source-maps /opt/snapdeal-learning-hub/artifacts/api-server/dist/index.mjs
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Adjust the `node` path with `command -v node` if Node is installed elsewhere.
Create the service user, ensure it can read the project and environment file,
then enable the service:

```bash
sudo useradd --system --home /opt/snapdeal-learning-hub --shell /usr/sbin/nologin snapdeal-lms
sudo chown -R snapdeal-lms:snapdeal-lms /opt/snapdeal-learning-hub
sudo systemctl daemon-reload
sudo systemctl enable --now snapdeal-learning-hub-api
sudo systemctl status snapdeal-learning-hub-api
curl -fsS http://127.0.0.1:8080/api/healthz
```

View API logs with:

```bash
sudo journalctl -u snapdeal-learning-hub-api -f
```

## 9. Serve the frontend with Nginx

Create an Nginx server block based on
`deploy/inhouse/nginx.conf.example`. Change `server_name` to the internal DNS
name used by employees:

```nginx
server {
    listen 80;
    server_name lms.intra.example;

    root /opt/snapdeal-learning-hub/artifacts/lms/dist/public;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Enable it, validate the configuration, and reload:

```bash
sudo ln -s /etc/nginx/sites-available/snapdeal-learning-hub \
  /etc/nginx/sites-enabled/snapdeal-learning-hub
sudo nginx -t
sudo systemctl reload nginx
```

Use the company's TLS termination or certificate process for HTTPS. Keep the
frontend and `/api` on the same hostname so browser requests and JWT-backed
sessions work without cross-origin configuration.

## 10. Verify the complete application

Open the internal hostname and check:

1. Sign in with an approved CX User ID and password.
2. Confirm the browser reaches `/dashboard`.
3. Open **Training Videos** and confirm every video is available immediately.
4. Open a video card and close the player.
5. Open **Practice with AI** and confirm the LMS page appears without launching
   Saarthi automatically.
6. Click **Open Saarthi** and confirm the external Saarthi tab is attempted.
7. Check the API logs for successful `/api/auth/login`, `/api/courses`, and
   `/api/progress/my` requests.

## Updating the in-house installation

Back up the database before updates:

```bash
pg_dump "$DATABASE_URL" > "backup-$(date +%Y%m%d-%H%M%S).sql"
```

Then deploy the new source, install with the lockfile, review and apply schema
changes, rebuild, and restart:

```bash
cd /opt/snapdeal-learning-hub
pnpm install --frozen-lockfile
set -a
. /etc/snapdeal-learning-hub/lms.env
set +a
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/lms run build
sudo systemctl restart snapdeal-learning-hub-api
sudo systemctl reload nginx
```

## Serving training videos from a private S3 bucket (optional)

By default, videos are served as static files by Nginx from
`artifacts/lms/dist/public`. For larger or confidential video libraries you can
instead keep the videos in a **private S3 bucket** and let the API hand each
logged-in user a short-lived presigned URL ("Model B"). The raw objects stay
private; only authenticated users receive a signed, expiring link.

### How it works

```text
User opens a video → frontend GET /api/videos/play-url?key=<object-key> (JWT)
                   → API verifies the JWT, presigns an S3 GetObject URL
                   → browser streams the video directly from S3 (expiring URL)
```

Videos are matched by their **S3 object key** in the frontend catalog
(`artifacts/lms/src/pages/VideosPage.tsx`), using the `videoKey` field, e.g.
`videoKey: "ED_intro.mp4"`. An entry may instead use `videoUrl` for a static
file; direct `videoUrl` values always take precedence over `videoKey`.

### 1. Create the private bucket and upload videos

```bash
aws s3api create-bucket \
  --bucket snapdeal-lms-videos \
  --region ap-south-1 \
  --create-bucket-configuration LocationConstraint=ap-south-1

# Keep the bucket private (default). Do NOT enable public access.
aws s3api put-public-access-block \
  --bucket snapdeal-lms-videos \
  --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

# Upload the videos (optionally under a prefix such as videos/).
aws s3 cp artifacts/lms/public/ED_intro.mp4 s3://snapdeal-lms-videos/ED_intro.mp4
```

The object key you upload to must match the `videoKey` used in the frontend
catalog (including any prefix configured via `S3_VIDEO_PREFIX`).

### 2. Configure bucket CORS

The browser fetches the video cross-origin from S3, so allow the LMS origin and
the `Range` header (needed for seeking):

```json
[
  {
    "AllowedOrigins": ["https://lms.intra.example"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range", "Authorization"],
    "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges"],
    "MaxAgeSeconds": 3000
  }
]
```

```bash
aws s3api put-bucket-cors \
  --bucket snapdeal-lms-videos \
  --cors-configuration file://cors.json
```

### 3. Grant the API read access (least privilege)

Prefer an **IAM role** attached to the server (EC2/ECS) over static keys. The
policy only needs `s3:GetObject` on the video objects:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::snapdeal-lms-videos/*"
    }
  ]
}
```

If no role is available, set `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` in
the environment file instead. Never commit these.

### 4. Set the API environment variables

Add to `/etc/snapdeal-learning-hub/lms.env` (see `.env.example`):

```dotenv
S3_BUCKET=snapdeal-lms-videos
AWS_REGION=ap-south-1
S3_VIDEO_PREFIX=
S3_PRESIGN_EXPIRES_SECONDS=900
```

Install the new dependencies and rebuild after pulling these changes:

```bash
pnpm install --frozen-lockfile
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/lms run build
sudo systemctl restart snapdeal-learning-hub-api
```

If `S3_BUCKET`/`AWS_REGION` are not set, the endpoint returns HTTP 503 and the
player shows an error, so configure them before switching videos to `videoKey`.

### Adding more videos later

1. Upload the file to the bucket (matching any `S3_VIDEO_PREFIX`).
2. Add an entry to `MOCK_VIDEOS_BASE` in
   `artifacts/lms/src/pages/VideosPage.tsx` with a unique `id` and
   `videoKey: "<object-key>"`.
3. Rebuild the frontend and redeploy `artifacts/lms/dist/public`.

## Troubleshooting

- **API exits immediately:** check `DATABASE_URL`, `SESSION_SECRET`, and
  `PORT`; then inspect `journalctl -u snapdeal-learning-hub-api`.
- **Frontend shows a blank page:** verify the Nginx `root` points to
  `artifacts/lms/dist/public` and that the SPA fallback is present.
- **Login returns 401:** verify the database schema exists and that the
  account bootstrap completed in the API logs. Do not put plaintext passwords
  in source control.
- **Videos do not play:** confirm the files under `artifacts/lms/public` were
  copied and were present when the frontend was built.
- **API calls return 404:** confirm Nginx preserves the `/api` prefix when
  proxying to the API.