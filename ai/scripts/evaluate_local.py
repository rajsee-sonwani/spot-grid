import os
import shutil
from ultralytics import YOLO

def main():
    print("==================================================")
    print("SPOT GRID VISION V1 - FINAL EVALUATION")
    print("==================================================")
    
    data_yaml = "datasets/spotgrid_custom/data.yaml"
    best_weights = "runs/detect/experiments/spotgrid_vision_v1/weights/best.pt"
    
    # Known baseline metrics from earlier logs
    base_p = 0.0293
    base_r = 0.1340
    base_map50 = 0.0037
    base_map = 0.0015
    
    print("\n[3/5] Evaluating Trained Spot Grid Vision V1...")
    custom_model = YOLO(best_weights)
    custom_metrics = custom_model.val(data=data_yaml, split="test", device=0, verbose=False)
    
    cust_map50 = custom_metrics.box.map50
    cust_map = custom_metrics.box.map
    cust_p = custom_metrics.box.mp
    cust_r = custom_metrics.box.mr
    
    print("\n[4/5] Exporting Final Model...")
    target_model_path = "models/spotgrid_vision_v1.pt"
    os.makedirs("models", exist_ok=True)
    shutil.copy(best_weights, target_model_path)
    print(f"Model saved to: {target_model_path}")
    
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
