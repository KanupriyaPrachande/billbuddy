# BillBuddy AI: Scan to Claim

Team **ClaimCraft** — *A Digital Warranty Passport for every product you register.*

## Current Status: Step 1 Only
- React + Vite frontend (`/frontend`) with Home screen (4 steps + Google sign-in via Firebase Auth) and Upload screen (bill required, warranty doc & serial photo optional, image compression, camera upload).
- FastAPI backend (`/backend`) with:
  - `GET /api/health` (no auth)
  - `POST /api/extract` (verifies Firebase ID token, validates files up to 4 MB, extracts selectable PDF warranty text with `pypdf` or asks Gemini to transcribe it, calls Gemini with structured JSON output and model fallback, validates fields/dates/quotes, calculates `warrantyExpiry`, `returnBy`, and days left in `Asia/Kolkata` time).
- No Firestore writes, no QR codes, no passports list, and no fault assessment yet.

## Prerequisites
- Python 3.11+
- Node.js 20+
- A Gemini API key (`GEMINI_API_KEY`)
- A Firebase project with **Google Sign-In** enabled under Authentication (and `localhost` + your Cloud Run domain in Authorized domains)

## Local Setup & Run

### 1. Configure environment variables
Copy `.env.example`:
- Backend: set `GEMINI_API_KEY` and `FIREBASE_PROJECT_ID` in your shell or `.env` loader.
- Frontend: copy the `VITE_FIREBASE_*` keys into `frontend/.env`.

### 2. Run the backend (FastAPI)
```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt

# Windows PowerShell:
$env:GEMINI_API_KEY="your_key"
$env:FIREBASE_PROJECT_ID="your_firebase_project_id"
# macOS/Linux:
# export GEMINI_API_KEY="your_key"
# export FIREBASE_PROJECT_ID="your_firebase_project_id"

uvicorn backend.main:app --reload --port 8000
```

Health check: open `http://localhost:8000/api/health`

### 3. Run the frontend (React + Vite)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests to `http://127.0.0.1:8000`.

## Build & Run the Single Container Locally
```bash
docker build \
  --build-arg VITE_FIREBASE_API_KEY="your_api_key" \
  --build-arg VITE_FIREBASE_AUTH_DOMAIN="your_project.firebaseapp.com" \
  --build-arg VITE_FIREBASE_PROJECT_ID="your_project" \
  --build-arg VITE_FIREBASE_STORAGE_BUCKET="your_project.firebasestorage.app" \
  --build-arg VITE_FIREBASE_MESSAGING_SENDER_ID="your_sender_id" \
  --build-arg VITE_FIREBASE_APP_ID="your_app_id" \
  -t billbuddy-ai .

docker run --rm -p 8080:8080 \
  -e GEMINI_API_KEY="your_key" \
  -e FIREBASE_PROJECT_ID="your_project" \
  billbuddy-ai
```
Open `http://localhost:8080`.

## Deploy to Google Cloud Run
Because Vite embeds `VITE_FIREBASE_*` values at build time, build the image with Cloud Build or Docker using `--build-arg`, and pass `GEMINI_API_KEY` at runtime (never as a build arg):

```bash
export PROJECT_ID="your_gcp_project_id"
export REGION="asia-south1"
export IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/billbuddy/app:latest"

# Build & push with Artifact Registry / Cloud Build
docker build \
  --build-arg VITE_FIREBASE_API_KEY="your_api_key" \
  --build-arg VITE_FIREBASE_AUTH_DOMAIN="your_firebase_project.firebaseapp.com" \
  --build-arg VITE_FIREBASE_PROJECT_ID="your_firebase_project" \
  --build-arg VITE_FIREBASE_STORAGE_BUCKET="your_firebase_project.firebasestorage.app" \
  --build-arg VITE_FIREBASE_MESSAGING_SENDER_ID="your_sender_id" \
  --build-arg VITE_FIREBASE_APP_ID="your_app_id" \
  -t "$IMAGE" .

docker push "$IMAGE"

# Deploy to Cloud Run
gcloud run deploy billbuddy-ai \
  --image "$IMAGE" \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars "FIREBASE_PROJECT_ID=your_firebase_project,GEMINI_API_KEY=your_gemini_api_key"
```
(For stronger secret handling in production, store `GEMINI_API_KEY` in Secret Manager and use `--set-secrets`.)

After deploying, add the Cloud Run URL hostname to **Firebase Console → Authentication → Settings → Authorized domains**.
