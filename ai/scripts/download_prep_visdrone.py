import os
import urllib.request
import zipfile
from pathlib import Path

# VisDrone class mapping:
# 0: ignored regions, 1: pedestrian, 2: people, 3: bicycle, 4: car, 5: van, 6: truck, 7: tricycle, 8: awning-tricycle, 9: bus, 10: motor, 11: others
# We want to map to Spot Grid classes:
# 0: car (VisDrone 4, 5)
# 1: motorcycle (VisDrone 10)
# 2: bus (VisDrone 9)
# 3: truck (VisDrone 6)

CLASS_MAPPING = {
    4: 0, # car -> car
    5: 0, # van -> car
    10: 1, # motor -> motorcycle
    9: 2, # bus -> bus
    6: 3, # truck -> truck
}

def download_and_extract(url, extract_to):
    print(f"Downloading {url}...")
    zip_path = extract_to / "temp.zip"
    urllib.request.urlretrieve(url, zip_path)
    print("Extracting...")
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        zip_ref.extractall(extract_to)
    os.remove(zip_path)
    print("Extraction complete.")

def convert_annotations(split_dir, target_dir, split_name):
    print(f"Converting annotations for {split_name}...")
    images_in_dir = split_dir / "images"
    ann_in_dir = split_dir / "annotations"
    
    images_out_dir = target_dir / "images" / split_name
    labels_out_dir = target_dir / "labels" / split_name
    
    images_out_dir.mkdir(parents=True, exist_ok=True)
    labels_out_dir.mkdir(parents=True, exist_ok=True)
    
    # We will use relative symlinks or copy. For Windows compatibility, we will copy.
    import shutil
    from PIL import Image
    
    valid_count = 0
    
    for ann_file in ann_in_dir.glob("*.txt"):
        img_name = ann_file.stem + ".jpg"
        img_file = images_in_dir / img_name
        
        if not img_file.exists():
            continue
            
        # Read image to get dimensions for normalization
        try:
            with Image.open(img_file) as img:
                w_img, h_img = img.size
        except Exception:
            continue
            
        converted_lines = []
        with open(ann_file, "r") as f:
            for line in f:
                # VisDrone format: <bbox_left>,<bbox_top>,<bbox_width>,<bbox_height>,<score>,<object_category>,<truncation>,<occlusion>
                parts = line.strip().split(',')
                if len(parts) >= 6:
                    cat = int(parts[5])
                    if cat in CLASS_MAPPING:
                        pw_cat = CLASS_MAPPING[cat]
                        
                        x, y, w, h = map(float, parts[0:4])
                        # Convert to YOLO center x, center y, w, h (normalized)
                        cx = (x + w / 2) / w_img
                        cy = (y + h / 2) / h_img
                        nw = w / w_img
                        nh = h / h_img
                        
                        # Clip to [0, 1]
                        cx = max(0.0, min(1.0, cx))
                        cy = max(0.0, min(1.0, cy))
                        nw = max(0.0, min(1.0, nw))
                        nh = max(0.0, min(1.0, nh))
                        
                        converted_lines.append(f"{pw_cat} {cx:.6f} {cy:.6f} {nw:.6f} {nh:.6f}\n")
                        
        if converted_lines:
            # Save label
            with open(labels_out_dir / ann_file.name, "w") as f:
                f.writelines(converted_lines)
            # Copy image
            shutil.copy2(img_file, images_out_dir / img_name)
            valid_count += 1
            
    print(f"Processed {valid_count} images with valid Spot Grid classes for {split_name}.")

def create_yaml(target_dir):
    yaml_content = f"""path: {target_dir.absolute().as_posix()}
train: images/train
val: images/val
test: images/test

names:
  0: car
  1: motorcycle
  2: bus
  3: truck
"""
    with open(target_dir / "data.yaml", "w") as f:
        f.write(yaml_content)

def main():
    base_dir = Path(__file__).resolve().parent.parent / "datasets"
    base_dir.mkdir(parents=True, exist_ok=True)
    
    target_dir = base_dir / "spotgrid_custom"
    
    # Official VisDrone URLs (hosted by Ultralytics for YOLO formats, but we'll download original if needed)
    # To keep it fast and reliable, we'll download the VisDrone zip from Github Releases
    urls = {
        "train": "https://github.com/ultralytics/yolov5/releases/download/v1.0/VisDrone2019-DET-train.zip",
        "val": "https://github.com/ultralytics/yolov5/releases/download/v1.0/VisDrone2019-DET-val.zip",
        "test": "https://github.com/ultralytics/yolov5/releases/download/v1.0/VisDrone2019-DET-test-dev.zip"
    }
    
    # For demo purposes, we might just download validation to verify the pipeline quickly, 
    # but let's build the full pipeline. If the user runs this, it will take time.
    print("This script will download VisDrone2019 and convert it to Spot Grid format.")
    print("Total download size: ~2.5GB. It may take a few minutes.")
    
    temp_dir = base_dir / "temp_visdrone"
    temp_dir.mkdir(parents=True, exist_ok=True)
    
    for split_name, url in urls.items():
        split_dir = temp_dir / f"VisDrone2019-DET-{split_name.replace('val','val').replace('test', 'test-dev')}"
        if not split_dir.exists():
            download_and_extract(url, temp_dir)
        
        convert_annotations(split_dir, target_dir, split_name)
        
    create_yaml(target_dir)
    print(f"\\nSuccess! Spot Grid Custom dataset created at: {target_dir}")
    print("You can now run: python scripts/validate_dataset.py")

if __name__ == "__main__":
    main()
