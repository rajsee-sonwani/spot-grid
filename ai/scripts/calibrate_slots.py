import cv2
import json
import argparse
from pathlib import Path
import numpy as np

class Calibrator:
    def __init__(self, source, camera_id):
        self.source = source
        self.camera_id = camera_id
        
        # We will store the original frame
        self.frame = None
        self.display_frame = None
        
        self.current_polygon = []
        self.slots = []
        self.zones = []
        
        self.resolution = [0, 0]
        
    def get_frame(self):
        src = 0 if self.source == '0' else self.source
        cap = cv2.VideoCapture(src)
        if not cap.isOpened():
            print(f"Error: Could not open video source {src}")
            return False
            
        ret, self.frame = cap.read()
        if not ret:
            print("Error: Could not read a frame.")
            return False
            
        self.resolution = [int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))]
        self.display_frame = self.frame.copy()
        cap.release()
        return True

    def mouse_callback(self, event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN:
            self.current_polygon.append([x, y])
            self.redraw()

    def redraw(self):
        self.display_frame = self.frame.copy()
        
        # Draw saved slots
        for s in self.slots:
            pts = np.array(s['polygon'], np.int32).reshape((-1, 1, 2))
            cv2.polylines(self.display_frame, [pts], True, (0, 255, 0), 2)
            cv2.putText(self.display_frame, f"{s['id']}({s['type']})", tuple(pts[0][0]), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            
        # Draw saved zones
        for z in self.zones:
            pts = np.array(z['polygon'], np.int32).reshape((-1, 1, 2))
            cv2.polylines(self.display_frame, [pts], True, (0, 165, 255), 2)
            cv2.putText(self.display_frame, f"{z['id']}({z['type']})", tuple(pts[0][0]), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 165, 255), 2)
            
        # Draw current polygon
        if len(self.current_polygon) > 0:
            for i, p in enumerate(self.current_polygon):
                cv2.circle(self.display_frame, tuple(p), 4, (0, 0, 255), -1)
                if i > 0:
                    cv2.line(self.display_frame, tuple(self.current_polygon[i-1]), tuple(p), (0, 0, 255), 2)
            
            # Close the loop if at least 3 points
            if len(self.current_polygon) >= 3:
                cv2.line(self.display_frame, tuple(self.current_polygon[-1]), tuple(self.current_polygon[0]), (0, 0, 255), 2)
                
        cv2.imshow("Calibration Tool", self.display_frame)

    def run(self):
        if not self.get_frame():
            return
            
        cv2.namedWindow("Calibration Tool")
        cv2.setMouseCallback("Calibration Tool", self.mouse_callback)
        
        print("==================================================")
        print("SPOT GRID CALIBRATION TOOL")
        print("==================================================")
        print(f"Resolution: {self.resolution[0]}x{self.resolution[1]}")
        print("Instructions:")
        print("1. Click on the image to draw polygon vertices.")
        print("2. Press 's' to save the current polygon as a PARKING SLOT.")
        print("3. Press 'z' to save the current polygon as a VIOLATION ZONE.")
        print("4. Press 'c' to clear the current polygon.")
        print("5. Press 'q' to finish and save configuration to JSON.")
        
        self.redraw()
        
        while True:
            key = cv2.waitKey(1) & 0xFF
            
            if key == ord('q'):
                break
            elif key == ord('c'):
                self.current_polygon = []
                self.redraw()
            elif key == ord('s'):
                if len(self.current_polygon) < 3:
                    print("Error: Polygon must have at least 3 points.")
                    continue
                # Save as slot
                slot_id = input("Enter Slot ID (e.g., A1): ")
                slot_type = input("Enter Slot Type (REGULAR, EV, ACCESSIBLE): ")
                self.slots.append({
                    "id": slot_id,
                    "type": slot_type,
                    "polygon": self.current_polygon.copy()
                })
                print(f"Saved Slot {slot_id}.")
                self.current_polygon = []
                self.redraw()
            elif key == ord('z'):
                if len(self.current_polygon) < 3:
                    print("Error: Polygon must have at least 3 points.")
                    continue
                # Save as zone
                zone_id = input("Enter Zone ID (e.g., FIRE-01): ")
                zone_type = input("Enter Zone Type (FIRE_LANE, NO_PARKING, BUS_STOP): ")
                self.zones.append({
                    "id": zone_id,
                    "type": zone_type,
                    "polygon": self.current_polygon.copy()
                })
                print(f"Saved Zone {zone_id}.")
                self.current_polygon = []
                self.redraw()
                
        cv2.destroyAllWindows()
        
        output_dir = Path(__file__).resolve().parent.parent / "configs" / "cameras"
        output_dir.mkdir(parents=True, exist_ok=True)
        output_file = output_dir / f"{self.camera_id}.json"
        
        # Save Preview Image
        preview_dir = Path(__file__).resolve().parent.parent / "runs" / "calibration"
        preview_dir.mkdir(parents=True, exist_ok=True)
        preview_file = preview_dir / f"{self.camera_id}_preview.jpg"
        cv2.imwrite(str(preview_file), self.display_frame)
        print(f"Calibration preview saved to {preview_file}")
        
        config = {
            "camera_id": self.camera_id,
            "source_video": str(Path(self.source).name) if not str(self.source).startswith('0') else 'webcam',
            "resolution": self.resolution,
            "slots": self.slots,
            "zones": self.zones
        }
        
        with open(output_file, 'w') as f:
            json.dump(config, f, indent=2)
            
        print(f"\nConfiguration saved to {output_file}")
        
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Calibrate Parking Slots for a Camera")
    parser.add_argument("--source", required=True, help="Video file path or 0 for webcam")
    parser.add_argument("--camera-id", default="DEMO-CAM-01", help="Unique ID for this camera configuration")
    
    args = parser.parse_args()
    
    calibrator = Calibrator(args.source, args.camera_id)
    calibrator.run()
