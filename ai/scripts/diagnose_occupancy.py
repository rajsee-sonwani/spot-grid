import cv2
import json
import os
import sys
import numpy as np

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from inference.detector import VehicleDetector
from occupancy.geometry import calculate_slot_overlap, compute_bipartite_matching, is_bottom_center_inside

def diagnose():
    video_path = "datasets/busy_parking_lot.mp4"
    if not os.path.exists(video_path):
        video_path = "runs/uploads/busy_parking_lot.mp4"
    
    print(f"Opening video: {video_path}")
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print("ERROR: Could not open video file")
        return
        
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    print(f"Video Resolution: {width}x{height}, Total Frames: {total_frames}")

    # Load calibration
    calib_path = "configs/cameras/busy_parking_lot.mp4.json"
    with open(calib_path, 'r') as f:
        calib = json.load(f)

    calib_res = calib.get("resolution", [1920, 1080])
    slots = calib.get("slots", [])
    print(f"Calibration Resolution: {calib_res[0]}x{calib_res[1]}, Calibrated Slots: {len(slots)}")

    # Compute scaling factor
    scale_x = width / calib_res[0]
    scale_y = height / calib_res[1]
    print(f"Scaling Factors: scale_x={scale_x:.4f}, scale_y={scale_y:.4f}")

    scaled_slots = []
    for s in slots:
        scaled_poly = [[int(pt[0] * scale_x), int(pt[1] * scale_y)] for pt in s["polygon"]]
        scaled_slots.append({
            "id": s["id"],
            "polygon": scaled_poly,
            "original": s["polygon"]
        })

    # Load YOLO Detector with custom class indices [0, 1, 2, 3]
    detector = VehicleDetector(model_path="models/spotgrid_vision_v1.pt", classes=[0, 1, 2, 3])

    frame_count = 0
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        frame_count += 1

        if frame_count % 30 != 0:
            continue

        dets, _ = detector.detect_and_track(frame)
        print(f"\n--- Frame {frame_count}/{total_frames} ---")
        print(f"Detected {len(dets)} vehicles:")

        for idx, d in enumerate(dets):
            bbox = d["bbox"]
            x1, y1, x2, y2 = bbox
            bc_x = (x1 + x2) / 2.0
            bc_y = float(y2)
            track_id = d["track_id"]
            cls_name = d["class_name"]
            conf = d["confidence"]

            print(f"  Det #{idx} [Track #{track_id} {cls_name} conf={conf:.2f}]: bbox=[{x1:.0f},{y1:.0f},{x2:.0f},{y2:.0f}] BottomCenter=({bc_x:.1f}, {bc_y:.1f})")

            # Check overlaps with scaled slots
            for slot in scaled_slots:
                slot_id = slot["id"]
                poly = slot["polygon"]
                overlap = calculate_slot_overlap(bbox, poly)
                b_in = is_bottom_center_inside(bbox, poly)
                if overlap > 0.05 or b_in:
                    print(f"    --> MATCH CANDIDATE: Slot {slot_id} | Overlap={overlap*100:.1f}% | BottomCenterInside={b_in}")

        # Bipartite matching check
        slot_dict = {s["id"]: s["polygon"] for s in scaled_slots}
        matches, debug_matches = compute_bipartite_matching(dets, slot_dict)
        print(f"Bipartite Matches on Frame {frame_count}: {len(debug_matches)}")
        for m in debug_matches:
            print(f"  MATCH: Slot {m['slot_id']} assigned to Track #{m['track_id']} ({m['vehicle_class']}) | Overlap={m['overlap']*100:.1f}% | BottomInside={m['bottom_inside']}")

    cap.release()

if __name__ == "__main__":
    diagnose()
