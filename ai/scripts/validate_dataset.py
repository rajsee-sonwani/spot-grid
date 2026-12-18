import os
from pathlib import Path

def validate_split(split_name, images_dir, labels_dir):
    print(f"\nChecking {split_name.upper()} split...")
    
    if not images_dir.exists() or not labels_dir.exists():
        print(f"  WARNING: Directory missing for {split_name}")
        return 0, {}
        
    images = set([f.stem for f in images_dir.glob("*.jpg")])
    labels = set([f.stem for f in labels_dir.glob("*.txt")])
    
    missing_labels = images - labels
    missing_images = labels - images
    
    if missing_labels:
        print(f"  ERROR: {len(missing_labels)} images are missing labels. Example: {list(missing_labels)[0]}.jpg")
    if missing_images:
        print(f"  ERROR: {len(missing_images)} labels are missing images. Example: {list(missing_images)[0]}.txt")
        
    valid_files = images.intersection(labels)
    
    class_counts = {0: 0, 1: 0, 2: 0, 3: 0}
    errors = 0
    
    for fname in valid_files:
        with open(labels_dir / f"{fname}.txt", "r") as f:
            lines = f.readlines()
            for line_idx, line in enumerate(lines):
                parts = line.strip().split()
                if len(parts) != 5:
                    print(f"  ERROR: Invalid format in {fname}.txt line {line_idx+1}")
                    errors += 1
                    continue
                try:
                    c = int(parts[0])
                    x, y, w, h = map(float, parts[1:])
                    if c not in class_counts:
                        print(f"  ERROR: Invalid class ID {c} in {fname}.txt")
                        errors += 1
                    else:
                        class_counts[c] += 1
                        
                    if not (0 <= x <= 1 and 0 <= y <= 1 and 0 <= w <= 1 and 0 <= h <= 1):
                        print(f"  ERROR: Coordinates out of bounds in {fname}.txt")
                        errors += 1
                except ValueError:
                    print(f"  ERROR: Cannot parse numbers in {fname}.txt line {line_idx+1}")
                    errors += 1
                    
    print(f"  Valid images paired: {len(valid_files)}")
    return errors, class_counts

def validate_dataset(dataset_dir):
    base = Path(dataset_dir)
    print("========================================")
    print("SPOT GRID DATASET VALIDATION")
    print("========================================")
    
    splits = ["train", "val", "test"]
    total_class_counts = {0: 0, 1: 0, 2: 0, 3: 0}
    total_errors = 0
    
    for split in splits:
        img_dir = base / "images" / split
        lbl_dir = base / "labels" / split
        errors, class_counts = validate_split(split, img_dir, lbl_dir)
        total_errors += errors
        for k in total_class_counts:
            total_class_counts[k] += class_counts.get(k, 0)
            
    print("\n----------------------------------------")
    print("TOTAL CLASS COUNTS:")
    print(f"  car (0):        {total_class_counts[0]}")
    print(f"  motorcycle (1): {total_class_counts[1]}")
    print(f"  bus (2):        {total_class_counts[2]}")
    print(f"  truck (3):      {total_class_counts[3]}")
    
    print(f"\nTotal Errors Found: {total_errors}")
    if total_errors > 0:
        print("CRITICAL: Do NOT train until errors are fixed!")
    else:
        if sum(total_class_counts.values()) == 0:
            print("WARNING: Dataset is empty.")
        else:
            print("SUCCESS: Dataset is perfectly formatted and ready for training.")

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--dir", default="../datasets/spotgrid_custom", help="Dataset directory")
    args = parser.parse_args()
    
    validate_dataset(args.dir)
