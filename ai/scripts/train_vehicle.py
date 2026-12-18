from ultralytics import YOLO
import yaml

def train():
    print("Starting YOLO Vehicle Training Pipeline...")
    
    # Load config
    with open("../configs/vehicle.yaml", "r") as f:
        config = yaml.safe_load(f)
        
    # Load a pretrained baseline model
    model = YOLO(config["model"]["baseline_weights"])
    
    # Train the model
    # Note: Requires dataset.yaml created by prepare_dataset.py
    results = model.train(
        data="../datasets/spotgrid_custom/dataset.yaml",
        epochs=config["training"]["epochs"],
        batch=config["training"]["batch_size"],
        device=config["training"]["device"],
        optimizer=config["training"]["optimizer"],
        lr0=config["training"]["lr0"],
        project="../experiments",
        name="spotgrid_vision_v1"
    )
    
    print("Training complete. Model saved in experiments/spotgrid_vision_v1/weights/best.pt")

if __name__ == "__main__":
    train()
