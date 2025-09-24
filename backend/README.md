# Traffic Analysis API (FastAPI)

Run YOLO-based vehicle detection headlessly from a web endpoint.

## Setup

```bash
python -m venv .venv
.venv\\Scripts\\activate
pip install -r backend/requirements.txt
uvicorn backend.app:app --host 0.0.0.0 --port 8000 --reload
```

Optional env vars:
- `YOLO_MODEL_PATH` (default: `yolov5s.pt`)
- `YOLO_CONF` (default: `0.3`)

## Endpoints
- `GET /health` → `{ status: "ok" }`
- `POST /analyze` (multipart file: `file`) → JSON result with `vehicle_breakdown`, `total_vehicles`, and `filename` pointing to `/snapshots/...`.
- `GET /demo/stream` → MJPEG stream of YOLO-processed frames from `backend/demo_videos/2.mp4`.

## Notes
- Snapshots are saved under `backend/snapshots` and served at `/snapshots/...`.
- Uses PyTorch Hub to load YOLOv5. First run will download weights if not present.
- Place your prototype video at `backend/demo_videos/2.mp4` for the demo stream.

