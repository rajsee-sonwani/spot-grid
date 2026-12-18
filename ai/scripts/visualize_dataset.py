import cv2
import argparse
from pathlib import Path
import random

CLASSES = {0: "car", 1: "motorcycle", 2: "bus", 3: "truck"}
COLORS = {0: (0, 255, 0), 1: (255, 0, 0), 2: (0, 165, 255), 3: (0, 0, 255)}

def visualize(dataset_dir, output_dir, samples=5):
    base = Path(dataset_dir)
    out = Path(output_dir)
    out.mkdir(parents=True, exist_ok=True)
    
    images = list((base / "images" / "train").glob("*.jpg"))
    if not images:
        print("No training images found to visualize.")
        return
        
    random.shuffle(images)
    samples = min(samples, len(images))
    
    for i in range(samples):
        img_path = images[i]
        lbl_path = base / "labels" / "train" / f"{img_path.stem}.txt"
        
        img = cv2.imread(str(img_path))
        if img is None:
            continue
            
        h_img, w_img, _ = img.shape
        
        if lbl_path.exists():
            with open(lbl_path, "r") as f:
                for line in f:
                    parts = line.strip().split()
                    if len(parts) == 5:
                        c = int(parts[0])
                        x, y, w, h = map(float, parts[1:])
                        
                        # Convert normalized YOLO to pixel coords
                        px = int(x * w_img)
                        py = int(y * h_img)
                        pw = int(w * w_img)
                        ph = int(h * h_img)
                        
                        x1 = int(px - pw / 2)
                        y1 = int(py - ph / 2)
                        x2 = int(px + pw / 2)
                        y2 = int(py + ph / 2)
                        
                        color = COLORS.get(c, (255, 255, 255))
                        name = CLASSES.get(c, "unknown")
                        
                        cv2.rectangle(img, (x1, y1), (x2, y2), color, 2)
                        cv2.putText(img, name, (x1, max(y1 - 5, 0)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)
                        
        out_file = out / f"preview_{img_path.name}"
        cv2.imwrite(str(out_file), img)
        print(f"Saved visualization: {out_file}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dir", default="../datasets/spotgrid_custom", help="Dataset directory")
    parser.add_argument("--out", default="../runs/dataset_preview", help="Output directory")
    parser.add_argument("--samples", type=int, default=10, help="Number of random samples to draw")
    args = parser.parse_args()
    
    visualize(args.dir, args.out, args.samples)
