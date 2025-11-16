## TriFetch ECG Event Classification System

This repo contains my take‑home solution for the TriFetch assignment: a small full‑stack app that loads ECG episodes, runs a simple arrhythmia classifier, and visualizes the signal in a UI that’s close to the provided screenshots.

---

### Project Structure

```
trifetch/
├── backend/                 # FastAPI backend (Python)
│   ├── app/
│   │   ├── api/            # API routes
│   │   ├── models/         # ML models and training
│   │   ├── preprocessing/  # Feature extraction
│   │   ├── utils/          # Data loading utilities
│   │   └── main.py         # FastAPI application entry point
│   └── requirements.txt
├── frontend/               # Angular 17 frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/ # UI components
│   │   │   ├── services/   # API service
│   │   │   └── app.module.ts
│   └── package.json
├── test-trifetch/          # ECG dataset (provided)
└── README.md
```

---

### What this app does

- **Events table (screenshot #1 style)**  
  - Lists all events from the `test-trifetch` dataset.  
  - Shows patient ID, event type (AFIB, VTACH, PAUSE), event time, time in queue, and a fake “Technician”.  
  - Includes simple status tabs (“Unreviewed”, etc.), search, sorting, and pagination.

- **Event detail view (screenshot #2 style)**  
  - Large **single‑channel ECG waveform** (ch1) drawn on a **red square ECG grid**, in black like the provided UI.  
  - Vertical red event marker at the detected event index, with timing labels.  
  - Left info panel (tabs, event metadata), center ECG viewer, right AI panel (decision + reasoning), and bottom action bar (Accept / Reject / navigation) roughly matching the layout of the MoMe UI.

- **Backend / ML**  
  - Loads the raw ECG text files (3 × 30s = 90s per event, 200 Hz) and the `event_*.json` metadata.  
  - Uses `EventIndex` to locate the event inside the 90‑second trace.  
  - Extracts simple statistical, HRV‑like, and frequency‑domain features from both channels.  
  - Trains a small Random Forest classifier to label episodes as AF / VTACH / PAUSE.  
  - Serves episodes and predictions via a FastAPI backend.

The focus is on a clean end‑to‑end pipeline and a UI that feels close to the provided screenshots, not on squeezing out maximum model performance.

---

### Prerequisites

- **Python**: 3.9+  
- **Node.js**: a version compatible with Angular 17 (20.x works fine)  
- **npm** (or `yarn`, if you prefer)

---

### How to run the project

#### 1. Backend (FastAPI)

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create and activate a virtual environment (recommended):**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install backend dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Train the classifier (first run only):**
   ```bash
   cd app
   python -m models.train_model
   ```
   This script:
   - Loads all events from `test-trifetch/`  
   - Extracts features from both channels  
   - Trains a Random Forest classifier  
   - Saves it as `app/models/arrhythmia_classifier.pkl`

5. **Start the API:**
   ```bash
   # From backend directory (one level above app/)
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```
   
   Useful URLs:
   - **API root**: `http://localhost:8000`
   - **Swagger docs**: `http://localhost:8000/docs`
   - **Health check**: `http://localhost:8000/api/health`

---

#### 2. Frontend (Angular)

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install frontend dependencies:**
   ```bash
   npm install
   ```

3. **Start the dev server:**
   ```bash
   npm start
   # or
   ng serve
   ```
   
   App will be available at:
   - `http://localhost:4200`

4. **(Optional) Production build:**
   ```bash
   npm run build
   ```

---

### API overview (for quick testing)

- **`GET /api/health`** – basic health info (data loader + classifier status).  
- **`GET /api/events`** – list of all events with metadata used by the Angular table.  
- **`GET /api/events/{event_id}`** – full event payload:
  - `metadata` (patient ID, event time, name, rejection flag, EventIndex)  
  - `ecg_data` (combined 90‑second ch1/ch2 arrays)  
  - `event_position` (sample index + time in seconds)  
- **`POST /api/classify`** – classify arbitrary ECG arrays into AF / VTACH / PAUSE.

You can try these directly from `http://localhost:8000/docs`.

---

### Technical choices (short version)

- **Backend**: FastAPI + Python  
  - Easy to spin up a small API with type hints and automatic docs.  
  - Plays nicely with numpy / pandas for signal work.

- **Model**: Random Forest classifier  
  - Simple, fast, and easy to reason about.  
  - Good enough for a demo given limited time; focus is on the pipeline, not SOTA accuracy.

- **Features**:  
  - Basic stats (mean, std, percentiles, range).  
  - Very lightweight HRV‑style features (peak spacing on the raw trace).  
  - Simple FFT‑based band powers.  
  - Extracted per channel and concatenated.

- **Frontend**: Angular 17 + custom canvas chart  
  - Angular works well for strongly typed, componentized UIs.  
  - Canvas gives full control to mimic the ECG paper look (red grid + black waveform).

If we had more time, natural next steps would be: proper R‑peak detection, a small CNN/LSTM model, zoom/pan on the chart, and more realistic AI explanation text.

---

### Dataset notes

- 6 folders: `AF_Approved`, `AF_Rejected`, `VTACH_Approved`, `VTACH_Rejected`, `PAUSE_Approved`, `PAUSE_Rejected`.  
- 23 events per folder ⇒ **138 events total**.  
- Each event:  
  - `event_<id>.json` with metadata (`Event_Name`, `EventOccuredTime`, `IsRejected`, `EventIndex`, etc.).  
  - 3 ECG files (30s each) at 200 Hz → 6000 samples/file.  
  - Combined into a single 90‑second trace (18,000 samples).

`EventIndex` is treated as a sample index into this 90‑second signal and is what drives the vertical event marker in the UI.

---

### For reviewers

- This code is intended for the **TriFetch take‑home** only; it’s not production‑hardened.  
- I leaned towards:
  - Clear data pipeline + reasonable abstractions.  
  - UI that’s visually close to the provided mocks.  
  - A simple but honest ML story I can walk through in an interview.

If you’d like me to focus on any particular part during our conversation (signal processing, model choices, or frontend architecture), I’m happy to go deeper.


