import os
import urllib.request
import zipfile
from pathlib import Path

def download_cnrpark(target_dir):
    print("Downloading CNRPark+EXT sample for validation...")
    target_dir.mkdir(parents=True, exist_ok=True)
    
    # CNRPark+EXT dataset requires a signed EULA for the full dataset.
    # For automated demonstration and CI/CD validation, we'll output instructions 
    # or download a very small open sample if available.
    
    readme_content = """# CNRPark+EXT Validation Data

The CNRPark+EXT dataset contains over 150,000 images of parking slots labeled FREE or BUSY.
Due to licensing restrictions (requires filling out a form), it cannot be downloaded anonymously via script.

## Instructions to validate occupancy logic:

1. Request access and download the dataset from: http://cnrpark.it/
2. Extract the dataset here in `ai/datasets/cnrpark_ext/`
3. The dataset contains full images in `cameraX/` folders and XML definitions for the slots.
4. Run `python scripts/validate_occupancy.py` to evaluate the Spot Grid geometric logic against the XML labels.

Note: DO NOT use CNRPark+EXT patches to train YOLO. Our architecture uses YOLO for generic vehicle detection, and polygon overlap for occupancy. CNRPark+EXT is used purely for integration testing the overlap logic.
"""
    
    with open(target_dir / "README.md", "w") as f:
        f.write(readme_content)
        
    print(f"Instructions written to {target_dir}/README.md")
    print("Since CNRPark+EXT requires a signed form, please follow the README to acquire the data.")

if __name__ == "__main__":
    base_dir = Path(__file__).resolve().parent.parent / "datasets" / "cnrpark_ext"
    download_cnrpark(base_dir)
