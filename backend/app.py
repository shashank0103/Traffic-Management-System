import os
import io
import cv2
import time
import json
import uuid
import numpy as np
from datetime import datetime
from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.responses import StreamingResponse
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel


SNAPSHOT_DIR = os.path.join(os.path.dirname(__file__), "snapshots")
os.makedirs(SNAPSHOT_DIR, exist_ok=True)
DEMO_DIR = os.path.join(os.path.dirname(__file__), "demo_videos")
os.makedirs(DEMO_DIR, exist_ok=True)
ASSET_MAP = {
    1: os.path.join(DEMO_DIR, "junction1.mp4"),
    2: os.path.join(DEMO_DIR, "junction2.mp4"),
    3: os.path.join(DEMO_DIR, "junction3.mp4"),
    4: os.path.join(DEMO_DIR, "junction4.mp4"),
}
last_counts = {}


class VehicleAnalysisResult(BaseModel):
    timestamp: str
    frame_number: int
    total_vehicles: int
    vehicle_breakdown: dict
    filename: str | None
    detections: int
    video_file: str
    duration_seconds: float


def load_yolov5(model_path: str = "yolov5s.pt", conf: float = 0.3, iou: float = 0.3):
    try:
        import torch
        model = torch.hub.load('ultralytics/yolov5', 'custom', path=model_path)
        model.conf = conf
        model.iou = iou
        return model
    except Exception as e:
        raise RuntimeError(f"Failed to load YOLOv5 model: {e}")


