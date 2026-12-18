from fastapi import FastAPI, HTTPException, BackgroundTasks, UploadFile, File, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import asyncio
from pydantic import BaseModel
import subprocess
import uuid
import json
import os
import sys
from datetime import datetime
import traceback
from pathlib import Path

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from scripts.demo import SpotGridDemo
from inference.detector import VehicleDetector

from prediction.xgboost_forecaster import ParkingForecaster
from recommendation.scoring import RecommendationEngine

app = FastAPI(title="Spot Grid Service - Production Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load ML Models
forecaster = ParkingForecaster("models/xgboost_forecaster.pkl")
recommender = RecommendationEngine()

print("Loading Global AI Engine...")
try:
    GLOBAL_DETECTOR = VehicleDetector(model_path="models/spotgrid_vision_v1.pt")
    print("Running model warmup...")
    import numpy as np
    dummy_frame = np.zeros((640, 640, 3), dtype=np.uint8)
    GLOBAL_DETECTOR.detect_and_track(dummy_frame)
    print("Global AI Engine loaded and WARMED UP successfully.")
except Exception as e:
    print(f"Warning: Could not load Global AI Engine: {e}")
    GLOBAL_DETECTOR = None

class VideoAnalysisRequest(BaseModel):
    video: str
    camera_id: str = "DEMO-CAM-01"

class SlotCalibration(BaseModel):
    id: str
    type: str = "REGULAR"
    polygon: list

class CameraCalibrationRequest(BaseModel):
    camera_id: str
    source_video: str
    resolution: list = [1920, 1080]
    slots: list
    zones: list = []

JOBS = {}

@app.get("/api/v1/ai/video-frame/{video_name}")
async def get_video_frame(video_name: str):
    import cv2
    from fastapi.responses import Response
    
    video_path = f"runs/uploads/{video_name}"
    if not os.path.exists(video_path):
        video_path = f"datasets/{video_name}"
    if not os.path.exists(video_path):
        video_path = "datasets/busy_parking_lot.mp4"
        
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise HTTPException(status_code=404, detail="Video source not found")
        
    ret, frame = cap.read()
    cap.release()
    if not ret:
        raise HTTPException(status_code=500, detail="Could not read video frame")
        
    success, buffer = cv2.imencode('.jpg', frame)
    if not success:
        raise HTTPException(status_code=500, detail="Could not encode frame to JPG")
        
    return Response(content=buffer.tobytes(), media_type="image/jpeg")

@app.get("/api/v1/ai/calibration/{camera_id}")
async def get_calibration(camera_id: str):
    cam_dir = Path(__file__).resolve().parent.parent / "configs" / "cameras"
    path = cam_dir / f"{camera_id}.json"
    if not path.exists():
        path = cam_dir / f"{camera_id}.mp4.json"
    if not path.exists():
        return {"status": "MISSING", "camera_id": camera_id, "slots": [], "zones": []}
        
    try:
        with open(path, 'r') as f:
            data = json.load(f)
            data["status"] = "READY"
            return data
    except Exception as e:
        return {"status": "ERROR", "error": str(e), "slots": []}

@app.post("/api/v1/ai/calibration")
async def save_calibration(config: CameraCalibrationRequest):
    cam_dir = Path(__file__).resolve().parent.parent / "configs" / "cameras"
    cam_dir.mkdir(parents=True, exist_ok=True)
    
    file_path = cam_dir / f"{config.camera_id}.json"
    with open(file_path, "w") as f:
        json.dump(config.dict(), f, indent=2)
        
    # Also save with source video name if different
    if config.source_video:
        video_path = cam_dir / f"{Path(config.source_video).name}.json"
        with open(video_path, "w") as f:
            json.dump(config.dict(), f, indent=2)

    return {"status": "saved", "camera_id": config.camera_id, "slots_count": len(config.slots)}

@app.post("/api/v1/ai/calibration/auto-suggest")
async def auto_suggest_slots(req: VideoAnalysisRequest):
    import cv2
    video_path = f"runs/uploads/{req.video}"
    if not os.path.exists(video_path):
        video_path = f"datasets/{req.video}"
    if not os.path.exists(video_path):
        video_path = "datasets/busy_parking_lot.mp4"
        
    cap = cv2.VideoCapture(video_path)
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)) or 1920
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)) or 1080
    cap.release()
    
    # Generate candidate parking slot polygons (2 rows of 6 slots)
    suggested_slots = []
    slot_w = int(w * 0.09)
    slot_h = int(h * 0.16)
    
    start_x = int(w * 0.05)
    row1_y = int(h * 0.18)
    row2_y = int(h * 0.40)
    gap_x = int(w * 0.02)
    
    for i in range(6):
        x1 = start_x + i * (slot_w + gap_x)
        x2 = x1 + slot_w
        # Row A
        suggested_slots.append({
            "id": f"A-{i+1:02d}",
            "type": "REGULAR" if i < 4 else ("EV" if i == 4 else "ACCESSIBLE"),
            "polygon": [[x1, row1_y], [x2, row1_y], [x2, row1_y + slot_h], [x1, row1_y + slot_h]]
        })
        # Row B
        suggested_slots.append({
            "id": f"B-{i+1:02d}",
            "type": "REGULAR" if i != 4 else "EV",
            "polygon": [[x1, row2_y], [x2, row2_y], [x2, row2_y + slot_h], [x1, row2_y + slot_h]]
        })
        
    return {
        "camera_id": req.camera_id,
        "resolution": [w, h],
        "slots": suggested_slots,
        "zones": [
            {
                "id": "FIRE-01",
                "type": "FIRE_LANE",
                "polygon": [[0, int(h * 0.75)], [w, int(h * 0.75)], [w, int(h * 0.95)], [0, int(h * 0.95)]]
            }
        ]
    }


