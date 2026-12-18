import torch
from ultralytics import YOLO

print("==================================================")
print("SPOT GRID VISION TRAINING ENVIRONMENT")
print("==================================================")
print(f"PyTorch: {torch.__version__}")
print(f"CUDA available: {torch.cuda.is_available()}")

if torch.cuda.is_available():
    print(f"CUDA version: {torch.version.cuda}")
    print(f"GPU: {torch.cuda.get_device_name(0)}")
    print(f"GPU memory: {torch.cuda.get_device_properties(0).total_memory / (1024**3):.2f} GB")
    print("Device: cuda:0")
else:
    print("CUDA is UNAVAILABLE.")

import ultralytics
print(f"Ultralytics: {ultralytics.__version__}")
print("==================================================")

if torch.cuda.is_available():
    print("\nRunning small YOLO inference test on GPU...")
    model = YOLO("yolo11n.pt")
    # Use an image from the dataset for the test
    results = model("datasets/spotgrid_custom/images/train/0000002_00005_d_0000014.jpg", device=0, verbose=False)
    print("Inference Device Used:", results[0].speed)
    print("GPU TRAINING AVAILABLE! Configuration safe for RTX 3050.")
else:
    print("\nCUDA UNAVAILABLE! Cannot train locally on GPU.")
