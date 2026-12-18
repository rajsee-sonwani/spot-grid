import cv2
import os
import sys
from ultralytics import YOLO

def inspect_frames():
    video_path = "datasets/busy_parking_lot.mp4"
    if not os.path.exists(video_path):
        video_path = "runs/uploads/busy_parking_lot.mp4"

    model_path = "models/spotgrid_vision_v1.pt"
    if not os.path.exists(model_path):
        model_path = "yolo11n.pt"

    model = YOLO(model_path)
    print(f"Loaded model: {model_path}, Names: {model.names}")

    cap = cv2.VideoCapture(video_path)
    frame_idx = 0
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1

        if frame_idx in [1, 10, 30, 60, 100, 150, 200, 300, 500, 800, 1000]:
            results = model.predict(source=frame, conf=0.20, verbose=False)
            boxes = results[0].boxes
            print(f"\n--- Frame {frame_idx} --- Detections: {len(boxes)}")
            for b in boxes:
                x1, y1, x2, y2 = b.xyxy[0].tolist()
                conf = float(b.conf[0])
                cls_id = int(b.cls[0])
                name = model.names[cls_id]
                print(f"  Class={name} ({cls_id}), conf={conf:.2f}, bbox=[{x1:.0f},{y1:.0f},{x2:.0f},{y2:.0f}] Center=({(x1+x2)/2:.1f}, {y2:.1f})")

    cap.release()

if __name__ == "__main__":
    inspect_frames()