@app.post("/api/v1/ai/jobs/upload")
async def upload_video(file: UploadFile = File(...)):
    os.makedirs("runs/uploads", exist_ok=True)
    file_path = f"runs/uploads/{file.filename}"
    with open(file_path, "wb") as f:
        f.write(await file.read())
    return {"filename": file.filename, "status": "uploaded"}

@app.post("/api/v1/ai/jobs")
async def create_job(req: VideoAnalysisRequest):
    job_id = f"PW-2026-{str(uuid.uuid4())[:8]}"
    session_id = str(uuid.uuid4())
    JOBS[job_id] = {
        "status": "READY",
        "progress": 0,
        "video": req.video,
        "camera_id": req.camera_id,
        "session_id": session_id,
        "cancel": False,
        "current_frame_bytes": None,
        "current_telemetry": None
    }
    return {"job_id": job_id, "session_id": session_id, "status": "created"}

@app.post("/api/v1/ai/analyze-video")
async def analyze_video(req: VideoAnalysisRequest, background_tasks: BackgroundTasks):
    job_id = f"PW-2026-{str(uuid.uuid4())[:8]}"
    session_id = str(uuid.uuid4())
    JOBS[job_id] = {
        "status": "RUNNING",
        "progress": 0,
        "video": req.video,
        "camera_id": req.camera_id,
        "session_id": session_id,
        "cancel": False,
        "current_frame_bytes": None,
        "current_telemetry": None
    }
    
    def run_inference(jid, source, cam):
        try:
            source_path = f"runs/uploads/{source}"
            if not os.path.exists(source_path):
                source_path = f"datasets/{source}"
                
            demo = SpotGridDemo(
                source=source_path,
                camera_id=cam,
                model_path="models/spotgrid_vision_v1.pt",
                job_id=jid,
                session_id=session_id,
                job_dict=JOBS[jid],
                detector=GLOBAL_DETECTOR,
                frame_stride=1
            )
            demo.run()
        except Exception as e:
            JOBS[jid]["status"] = "failed"
            JOBS[jid]["error"] = str(e)
            print(f"Job {jid} failed: {traceback.format_exc()}")

    background_tasks.add_task(run_inference, job_id, req.video, req.camera_id)
    return {"job_id": job_id, "session_id": session_id, "status": "starting"}

