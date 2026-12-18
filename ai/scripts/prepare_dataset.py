import os
import yaml
import shutil
from pathlib import Path

def setup_dataset():
    """
    Scaffolds the directory structure for YOLO format dataset.
    This script should be run before training.
    """
    base_dir = Path("../datasets/spotgrid_custom")
    os.makedirs(base_dir / "images/train", exist_ok=True)
    os.makedirs(base_dir / "images/val", exist_ok=True)
    os.makedirs(base_dir / "labels/train", exist_ok=True)
    os.makedirs(base_dir / "labels/val", exist_ok=True)
    
    yaml_content = {
        "path": str(base_dir.resolve()),
        "train": "images/train",
        "val": "images/val",
        "names": {
            0: "car",
            1: "motorcycle",
            2: "bus",
            3: "truck"
        }
    }
    
    with open(base_dir / "dataset.yaml", "w") as f:
        yaml.dump(yaml_content, f)
        
    print(f"Dataset structure created at {base_dir}")
    print("Please place your images in images/train and images/val.")
    print("Please place your YOLO format labels in labels/train and labels/val.")

if __name__ == "__main__":
    setup_dataset()
