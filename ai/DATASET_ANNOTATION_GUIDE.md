# Spot Grid Dataset Annotation Guide

This guide explains how to properly annotate images for the `spotgrid_vision_v1` custom object detection model. It is critical that these guidelines are followed exactly to prevent model confusion.

## YOLO Format

YOLO expects annotations in plain `.txt` files with the same name as the corresponding image (e.g., `frame_001.jpg` -> `frame_001.txt`). 
Each row in the text file represents one object, formatted as:

`class_id x_center y_center width height`

- **class_id**: Integer representing the object class.
- **x_center**: X coordinate of the bounding box center, normalized by image width (0.0 to 1.0).
- **y_center**: Y coordinate of the bounding box center, normalized by image height (0.0 to 1.0).
- **width**: Bounding box width, normalized by image width (0.0 to 1.0).
- **height**: Bounding box height, normalized by image height (0.0 to 1.0).

## Spot Grid Classes

We are focusing strictly on these 4 vehicle classes:

- `0` = car
- `1` = motorcycle
- `2` = bus
- `3` = truck

*Note: Do not invent classes like "pedestrian" or "bicycle" unless we have significantly collected and committed to training them.*

## Best Practices & Edge Cases

### 1. Tight Bounding Boxes
Ensure bounding boxes are as tight as possible around the visible parts of the vehicle. Do not include excessive empty asphalt or background space.

### 2. Occlusion (Overlapping Vehicles)
If a vehicle is partially blocked by a tree, a pole, or another vehicle:
- **Draw the box around the VISIBLE portion of the vehicle.** Do not guess where the rest of the car is behind the occlusion. 
- If less than 20% of the vehicle is visible, **do not label it**. Labeling tiny fragments teaches the model to hallucinate vehicles from noise.

### 3. Image Boundaries (Cropped Vehicles)
If a vehicle is entering or leaving the frame and is partially cut off by the edge of the image:
- Draw the bounding box up to the exact edge of the image. 
- Again, if only the very tip of a bumper is visible (less than 20%), ignore it.

### 4. Background Vehicles
If vehicles are parked far away in the deep background and are too small/blurry to clearly distinguish their shape:
- Ignore them. We only care about detecting vehicles within the active parking facility area where our slots are calibrated.

## Validation

After annotating, you must run:
```bash
python scripts/validate_dataset.py
```
This will catch typos, out-of-bounds boxes, and empty files.

To visually confirm your annotations, run:
```bash
python scripts/visualize_dataset.py
```
And check the `runs/dataset_preview/` directory.