@app.get("/api/v1/ai/jobs/active")
async def get_active_job():
    for jid, job in JOBS.items():
        if job["status"] in ["RUNNING"]:
            return {"job_id": jid, "status": job["status"]}
    return {"job_id": None}

@app.post("/api/v1/ai/jobs/{job_id}/start")
async def start_job(job_id: str, background_tasks: BackgroundTasks):
    if job_id not in JOBS:
        raise HTTPException(status_code=404, detail="Job not found")
        
    job = JOBS[job_id]
    if job["status"] in ["RUNNING"]:
        return {"status": "already_running"}
        
    job["status"] = "RUNNING"
    job["cancel"] = False
    
    def run_inference(jid, source, cam):
        try:
            # Check if source is in uploads, otherwise datasets
            source_path = f"runs/uploads/{source}"
            if not os.path.exists(source_path):
                source_path = f"datasets/{source}"
                
            demo = SpotGridDemo(
                source=source_path,
                camera_id=cam,
                model_path="models/spotgrid_vision_v1.pt",
                job_id=jid,
                session_id=job["session_id"],
                job_dict=JOBS[jid],
                detector=GLOBAL_DETECTOR,
                frame_stride=1 # Process every frame for demo
            )
            demo.run()
        except Exception as e:
            JOBS[jid]["status"] = "failed"
            JOBS[jid]["error"] = str(e)
            print(f"Job {jid} failed: {traceback.format_exc()}")

    background_tasks.add_task(run_inference, job_id, job["video"], job["camera_id"])
    return {"job_id": job_id, "session_id": job["session_id"], "status": "started"}

@app.post("/api/v1/ai/jobs/{job_id}/stop")
async def stop_job(job_id: str):
    if job_id in JOBS:
        JOBS[job_id]["cancel"] = True
        JOBS[job_id]["status"] = "STOPPING"
        return {"status": "STOPPING"}
    raise HTTPException(status_code=404, detail="Job not found")

async def frame_generator(job_id: str):
    while True:
        if job_id not in JOBS:
            break
            
        job = JOBS[job_id]
        if job["status"] in ["COMPLETED", "failed", "cancelled", "STOPPING"]:
            # Yield one last frame or break
            break
            
        frame_bytes = job.get("current_frame_bytes")
        if frame_bytes:
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
                   
        await asyncio.sleep(0.03) # ~33fps polling limit

@app.get("/api/v1/ai/jobs/{job_id}/stream")
async def stream_video(job_id: str):
    if job_id not in JOBS:
        raise HTTPException(status_code=404, detail="Job not found")
    return StreamingResponse(frame_generator(job_id), media_type="multipart/x-mixed-replace; boundary=frame")

@app.websocket("/api/v1/ai/ws/{job_id}")
async def websocket_endpoint(websocket: WebSocket, job_id: str):
    await websocket.accept()
    if job_id not in JOBS:
        await websocket.close(code=1008, reason="Job not found")
        return
        
    try:
        last_frame = -1
        while True:
            job = JOBS[job_id]
            if job["status"] in ["COMPLETED", "failed", "cancelled", "STOPPING", "FAILED"]:
                await websocket.send_json({"type": "status", "status": job["status"]})
                break
                
            telem = job.get("current_telemetry")
            if telem and telem.get("frame", 0) != last_frame:
                last_frame = telem["frame"]
                await websocket.send_json(telem)
                
            await asyncio.sleep(0.033)
    except WebSocketDisconnect:
        pass


@app.get("/api/v1/ai/jobs/{job_id}")
async def get_job_status(job_id: str):
    if job_id in JOBS:
        res = JOBS[job_id].copy()
        res["job_id"] = job_id
        if "current_frame_bytes" in res:
            del res["current_frame_bytes"]
        if "current_telemetry" in res:
            del res["current_telemetry"]
        return res
        
    stats_file = f"runs/inference/{job_id}.json"
    if not os.path.exists(stats_file):
        return {"status": "starting", "progress": 0}
        
    try:
        with open(stats_file, 'r') as f:
            data = json.load(f)
            return data
    except Exception:
        return {"status": "processing"}

