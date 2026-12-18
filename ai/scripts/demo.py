import sys
import os
import cv2
import time
import json
import argparse
import redis
import numpy as np
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parent.parent))
import torch
from inference.detector import VehicleDetector
from occupancy.geometry import calculate_overlap, calculate_slot_overlap, is_bottom_center_inside, compute_bipartite_matching
from occupancy.state_machine import SlotStateMachine
from violations.curb_management import ViolationEngine

class SpotGridDemo:
    def __init__(self, source, camera_id="DEMO-CAM-01", model_path="yolo11n.pt", job_id=None, session_id=None, job_dict=None, detector=None, frame_stride=2, debug_occupancy=False):
        self.ai_root = Path(__file__).resolve().parent.parent
        self.source = str(self.ai_root / source) if not str(source).startswith(('rtsp://', 'http://', '0')) else source
        self.camera_id = camera_id
        self.model_name = str(self.ai_root / model_path) if not Path(model_path).is_absolute() else model_path
        self.job_id = job_id
        self.session_id = session_id or str(uuid.uuid4())
        self.job_dict = job_dict
        self.frame_stride = frame_stride
        self.debug_occupancy = debug_occupancy
        
        if detector:
            self.detector = detector
        else:
            if not Path(self.model_name).exists():
                if self.job_dict is not None:
                    self.job_dict.update({"status": "failed", "error": f"Model not found: {self.model_name}"})
                raise FileNotFoundError(f"Model not found: {self.model_name}")
            self.detector = VehicleDetector(model_path=self.model_name)
        
        self.redis = self.init_redis()
        
        # Check calibration by camera_id first, then video filename
        cam_dir = Path(__file__).resolve().parent.parent / "configs" / "cameras"
        calib_path = cam_dir / f"{self.camera_id}.json"
        video_filename = Path(self.source).name
        video_calib_path = cam_dir / f"{video_filename}.json"
        
        if not calib_path.exists() and video_calib_path.exists():
            calib_path = video_calib_path

        self.slots = {}
        self.slot_polygons = {}
        self.calibration_status = "MISSING"
        if not calib_path.exists():
            print(f"CALIBRATION STATUS: MISSING (No parking-slot configuration found for {self.camera_id} or {video_filename})")
            self.calib = {}
            self.slots = {}
            self.slot_polygons = {}
        else:
            self.calibration_status = "READY"
            with open(calib_path, 'r') as f:
                self.calib = json.load(f)
                
            print(f"CAMERA: {self.camera_id}")
            print(f"CALIBRATION FILE: {calib_path}")
            print(f"NUMBER OF SLOTS: {len(self.calib.get('slots', []))}")
            
            slot_ids = []
            for s in self.calib.get("slots", []):
                self.slot_polygons[s["id"]] = s["polygon"]
                self.slots[s["id"]] = SlotStateMachine(s["id"], occupied_thresh=3, free_thresh=5)
                slot_ids.append(s["id"])
                
            print(f"SLOT IDS: {', '.join(slot_ids)}")
            print("="*50 + "\n")
        self.vio_engine = ViolationEngine(self.calib.get("zones", []), persistence_frames=15)

        
        # Metrics & Tracking
        self.frames_processed = 0
        self.total_detections = 0
        self.unique_tracks = set()
        self.occupancy_transitions = 0
        self.confirmed_violations = 0
        
        self.tracking_history = {} # track_id -> {first_seen, last_seen, current_slot, prev_slot, class}
        
        self.latencies = {
            "capture": [],
            "inference": [],
            "tracking_occupancy": [],
            "total": []
        }
        
    def init_redis(self):
        try:
            r = redis.Redis(host='localhost', port=6379, db=0)
            r.ping()
            print("Connected to Redis for live dashboard updates.")
            return r
        except Exception:
            print("WARNING: Redis not running. UI will not update.")
            return None

    def print_video_info(self, cap):
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = frame_count / fps if fps > 0 else 0
        
        print("\n" + "="*50)
        print("SOURCE:", self.source)
        print(f"RESOLUTION: {width}x{height}")
        print(f"FPS: {fps:.2f}")
        print(f"FRAMES: {frame_count}")
        print(f"DURATION: {duration:.2f}s")
        print("MODEL:", self.model_name)
        print("DEVICE:", self.detector.device.upper())
        print("="*50 + "\n")
        
        calib_res = self.calib.get("resolution", [0, 0])
        if calib_res[0] != 0 and (calib_res[0] != width or calib_res[1] != height):
            print(f"WARNING: Camera resolution ({width}x{height}) differs from calibration ({calib_res[0]}x{calib_res[1]}).")
            
        return width, height, fps, frame_count

    def get_source_badge(self):
        if self.source == '0':
            return "WEBCAM"
        elif str(self.source).startswith("rtsp://"):
            return "RTSP"
        else:
            return "REAL VIDEO"

    def run(self):
        src = 0 if self.source == '0' else self.source
        cap = cv2.VideoCapture(src)
        if not cap.isOpened():
            msg = f"Error opening source {self.source}"
            print(msg)
            if self.job_dict is not None:
                self.job_dict.update({"status": "failed", "error": msg})
            raise Exception(msg)
            
        w, h, fps, total_frames = self.print_video_info(cap)
        
        # Calculate polygon scaling if calibration resolution differs from video resolution
        calib_res = self.calib.get("resolution", [0, 0])
        scale_x = 1.0
        scale_y = 1.0
        if calib_res[0] > 0 and calib_res[1] > 0:
            scale_x = w / calib_res[0]
            scale_y = h / calib_res[1]
            if self.debug_occupancy and (scale_x != 1.0 or scale_y != 1.0):
                print(f"Calibration resolution: {calib_res[0]}x{calib_res[1]}")
                print(f"Current video: {w}x{h}")
                print(f"Polygon scaling: {scale_x:.3f} x {scale_y:.3f}")
                
        # Scale polygons
        for slot_id in self.slot_polygons:
            poly = self.slot_polygons[slot_id]
            self.slot_polygons[slot_id] = [[int(pt[0]*scale_x), int(pt[1]*scale_y)] for pt in poly]
            
        for z in self.calib.get("zones", []):
            z["polygon"] = [[int(pt[0]*scale_x), int(pt[1]*scale_y)] for pt in z["polygon"]]
            
        # VideoWriter disabled for real-time streaming performance
        out_path = "STREAM_ONLY"

        source_badge = self.get_source_badge()

        print("Starting processing loop...")
        
        job_start_time = time.time()
        
        # State memory for stride skipping
        last_detections = []
        last_annotated = None
        last_active_vios = []
        
        try:
            while True:
                if self.job_dict and self.job_dict.get("cancel"):
                    print("Job cancelled by user.")
                    self.job_dict["status"] = "STOPPING"
                    break

                t0 = time.time()
                
                ret, frame = cap.read()
                t_cap = time.time()
                self.latencies["capture"].append((t_cap - t0) * 1000)
                
                if not ret:
                    break
                    
                self.frames_processed += 1
                
                # Dynamic Frame Skipping
                avg_inf_latency = np.mean(self.latencies["inference"][-10:]) if self.latencies["inference"] else 0
                target_frame_stride = 1
                if avg_inf_latency > 33: # If slower than 30fps
                    target_frame_stride = 2
                if avg_inf_latency > 66: # If slower than 15fps
                    target_frame_stride = 3
                
                self.frame_stride = target_frame_stride
                
                # YOLO Inference + ByteTrack (only every N frames)
                if self.frames_processed % self.frame_stride == 1 or self.frame_stride == 1:
                    detections, annotated_frame = self.detector.detect_and_track(frame)
                    last_detections = detections
                    last_annotated = annotated_frame
                else:
                    # Skip inference, reuse previous state
                    detections = last_detections
                    annotated_frame = last_annotated if last_annotated is not None else frame.copy()
                    
                t_inf = time.time()
                self.latencies["inference"].append((t_inf - t_cap) * 1000)
                
                # We will draw our own polygons and HUD on top of Ultralytics annotations
                display_frame = annotated_frame.copy()
                
                # Track which vehicles are in violations
                violating_tracks = {v["track_id"]: v["zone_type"] for v in last_active_vios}

                # Process detections and draw bounding boxes
                for det in detections:
                    tid = det["track_id"]
                    if tid != -1:
                        self.unique_tracks.add(tid)
                        if tid not in self.tracking_history:
                            self.tracking_history[tid] = {
                                "first_seen": self.frames_processed,
                                "class": det["class_name"],
                                "current_slot": None,
                                "prev_slot": None
                            }
                        self.tracking_history[tid]["last_seen"] = self.frames_processed
                        
                    self.total_detections += 1
                    bbox = [int(v) for v in det["bbox"]]
                    
                    # Determine BBox styling
                    is_violation = (tid in violating_tracks)
                    bbox_color = (0, 0, 255) if is_violation else (255, 144, 30)
                    
                    # Draw BBox
                    cv2.rectangle(display_frame, (bbox[0], bbox[1]), (bbox[2], bbox[3]), bbox_color, 2)
                    
                    # Draw label background
                    label_bg_color = (0, 0, 0)
                    
                    if is_violation:
                        viol_text = f"VIOLATION ID {tid} {violating_tracks[tid]}"
                        cv2.rectangle(display_frame, (bbox[0], max(0, bbox[1]-20)), (bbox[0] + len(viol_text)*10, max(0, bbox[1])), label_bg_color, -1)
                        cv2.putText(display_frame, viol_text, (bbox[0], max(0, bbox[1]-5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 2)
                    else:
                        text1 = f"{det['class_name'].upper()} {det['confidence']:.2f}"
                        text2 = f"ID {tid}" if tid != -1 else ""
                        cv2.rectangle(display_frame, (bbox[0], max(0, bbox[1]-30)), (bbox[0] + max(len(text1), len(text2))*10, max(0, bbox[1])), label_bg_color, -1)
                        cv2.putText(display_frame, text1, (bbox[0], max(0, bbox[1]-18)), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)
                        if text2:
                            cv2.putText(display_frame, text2, (bbox[0], max(0, bbox[1]-5)), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)

                # Occupancy Processing via Bipartite Matching
                occ_count = 0
                avail_count = 0
                debug_matches = []
                
                if self.calibration_status == "READY" and len(self.slot_polygons) > 0:
                    matches, debug_matches = compute_bipartite_matching(detections, self.slot_polygons, overlap_thresh=0.30)
                    
                    for slot_id, sm in self.slots.items():
                        poly = self.slot_polygons[slot_id]
                        match_info = matches.get(slot_id)
                        
                        old_state = sm.state
                        new_state = sm.update(match_info)
                        
                        if old_state != new_state and new_state in ["OCCUPIED", "FREE"]:
                            self.occupancy_transitions += 1
                            matched_id = sm.current_vehicle_id
                            if matched_id and matched_id != -1 and matched_id in self.tracking_history:
                                hist = self.tracking_history[matched_id]
                                hist["prev_slot"] = hist["current_slot"]
                                hist["current_slot"] = slot_id if new_state == "OCCUPIED" else None
                                
                            if self.redis:
                                self.redis.publish('occupancy-updates', f"Camera {self.camera_id} - Slot {slot_id} is now {new_state}.")

                        if new_state == "OCCUPIED":
                            occ_count += 1
                        else:
                            avail_count += 1
                            
                        # Draw Polygons
                        color = (0, 255, 0) # Green = FREE
                        if new_state == "OCCUPIED":
                            color = (0, 0, 255) # Red
                        elif new_state in ["PENDING_OCCUPIED", "PENDING_FREE"]:
                            color = (0, 255, 255) # Yellow
                            
                        pts = np.array(poly, np.int32).reshape((-1, 1, 2))
                        cv2.polylines(display_frame, [pts], True, color, 2)
                        cv2.putText(display_frame, f"{slot_id}", (pts[0][0][0], max(20, pts[0][0][1]-5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)
                
                # Violation Processing
                new_vios, active_vios = self.vio_engine.process_frame(detections, self.frames_processed)
                for v in new_vios:
                    self.confirmed_violations += 1
                    if self.redis:
                        self.redis.publish('alerts', json.dumps({"type": v["zone_type"], "track": v["track_id"]}))

                # Draw Violation Zones (Orange)
                for z in self.calib.get("zones", []):
                    pts = np.array(z["polygon"], np.int32).reshape((-1, 1, 2))
                    cv2.polylines(display_frame, [pts], True, (0, 165, 255), 2)
                    cv2.putText(display_frame, f"{z['type']}", tuple(pts[0][0]), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 165, 255), 2)

                t_end = time.time()
                self.latencies["tracking_occupancy"].append((t_end - t_inf) * 1000)
                self.latencies["total"].append((t_end - t0) * 1000)
                
                current_fps = 1.0 / (t_end - t0) if (t_end - t0) > 0 else 0
                
                # HUD Rendering
                total_slots_val = len(self.slots) if self.calibration_status == "READY" else "--"
                cv2.rectangle(display_frame, (10, 10), (380, 200), (0, 0, 0), -1)
                cv2.putText(display_frame, f"SPOT GRID - {source_badge}", (20, 35), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
                cv2.putText(display_frame, f"Cam: {self.camera_id} | FPS: {current_fps:.1f}", (20, 65), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
                cv2.putText(display_frame, f"Vehicles: {len(detections)} | Slots: {occ_count}/{total_slots_val}", (20, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
                cv2.putText(display_frame, f"Violations: {len(active_vios)}", (20, 125), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 165, 255), 2)
                cv2.putText(display_frame, f"Model: {self.model_name}", (20, 155), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
                cv2.putText(display_frame, f"Lat: Inf={np.mean(self.latencies['inference'][-30:]):.1f}ms Tot={np.mean(self.latencies['total'][-30:]):.1f}ms", (20, 185), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
                
                if self.job_dict is not None:
                    # Encode frame as JPEG for MJPEG stream
                    success, buffer = cv2.imencode('.jpg', display_frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                    if success:
                        self.job_dict["current_frame_bytes"] = buffer.tobytes()
                
                # Write live JSON stats for FastAPI
                if self.job_id and self.frames_processed % 3 == 0:
                    tot_slots = len(self.slots)
                    is_ready = (self.calibration_status == "READY" and tot_slots > 0)
                    occ_rate = round((occ_count / tot_slots) * 100, 1) if is_ready else None
                    
                    stats = {
                        "type": "telemetry",
                        "session_id": self.session_id,
                        "status": "PROCESSING",
                        "calibration_status": self.calibration_status if is_ready else "MISSING",
                        "vehicles_in_frame": len(detections),
                        "total_detections": self.total_detections,
                        "unique_tracks": len(self.unique_tracks),
                        "total_slots": tot_slots if is_ready else None,
                        "occupied_slots": occ_count if is_ready else None,
                        "available_slots": (tot_slots - occ_count) if is_ready else None,
                        "occupancy_rate": occ_rate if is_ready else None,
                        "violations": len(active_vios),
                        "fps": round(current_fps, 1),
                        "latency_ms": round(np.mean(self.latencies["total"][-10:]), 1) if self.latencies["total"] else 0,
                        "frame": self.frames_processed,
                        "total_frames": total_frames,
                        "progress_percent": round((self.frames_processed / total_frames * 100) if total_frames > 0 else 0, 1),
                        "eta_seconds": int((total_frames - self.frames_processed) / current_fps) if current_fps > 0 else 0,
                        "slots": [sm.get_status() for sm in self.slots.values()] if is_ready else [],
                        "debug_matches": debug_matches if is_ready else []
                    }
                    if self.job_dict is not None:
                        self.job_dict["progress"] = stats["progress_percent"]
                        self.job_dict["current_telemetry"] = stats
                        
                    with open(f"runs/inference/{self.job_id}.json", 'w') as f:
                        json.dump(stats, f)
                
                last_active_vios = active_vios
                
        except KeyboardInterrupt:
            print("\nExecution interrupted by user.")
            
        cap.release()
        # out.release()
        
        # Release GPU Memory
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
        
        # Final JSON update
        if self.job_id:
            stats = {
                "status": "COMPLETED",
                "frame": self.frames_processed,
                "total_frames": self.frames_processed,
                "progress_percent": 100.0,
                "eta_seconds": 0.0,
                "fps": round(1000.0 / np.mean(self.latencies["total"])) if len(self.latencies["total"]) > 0 else 0,
                "latency": round(np.mean(self.latencies['total'])) if self.latencies['total'] else 0,
                "vehicles": self.total_detections,
                "tracks": len(self.unique_tracks),
                "occupied": occ_count if 'occ_count' in locals() else 0,
                "free_slots": avail_count if 'avail_count' in locals() else 0,
                "violations": self.confirmed_violations,
                "output_video": "STREAM_ONLY"
            }
            if self.job_dict is not None:
                self.job_dict.update(stats)
            else:
                stats_path = Path(__file__).resolve().parent.parent / "runs" / "inference" / f"{self.job_id}.json"
                with open(stats_path, "w") as f:
                    json.dump(stats, f)
        
        self.print_summary(out_path)
        
    def print_summary(self, out_path):
        avg_fps = 1000.0 / np.mean(self.latencies["total"]) if len(self.latencies["total"]) > 0 else 0
        avg_inf = np.mean(self.latencies["inference"]) if len(self.latencies["inference"]) > 0 else 0
        avg_tot = np.mean(self.latencies["total"]) if len(self.latencies["total"]) > 0 else 0
        
        print("\n" + "="*40)
        print("SPOT GRID VIDEO VALIDATION")
        print("="*40)
        print(f"Source: {self.source}")
        print(f"Frames processed: {self.frames_processed}")
        print(f"Vehicles detected (total detections): {self.total_detections}")
        print(f"Unique tracks: {len(self.unique_tracks)}")
        print(f"Occupancy transitions: {self.occupancy_transitions}")
        print(f"Confirmed violations: {self.confirmed_violations}")
        print("")
        print(f"Average FPS: {avg_fps:.1f}")
        print(f"Average inference: {avg_inf:.1f} ms")
        print(f"Average total latency: {avg_tot:.1f} ms")
        print("")
        print(f"Model: {self.model_name}")
        print(f"Device: {self.detector.device.upper()}")
        print("")
        print(f"Output:\n{out_path}")
        print("="*40 + "\n")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=str, default="datasets/busy_parking_lot.mp4")
    parser.add_argument("--camera-id", type=str, default="DEMO-CAM-01")
    parser.add_argument("--model", type=str, default="models/spotgrid_vision_v1.pt")
    parser.add_argument("--debug-occupancy", action="store_true")
    args = parser.parse_args()
    
    import uuid
    demo = SpotGridDemo(source=args.source, camera_id=args.camera_id, model_path=args.model, session_id=str(uuid.uuid4()), debug_occupancy=args.debug_occupancy)
    demo.run()