class HeadlessVehicleDetector:
    def __init__(self, model_path: str = "yolov5s.pt", confidence_threshold: float = 0.3):
        self.confidence_threshold = confidence_threshold
        self.nms_threshold = 0.3
        self.vehicle_classes = {2: 'car', 3: 'motorcycle', 5: 'bus', 7: 'truck', 1: 'auto'}
        self.auto_detection_enabled = True
        self.model = load_yolov5(model_path, confidence_threshold, self.nms_threshold)

    def detect_auto_rickshaw(self, detection, frame_shape):
        x, y, w, h = detection['bbox']
        aspect_ratio = w / h if h > 0 else 0
        relative_area = (w * h) / (frame_shape[0] * frame_shape[1])
        if (0.7 < aspect_ratio < 1.8 and 0.002 < relative_area < 0.08 and detection['confidence'] > 0.2):
            if detection['class'] == 1:
                return True
        return False

    def merge_overlapping_detections(self, detections):
        if len(detections) <= 1:
            return detections
        detections.sort(key=lambda x: x['confidence'], reverse=True)
        merged = []
        for detection in detections:
            overlap_found = False
            x1, y1, w1, h1 = detection['bbox']
            for existing in merged:
                x2, y2, w2, h2 = existing['bbox']
                intersection_area = max(0, min(x1 + w1, x2 + w2) - max(x1, x2)) * max(0, min(y1 + h1, y2 + h2) - max(y1, y2))
                union_area = w1 * h1 + w2 * h2 - intersection_area
                if union_area > 0:
                    iou = intersection_area / union_area
                    if iou > 0.3:
                        overlap_found = True
                        break
            if not overlap_found:
                merged.append(detection)
        return merged

    def detect_vehicles(self, frame_bgr: np.ndarray):
        results = self.model(frame_bgr)
        detections = []
        frame_shape = frame_bgr.shape
        for *box, conf, cls in results.xyxy[0].cpu().numpy():
            x1, y1, x2, y2 = map(int, box)
            w, h = x2 - x1, y2 - y1
            detection = {'bbox': [x1, y1, w, h], 'confidence': float(conf), 'class': int(cls), 'class_name': 'unknown'}
            if int(cls) in self.vehicle_classes and conf > self.confidence_threshold:
                detection['class_name'] = self.vehicle_classes[int(cls)]
                detections.append(detection)
            elif self.auto_detection_enabled and self.detect_auto_rickshaw(detection, frame_shape):
                detection['class_name'] = 'auto'
                detection['confidence'] = min(float(conf) * 1.2, 1.0)
                detections.append(detection)
            elif (int(cls) in [2, 3] and conf > 0.15 and 0.6 < (w / h if h else 0) < 2.0 and 1000 < w * h < 25000):
                detection['class_name'] = 'auto'
                detection['confidence'] = float(conf)
                detections.append(detection)
        return self.merge_overlapping_detections(detections)

    @staticmethod
    def count_vehicles(detections):
        counts = {}
        for d in detections:
            counts[d['class_name']] = counts.get(d['class_name'], 0) + 1
        return counts

    def analyze_video(self, video_path: str, take_snapshot_at_ratio: float = 0.5) -> VehicleAnalysisResult:
        if not os.path.exists(video_path):
            raise FileNotFoundError("Video file not found")
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise RuntimeError("Cannot open video file")
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 1
        fps = float(cap.get(cv2.CAP_PROP_FPS)) or 30.0
        target_frame = int(total_frames * take_snapshot_at_ratio)
        cap.set(cv2.CAP_PROP_POS_FRAMES, target_frame)
        ret, frame = cap.read()
        if not ret:
            cap.release()
            raise RuntimeError("Failed to read frame for analysis")
        frame = cv2.resize(frame, (800, 600))
        detections = self.detect_vehicles(frame)
        vehicle_counts = self.count_vehicles(detections)
        snapshot_name = f"snapshot_{uuid.uuid4().hex}.jpg"
        snapshot_path = os.path.join(SNAPSHOT_DIR, snapshot_name)
        # draw simple boxes
        color_map = {'car': (0, 255, 0), 'motorcycle': (255, 0, 0), 'bus': (0, 0, 255), 'truck': (255, 255, 0), 'auto': (255, 0, 255)}
        for d in detections:
            x, y, w, h = d['bbox']
            cv2.rectangle(frame, (x, y), (x + w, y + h), color_map.get(d['class_name'], (255, 255, 255)), 2)
            label = f"{d['class_name']} {d['confidence']:.2f}"
            cv2.putText(frame, label, (x, max(0, y - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
        cv2.imwrite(snapshot_path, frame)
        duration_seconds = total_frames / fps if fps else 0.0
        cap.release()
        return VehicleAnalysisResult(
            timestamp=datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            frame_number=target_frame,
            total_vehicles=sum(vehicle_counts.values()),
            vehicle_breakdown=vehicle_counts,
            filename=f"/snapshots/{snapshot_name}",
            detections=len(detections),
            video_file=os.path.basename(video_path),
            duration_seconds=duration_seconds,
        )


app = FastAPI(title="Traffic Analysis API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/snapshots", StaticFiles(directory=SNAPSHOT_DIR), name="snapshots")

detector = None
app_state = {
    "manual_override": False,
    "emergency_mode": False,
}
main_state = {
    "running": False,
    "paused": False,
    "last_counts": {"total": 0, "breakdown": {}},
    "last_frame": None,
}

from threading import Thread, Lock
main_lock = Lock()
main_thread = None


@app.on_event("startup")
def on_startup():
    global detector
    model_path = os.environ.get("YOLO_MODEL_PATH", "yolov5s.pt")
    detector = HeadlessVehicleDetector(model_path=model_path, confidence_threshold=float(os.environ.get("YOLO_CONF", "0.3")))
    # Auto-populate demo_videos from src/assets if missing
    try:
        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir))
        src_assets = os.path.join(project_root, 'src', 'assets')
        for i in range(1, 5):
            dst = os.path.join(DEMO_DIR, f'junction{i}.mp4')
            if not os.path.exists(dst):
                src = os.path.join(src_assets, f'junction{i}.mp4')
                if os.path.exists(src):
                    try:
                        with open(src, 'rb') as fsrc, open(dst, 'wb') as fdst:
                            fdst.write(fsrc.read())
                    except Exception:
                        pass
    except Exception:
        # Non-fatal
        pass

def _ensure_main_running():
    global main_thread
    if main_state["running"] and main_thread and main_thread.is_alive():
        return
    video_path = os.path.join(DEMO_DIR, "2.mp4")
    if not os.path.exists(video_path):
        # fallback to junction1 if present
        alt = os.path.join(DEMO_DIR, "junction1.mp4")
        video_path = alt if os.path.exists(alt) else video_path
    main_state["paused"] = False
    main_state["running"] = True

    def _run():
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            main_state["running"] = False
            return
        # Prefer higher FPS feel
        fps = float(cap.get(cv2.CAP_PROP_FPS)) or 30.0
        target_fps = min(30.0, max(20.0, fps))
        try:
            while main_state["running"]:
                if main_state["paused"]:
                    time.sleep(0.05)
                    continue
                ret, frame = cap.read()
                if not ret:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                    continue
                frame = cv2.resize(frame, (960, 540))
                detections = detector.detect_vehicles(frame)
                counts = HeadlessVehicleDetector.count_vehicles(detections)
                total = sum(counts.values())
                # draw
                color_map = {'car': (0, 255, 0), 'motorcycle': (255, 0, 0), 'bus': (0, 0, 255), 'truck': (255, 255, 0), 'auto': (255, 0, 255)}
                for d in detections:
                    x, y, w, h = d['bbox']
                    cv2.rectangle(frame, (x, y), (x + w, y + h), color_map.get(d['class_name'], (255, 255, 255)), 2)
                cv2.rectangle(frame, (10, 10), (280, 100), (0, 0, 0), -1)
                cv2.putText(frame, f"Vehicles: {total}", (20, 45), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0,255,255), 2)
                y = 75
                for k, v in counts.items():
                    cv2.putText(frame, f"{k}:{v}", (20, y), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255,255,255), 1)
                    y += 20
                ok, jpeg = cv2.imencode('.jpg', frame)
                if ok:
                    with main_lock:
                        main_state["last_counts"] = {"total": total, "breakdown": counts}
                        main_state["last_frame"] = jpeg.tobytes()
                time.sleep(1.0 / target_fps)
        finally:
            cap.release()
            main_state["running"] = False

    main_thread = Thread(target=_run, daemon=True)
    main_thread.start()