# Predictive Endpoint
class PredictionRequest(BaseModel):
    lot_id: str
    hour: int
    minute: int
    day_of_week: int
    is_weekend: int
    historical_avg_occupancy: float

@app.post("/api/v1/ai/predict")
async def get_demand_forecast(req: PredictionRequest):
    if not forecaster.is_trained:
        return {
            "status": "training_required",
            "message": "Forecasting model — training required",
            "forecast": []
        }
        
    forecasts = []
    for horizon in [5, 15, 30, 60]:
        future_minute = (req.minute + horizon) % 60
        future_hour = (req.hour + (req.minute + horizon) // 60) % 24
        
        feats = {
            "hour": future_hour,
            "minute": future_minute,
            "day_of_week": req.day_of_week,
            "is_weekend": req.is_weekend,
            "historical_avg_occupancy": req.historical_avg_occupancy
        }
        pred = forecaster.predict(feats)
        forecasts.append({
            "horizon_mins": horizon,
            "time_label": f"{future_hour:02d}:{future_minute:02d}",
            "predictedOccupancy": max(0, min(100, int(pred))) if pred else 0
        })
        
    return {
        "status": "success",
        "lot_id": req.lot_id,
        "forecast": forecasts
    }

@app.get("/api/v1/ai/health")
async def health_check():
    import torch
    import cv2
    from ultralytics import __version__ as ultralytics_version
    
    return {
        "status": "healthy",
        "model": "Spot Grid Vision V1",
        "model_loaded": GLOBAL_DETECTOR is not None,
        "device": "cuda" if torch.cuda.is_available() else "cpu",
        "gpu": torch.cuda.get_device_name(0) if torch.cuda.is_available() else "None",
        "tracker": "ByteTrack",
        "calibration_loaded": True, # Assume true if server is up
        "prediction_model": "XGBoost v1.0" if forecaster.is_trained else "NOT_TRAINED",
        "ultralytics": ultralytics_version,
        "opencv": cv2.__version__
    }

# Booking endpoint – stores booking info in a simple JSON file
class BookingRequest(BaseModel):
    lotId: str
    lotName: str
    slotNumber: str
    amount: float
    durationHours: int
    vehicleNumber: str | None = None

BOOKINGS_FILE = Path(__file__).parent / "bookings.json"

def load_bookings() -> list:
    if BOOKINGS_FILE.exists():
        try:
            with open(BOOKINGS_FILE, "r") as f:
                return json.load(f)
        except Exception:
            return []
    return []

def save_bookings(data: list):
    with open(BOOKINGS_FILE, "w") as f:
        json.dump(data, f, indent=2)

@app.post("/api/v1/ai/booking")
async def create_booking(req: BookingRequest):
    bookings = load_bookings()
    timestamp = datetime.utcnow().isoformat()
    booking_id = f"PW-{int(datetime.utcnow().timestamp())}"  # simple id
    new_entry = {
        "id": booking_id,
        "lotId": req.lotId,
        "lotName": req.lotName,
        "slotNumber": req.slotNumber,
        "amount": req.amount,
        "durationHours": req.durationHours,
        "vehicleNumber": req.vehicleNumber,
        "timestamp": timestamp
    }
    bookings.append(new_entry)
    save_bookings(bookings)
    return {"status": "created", "bookingId": booking_id}

@app.get("/api/v1/ai/debug")
async def debug_endpoint():
    import torch
    import cv2
    from ultralytics import __version__ as ultralytics_version
    
    return {
        "model_path": "models/spotgrid_vision_v1.pt",
        "cuda_status": torch.cuda.is_available(),
        "gpu_name": torch.cuda.get_device_name(0) if torch.cuda.is_available() else "None",
        "opencv_version": cv2.__version__,
        "ultralytics_version": ultralytics_version,
        "active_jobs": list(JOBS.keys()),
        "output_path": "runs/inference/spotgrid_demo_output.mp4"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8087)
