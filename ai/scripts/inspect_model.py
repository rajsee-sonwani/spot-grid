import cv2
import json
import os
import sys
from ultralytics import YOLO

def inspect_model():
    model_path = "models/spotgrid_vision_v1.pt"
    if not os.path.exists(model_path):
        model_path = "yolo11n.pt"

    print(f"Loading model: {model_path}")
    model = YOLO(model_path)
    print(f"Model Class Names: {model.names}")

    video_path = "datasets/busy_parking_lot.mp4"
    if not os.path.exists(video_path):
        video_path = "runs/uploads/busy_parking_lot.mp4"

    cap = cv2.VideoCapture(video_path)
    ret, frame = cap.read()
    if not ret:
        print("Could not read video frame")
        return

    print(f"Frame shape: {frame.shape}")

    # Run inference with classes=None and conf=0.10
    results = model.predict(source=frame, conf=0.10, verbose=True)
    for res in results:
        for box in res.boxes:
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            cls_name = model.names[cls_id]
            print(f"Prediction: class={cls_name} ({cls_id}), conf={conf:.2f}, bbox=[{x1:.0f}, {y1:.0f}, {x2:.0f}, {y2:.0f}]")

    # Also test default yolo11n.pt if present
    if os.path.exists("yolo11n.pt"):
        print("\n--- Testing yolo11n.pt ---")
        m2 = YOLO("yolo11n.pt")
        res2 = m2.predict(source=frame, conf=0.15, verbose=True)
        for r in res2:
            for box in r.boxes:
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                conf = float(box.conf[0])
                cls_id = int(box.cls[0])
                print(f"yolo11n prediction: class={m2.names[cls_id]} ({cls_id}), conf={conf:.2f}, bbox=[{x1:.0f}, {y1:.0f}, {x2:.0f}, {y2:.0f}]")

if __name__ == "__main__":
    inspect_model()