@app.get("/main/stream")
def main_stream():
    if not main_state["running"]:
        raise HTTPException(status_code=409, detail="Main analysis not started")

    def gen():
        boundary = b"frame"
        while True:
            with main_lock:
                frame = main_state.get("last_frame")
            if frame is None:
                time.sleep(0.03)
                continue
            yield (b"--" + boundary + b"\r\n" +
                   b"Content-Type: image/jpeg\r\n\r\n" + frame + b"\r\n")
            time.sleep(0.02)

    return StreamingResponse(gen(), media_type='multipart/x-mixed-replace; boundary=frame')


@app.post("/main/control")
def main_control(action: str = Query(..., pattern="^(start|pause|resume|stop)$")):
    if action == "start":
        _ensure_main_running()
        return {"running": main_state["running"], "paused": main_state["paused"]}
    if not main_state["running"]:
        return {"running": False, "paused": False}
    if action == "pause":
        main_state["paused"] = True
    elif action == "resume":
        main_state["paused"] = False
    elif action == "stop":
        main_state["running"] = False
    return {"running": main_state["running"], "paused": main_state["paused"]}


@app.get("/main/stats")
def main_stats():
    with main_lock:
        return main_state["last_counts"]


@app.post("/main/capture")
def main_capture():
    _ensure_main_running()
    with main_lock:
        buf = main_state.get("last_frame")
    if not buf:
        raise HTTPException(status_code=503, detail="No frame available")
    snap_name = f"main_{uuid.uuid4().hex}.jpg"
    snap_path = os.path.join(SNAPSHOT_DIR, snap_name)
    with open(snap_path, 'wb') as f:
        f.write(buf)
    return {"filename": f"/snapshots/{snap_name}"}


@app.post("/analyze", response_model=VehicleAnalysisResult)
async def analyze_video(file: UploadFile = File(...)):
    if not file.filename.lower().endswith((".mp4", ".avi", ".mov", ".mkv", ".wmv", ".flv")):
        raise HTTPException(status_code=400, detail="Unsupported file type")
    tmp_dir = os.path.join(os.path.dirname(__file__), "tmp")
    os.makedirs(tmp_dir, exist_ok=True)
    tmp_path = os.path.join(tmp_dir, f"upload_{uuid.uuid4().hex}_{os.path.basename(file.filename)}")
    try:
        content = await file.read()
        with open(tmp_path, "wb") as f:
            f.write(content)
        result = detector.analyze_video(tmp_path)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        try:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
        except Exception:
            pass


