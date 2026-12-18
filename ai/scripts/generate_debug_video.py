import cv2
import json
import os
import sys
import numpy as np

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from inference.detector import VehicleDetector
from occupancy.geometry import compute_bipartite_matching, calculate_slot_overlap, is_bottom_center_inside
from occupancy.state_machine import SlotStateMachine

def generate_debug_video():
    video_path = "datasets/busy_parking_lot.mp4"
    if not os.path.exists(video_path):
        video_path = "runs/uploads/busy_parking_lot.mp4"

    calib_path = "configs/cameras/busy_parking_lot.mp4.json"
    with open(calib_path, 'r') as f:
        calib = json.load(f)

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"Error opening video {video_path}")
        return

    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = int(cap.get(cv2.CAP_PROP_FPS)) or 30
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    calib_res = calib.get("resolution", [1920, 1080])
    scale_x = w / calib_res[0]
    scale_y = h / calib_res[1]

    raw_slots = calib.get("slots", [])
    slot_polygons = {}
    for s in raw_slots:
        poly = [[int(pt[0] * scale_x), int(pt[1] * scale_y)] for pt in s["polygon"]]
        slot_polygons[s["id"]] = poly

    detector = VehicleDetector(model_path="models/spotgrid_vision_v1.pt", conf_thresh=0.25)
    slot_machines = {s_id: SlotStateMachine(s_id, occupied_thresh=3, free_thresh=5) for s_id in slot_polygons}

    os.makedirs("runs/inference", exist_ok=True)
    out_path = "runs/inference/debug_occupancy_output.mp4"
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(out_path, fourcc, fps, (w, h))

    print(f"Processing {total_frames} frames to render debug video...")
    print(f"Video resolution: {w}x{h}, Calibrated slots: {len(slot_polygons)}")

    frame_num = 0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        frame_num += 1

        # Run detection & tracking
        detections, _ = detector.detect_and_track(frame)

        # Global Bipartite Matching
        matches, debug_matches = compute_bipartite_matching(detections, slot_polygons, overlap_thresh=0.25)

        # Update Slot State Machines
        active_states = {}
        for s_id, sm in slot_machines.items():
            match_info = matches.get(s_id)
            sm.update(match_info)
            active_states[s_id] = sm.get_status()

        # Draw Slot Polygons
        for slot_id, poly in slot_polygons.items():
            slot_info = active_states.get(slot_id, {})
            state = slot_info.get("state", "FREE")

            if state == "OCCUPIED":
                color = (0, 0, 255) # Red
            elif "PENDING" in state:
                color = (0, 255, 255) # Yellow
            else:
                color = (0, 255, 0) # Green

            pts = np.array(poly, np.int32).reshape((-1, 1, 2))
            cv2.polylines(frame, [pts], isClosed=True, color=color, thickness=2)

            # Fill translucent overlay
            overlay = frame.copy()
            cv2.fillPoly(overlay, [pts], color)
            cv2.addWeighted(overlay, 0.15, frame, 0.85, 0, frame)

            # Slot label
            centroid_x = int(np.mean([p[0] for p in poly]))
            centroid_y = int(np.mean([p[1] for p in poly]))
            cv2.putText(frame, slot_id, (centroid_x - 15, centroid_y - 5),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 2)
            cv2.putText(frame, state, (centroid_x - 20, centroid_y + 12),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.4, color, 1)

        # Draw Vehicles & Association Lines
        for det in detections:
            x1, y1, x2, y2 = [int(v) for v in det["bbox"]]
            track_id = det.get("track_id", -1)
            cls_name = det.get("class_name", "car")
            conf = det.get("confidence", 0.0)

            bc_x = int((x1 + x2) / 2)
            bc_y = int(y2)

            # Vehicle Bbox
            cv2.rectangle(frame, (x1, y1), (x2, y2), (255, 128, 0), 2)
            cv2.putText(frame, f"#{track_id} {cls_name} {conf:.2f}", (x1, max(y1 - 5, 15)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 0), 1)

            # Red Bottom-Center dot
            cv2.circle(frame, (bc_x, bc_y), 4, (0, 0, 255), -1)

            # Draw association line if matched to a slot
            for slot_id, match in matches.items():
                if match and match.get("det_idx") == detections.index(det):
                    poly = slot_polygons[slot_id]
                    cx = int(np.mean([p[0] for p in poly]))
                    cy = int(np.mean([p[1] for p in poly]))
                    cv2.line(frame, (bc_x, bc_y), (cx, cy), (0, 255, 255), 2)

        # Compute Telemetry Stats
        occupied_count = sum(1 for s in active_states.values() if s.get("state") == "OCCUPIED")
        total_count = len(slot_polygons)
        available_count = total_count - occupied_count
        rate = round((occupied_count / total_count) * 100, 1) if total_count > 0 else 0.0

        # Draw HUD Box
        cv2.rectangle(frame, (10, 10), (450, 120), (15, 23, 42), -1)
        cv2.rectangle(frame, (10, 10), (450, 120), (51, 65, 85), 1)

        cv2.putText(frame, f"SPOT GRID DEBUG OVERLAY | FRAME {frame_num}/{total_frames}", (20, 30),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 2)
        cv2.putText(frame, f"Total Calibrated Slots: {total_count}", (20, 50),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)
        cv2.putText(frame, f"Occupied Slots: {occupied_count}", (20, 70),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 255) if occupied_count > 0 else (255, 255, 255), 2)
        cv2.putText(frame, f"Available Slots: {available_count}", (20, 90),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 0), 1)
        cv2.putText(frame, f"Occupancy Rate: {rate}%", (20, 110),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 0), 1)

        out.write(frame)

        if frame_num % 100 == 0 or occupied_count > 0:
            print(f"Frame {frame_num}/{total_frames} -> Occupied: {occupied_count}/{total_count} ({rate}%), Available: {available_count}")

    cap.release()
    out.release()
    print(f"\nCompleted! Debug video generated at: {out_path}")

if __name__ == "__main__":
    generate_debug_video()
