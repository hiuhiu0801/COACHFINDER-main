# AI local, web/Flutter deployed, and secrets

## Rule for secrets

`NVIDIA_API_KEY` belongs only to the Python Video AI process. It must never be
put in a Vite `VITE_*` variable, Flutter `--dart-define`, source code, Git, or
the browser. A `VITE_*` value is compiled into the public web bundle.

## The two current AI paths

| Path | Local service | Client contract | NVIDIA NIM |
| --- | --- | --- | --- |
| Video upload | `01_video_upload_ai`, FastAPI `http://127.0.0.1:8000` | `GET /exercises`, `POST /analyze` multipart | Optional natural-language enrichment only |
| Realtime Plank | `02_realtime_plank_ai`, FastAPI `ws://127.0.0.1:8010/ws/ai/plank` | Browser extracts MediaPipe landmarks and streams frames by WebSocket | Not used |

The Video AI output is MediaPipe BlazePose plus deterministic exercise rules.
NVIDIA NIM can phrase the already-calculated result, but cannot change scores,
repetitions, metrics, or issue codes. Realtime Plank loads the local TFLite
artifact and applies its temporal/session rules; it is independent of NVIDIA.

## Configure NVIDIA NIM locally

Create this file; it is ignored by Git:

`01_video_upload_ai/.env`

```dotenv
NVIDIA_API_KEY=nvapi-your-real-key
NVIDIA_NIM_MODEL=qwen/qwen3-next-80b-a3b-instruct
API_CORS_ORIGINS=http://localhost:5173,https://your-web.vercel.app
```

Run the service from `01_video_upload_ai`:

```powershell
uvicorn api.main:app --host 127.0.0.1 --port 8000
```

With no key, or when `enrich=false`, video analysis still runs. The response
uses rules-only feedback. The key is required only when the request sets
`enrich=true` and a natural-language NIM summary is desired.

## Web configuration

The web app reads these values at build time:

```dotenv
VITE_API_URL=https://your-be.up.railway.app
VITE_API_BASE_URL=https://your-be.up.railway.app
VITE_API_BASE_URLS=https://your-be.up.railway.app
VITE_WS_URL=https://your-be.up.railway.app/ws/chat
VITE_VIDEO_AI_URL=http://127.0.0.1:8000
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

`VITE_VIDEO_AI_URL` is only a URL. For a local presentation, a browser opened
on the same laptop can call the local Video AI process. If a browser blocks an
HTTPS Vercel page from fetching local HTTP, use a short-lived HTTPS tunnel for
the presentation and configure that HTTPS URL instead. Restrict FastAPI CORS
to the Vercel domain; do not make the local AI service permanently public.

Because Vite variables are baked into the build, changing a Vercel environment
variable requires a redeploy. Do not set a local laptop URL as the permanent
production value: every user would then try to call an AI server on their own
computer.

## Flutter configuration

Flutter talks to the Railway backend by default. For a real-time local Plank
demo on the presentation laptop, launch Flutter with the local browser client
URL as well:

```powershell
flutter run `
  --dart-define=API_BASE_URL=https://your-be.up.railway.app `
  --dart-define=AI_REALTIME_DEMO_URL=http://127.0.0.1:8011
```

The current Flutter screen opens this URL externally; it does not stream camera
frames through Railway. A physical phone must use the laptop LAN address, for
example `http://192.168.1.20:8011`, and both devices must be on the same Wi-Fi.
The local camera client must point its WebSocket to `ws://192.168.1.20:8010/ws/ai/plank`.

After a session, Flutter sends a summary to the deployed Spring Boot API. Spring
Boot stores the session and may ask OpenAI for a post-workout narrative. It does
not need the local TFLite file or NVIDIA key.

## Deployment decisions

### Presentation / current phase

1. Deploy Spring Boot and MySQL to Railway.
2. Deploy React/Vite to Vercel.
3. Keep both AI folders and models on the presentation laptop.
4. Run Video AI only when demonstrating upload analysis.
5. Run Realtime Plank and its camera client only when demonstrating Plank.
6. Build/install Flutter with the Railway URL; add the local realtime URL only
   to the demo build or `flutter run` command.

This is the safest short-term approach because the models and NVIDIA key remain
on the laptop.

### Production phase

1. Deploy Video AI as a separate authenticated HTTPS service. Give its
   `NVIDIA_API_KEY` only to that service.
2. Make Spring Boot call Video AI over private networking with an internal
   shared secret. The browser uploads to Spring Boot, not straight to AI.
3. Deploy Realtime Plank only after it has user authentication, a session/result
   callback to Spring Boot, and rate limits. Do not expose its unauthenticated
   WebSocket publicly as it is today.
4. Deploy a TURN server separately for WebRTC calls; Spring Boot/Railway is the
   signalling API, not the TURN relay.

