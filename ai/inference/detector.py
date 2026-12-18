import torch
from ultralytics import YOLO
import logging

logger = logging.getLogger("ai_pipeline.detector")

class VehicleDetector:
    def __init__(self, model_path="yolo11n.pt", conf_thresh=0.25, classes=None, imgsz=640):
        """
        Initializes the YOLO baseline model for vehicle detection.
        By default, classes: [2: car, 3: motorcycle, 5: bus, 7: truck]
        """
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"Loading YOLO model {model_path} on device: {self.device}")
        
        self.model = YOLO(model_path)
        self.conf_thresh = conf_thresh
        # Allow all vehicle classes (0: car, 1: motorcycle, 2: bus, 3: truck) if not explicitly filtered
        self.classes = classes
        self.imgsz = imgsz

    def detect_and_track(self, frame):
        """
        Runs object detection and multi-object tracking (ByteTrack) on a single frame.
        """
        # Using Ultralytics built-in ByteTrack
        results = self.model.track(
            source=frame,
            conf=self.conf_thresh,
            classes=self.classes,
            persist=True, # Persist tracks across frames
            tracker="bytetrack.yaml",
            verbose=False,
            device=self.device,
            imgsz=self.imgsz,
            half=True
        )
        
        detections = []
        if len(results) > 0 and results[0].boxes is not None:
            boxes = results[0].boxes
            for box in boxes:
                # box.xyxy is a tensor of shape (1, 4)
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                conf = float(box.conf[0])
                cls_id = int(box.cls[0])
                
                # track_id might be None if the tracker hasn't assigned one yet
                track_id = int(box.id[0]) if box.id is not None else -1
                
                detections.append({
                    "track_id": track_id,
                    "class_id": cls_id,
                    "class_name": self.model.names[cls_id],
                    "confidence": conf,
                    "bbox": [x1, y1, x2, y2],
                    "center": [(x1 + x2) / 2, (y1 + y2) / 2]
                })
                
        return detections, frame.copy()
