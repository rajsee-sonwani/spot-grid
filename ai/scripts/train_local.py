import os
import shutil
from ultralytics import YOLO

def main():
    print("==================================================")
    print("SPOT GRID VISION V1 - LOCAL TRAINING PIPELINE")
    print("==================================================")
    
    data_yaml = "datasets/spotgrid_custom/data.yaml"
    project_dir = "experiments"
    model_name = "spotgrid_vision_v1"
    
    # 1. BASELINE EVALUATION
    print("\n[1/5] Evaluating Baseline (yolo11n.pt)...")
    baseline_model = YOLO("yolo11n.pt")
    # Evaluate on the test split
    baseline_metrics = baseline_model.val(data=data_yaml, split="test", device=0)
    
    base_map50 = baseline_metrics.box.map50
    base_map = baseline_metrics.box.map
    base_p = baseline_metrics.box.mp
    base_r = baseline_metrics.box.mr
    
    print(f"Baseline mAP50: {base_map50:.4f}")
    
    # 2. LOCAL GPU TRAINING
    print("\n[2/5] Training Spot Grid Vision V1 on RTX 3050 (4GB)...")
    # We use batch=8, imgsz=640, and AMP to prevent CUDA Out of Memory.
    train_model = YOLO("yolo11n.pt")
    train_results = train_model.train(
        data=data_yaml,
        epochs=30, # Sufficient for fine-tuning while respecting time limits
        imgsz=640,
        batch=8, # Safe for 4GB VRAM
        device=0,
        amp=True, # Mixed precision
        project=project_dir,
        name=model_name,
        exist_ok=True
    )
    
    # 3. EVALUATING NEW MODEL
    print("\n[3/5] Evaluating Trained Spot Grid Vision V1...")
    best_weights = os.path.join(project_dir, model_name, "weights", "best.pt")
    custom_model = YOLO(best_weights)
    custom_metrics = custom_model.val(data=data_yaml, split="test", device=0)
    
    cust_map50 = custom_metrics.box.map50
    cust_map = custom_metrics.box.map
    cust_p = custom_metrics.box.mp
    cust_r = custom_metrics.box.mr
    
    # 4. EXPORT AND COPY
    print("\n[4/5] Exporting Final Model...")
    target_model_path = "models/spotgrid_vision_v1.pt"
    os.makedirs("models", exist_ok=True)
    shutil.copy(best_weights, target_model_path)
    print(f"Model saved to: {target_model_path}")
    
    # 5. METRICS COMPARISON
    print("\n[5/5] Final Comparison Report")
    print("==================================================")
    print(f"{'Metric':<12} | {'YOLO11n Baseline':<18} | {'Spot Grid Vision V1':<18}")
    print("-" * 55)
    print(f"{'Precision':<12} | {base_p:<18.4f} | {cust_p:<18.4f}")
    print(f"{'Recall':<12} | {base_r:<18.4f} | {cust_r:<18.4f}")
    print(f"{'mAP50':<12} | {base_map50:<18.4f} | {cust_map50:<18.4f}")
    print(f"{'mAP50-95':<12} | {base_map:<18.4f} | {cust_map:<18.4f}")
    print("==================================================")
    print("Training Pipeline Complete. Ready for demonstration.")

if __name__ == "__main__":
    main()