@app.get("/health")
def health():
    return {"status": "ok", "manual_override": app_state["manual_override"], "emergency_mode": app_state["emergency_mode"]}


def _mjpeg_generator(video_path: str, stream_id: str | None = None):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError("Cannot open demo video")
    fps = float(cap.get(cv2.CAP_PROP_FPS)) or 25.0
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            frame = cv2.resize(frame, (800, 600))
            detections = detector.detect_vehicles(frame)
            # draw boxes
            color_map = {'car': (0, 255, 0), 'motorcycle': (255, 0, 0), 'bus': (0, 0, 255), 'truck': (255, 255, 0), 'auto': (255, 0, 255)}
            for d in detections:
                x, y, w, h = d['bbox']
                cv2.rectangle(frame, (x, y), (x + w, y + h), color_map.get(d['class_name'], (255, 255, 255)), 2)
                cv2.putText(frame, d['class_name'], (x, max(0, y - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1)
            # counts overlay and cache last counts
            counts = HeadlessVehicleDetector.count_vehicles(detections)
            total = sum(counts.values())
            if stream_id is not None:
                last_counts[stream_id] = {"total": total, "breakdown": counts}
            cv2.rectangle(frame, (10, 10), (260, 90), (0, 0, 0), -1)
            cv2.putText(frame, f"Vehicles: {total}", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0,255,255), 2)
            y = 65
            for k, v in counts.items():
                cv2.putText(frame, f"{k}:{v}", (20, y), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1)
                y += 18
            # encode JPEG
            ret, jpeg = cv2.imencode('.jpg', frame)
            if not ret:
                continue
            data = jpeg.tobytes()
            yield (b"--frame\r\n"
                   b"Content-Type: image/jpeg\r\n\r\n" + data + b"\r\n")
            time.sleep(1.0 / fps)
    finally:
        cap.release()


@app.get("/demo/stream/{video_id}")
def demo_stream(video_id: int):
    path = ASSET_MAP.get(video_id)
    if not path or not os.path.exists(path):
        raise HTTPException(status_code=404, detail=f"Demo video not found for id {video_id}. Place files as backend/demo_videos/junction{video_id}.mp4")
    return StreamingResponse(_mjpeg_generator(path, stream_id=str(video_id)), media_type='multipart/x-mixed-replace; boundary=frame')


@app.get("/demo/stats/{video_id}")
def demo_stats(video_id: int):
    data = last_counts.get(str(video_id))
    if not data:
        return {"total": 0, "breakdown": {}}
    return data


@app.get("/demo/exists/{video_id}")
def demo_exists(video_id: int):
    path = ASSET_MAP.get(video_id)
    return {"exists": bool(path and os.path.exists(path))}


@app.get("/demo/frame/{video_id}")
def demo_frame(video_id: int):
    path = ASSET_MAP.get(video_id)
    if not path or not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Demo video not found")
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        raise HTTPException(status_code=500, detail="Cannot open demo video")
    try:
        ret, frame = cap.read()
        if not ret:
            raise HTTPException(status_code=500, detail="Failed to read frame")
        frame = cv2.resize(frame, (800, 600))
        detections = detector.detect_vehicles(frame)
        color_map = {'car': (0, 255, 0), 'motorcycle': (255, 0, 0), 'bus': (0, 0, 255), 'truck': (255, 255, 0), 'auto': (255, 0, 255)}
        for d in detections:
            x, y, w, h = d['bbox']
            cv2.rectangle(frame, (x, y), (x + w, y + h), color_map.get(d['class_name'], (255, 255, 255)), 2)
            cv2.putText(frame, d['class_name'], (x, max(0, y - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1)
        counts = HeadlessVehicleDetector.count_vehicles(detections)
        total = sum(counts.values())
        last_counts[str(video_id)] = {"total": total, "breakdown": counts}
        cv2.rectangle(frame, (10, 10), (260, 90), (0, 0, 0), -1)
        cv2.putText(frame, f"Vehicles: {total}", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0,255,255), 2)
        y = 65
        for k, v in counts.items():
            cv2.putText(frame, f"{k}:{v}", (20, y), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1)
            y += 18
        ok, jpeg = cv2.imencode('.jpg', frame)
        if not ok:
            raise HTTPException(status_code=500, detail="JPEG encode failed")
        return Response(content=jpeg.tobytes(), media_type='image/jpeg')
    finally:
        cap.release()


# -------- Additional Prototype Routes --------

@app.get("/junctions")
def get_junctions():
    # Attempt live counts; fallback to defaults
    def j_data(i, name, level, current_cycle, ai_cycle):
        stats = last_counts.get(str(i), {"total": 0, "breakdown": {}})
        return {
            "id": i,
            "name": name,
            "trafficLevel": level,
            "vehicleCount": max(0, int(stats.get("total", 0))),
            "currentCycle": current_cycle,
            "aiOptimizedCycle": ai_cycle,
            "streamUrl": f"/demo/stream/{i}",
            "statsUrl": f"/demo/stats/{i}",
        }
    return [
        j_data(1, 'Main Street & 1st Avenue', 'high', 120, 95),
        j_data(2, 'Central Plaza & Broadway', 'medium', 90, 75),
        j_data(3, 'University Drive & Campus Rd', 'low', 60, 55),
        j_data(4, 'Industrial Zone & Highway 101', 'high', 150, 110),
    ]


@app.get("/metrics")
def get_metrics():
    # Simple derivation from counts
    totals = [last_counts.get(str(i), {"total": 20}).get("total", 20) for i in range(1, 5)]
    busiest_index = int(np.argmax(totals)) if len(totals) else 0
    calmest_index = int(np.argmin(totals)) if len(totals) else 0
    names = ['Main Street', 'Central Plaza', 'University Drive', 'Industrial Zone']
    commute_reduction = 23
    trend = [
        {"time": t, "level": v} for t, v in zip(
            ["12 AM","3 AM","6 AM","9 AM","12 PM","3 PM","6 PM","9 PM","12 AM"],
            [20,15,35, max(50, totals[0] if totals else 85), 70, 60, max(60, totals[3] if totals else 90), 45, 25]
        )
    ]
    return {
        "commuteReduction": commute_reduction,
        "busiestStreet": {"name": names[busiest_index], "vehicles": totals[busiest_index]},
        "calmestStreet": {"name": names[calmest_index], "vehicles": totals[calmest_index]},
        "congestionTrend": trend,
    }


@app.get("/alerts")
def get_alerts():
    return [
        {
            "title": "Heavy Congestion Predicted",
            "description": "Main Street intersection expected to experience severe delays in next 8 minutes",
            "location": "Main Street & 1st Avenue",
            "severity": "major",
            "predictedTime": "2:45 PM",
            "currentWait": "3.2 minutes",
        },
        {
            "title": "Traffic Pattern Anomaly",
            "description": "Unusual traffic buildup detected at Industrial Zone intersection",
            "location": "Industrial Zone & Highway 101",
            "severity": "minor",
            "predictedTime": "2:50 PM",
            "currentWait": "1.8 minutes",
        },
    ]


@app.get("/comparison")
def get_comparison():
    return {
        "traditional": {"avgWaitTime": 45, "queueLength": 12, "throughput": 28, "signalCycle": 120},
        "aiOptimized": {"avgWaitTime": 32, "queueLength": 8, "throughput": 35, "signalCycle": 95},
    }


@app.post("/control/manual_override")
def set_manual_override(enabled: bool):
    app_state["manual_override"] = bool(enabled)
    return {"manual_override": app_state["manual_override"]}


@app.post("/control/emergency")
def set_emergency(enabled: bool):
    app_state["emergency_mode"] = bool(enabled)
    return {"emergency_mode": app_state["emergency_mode"]}


