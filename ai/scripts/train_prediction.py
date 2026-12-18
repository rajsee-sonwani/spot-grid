import sys
import pandas as pd
import numpy as np
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parent.parent))
from prediction.xgboost_forecaster import ParkingForecaster

def generate_mock_historical_data():
    """
    For demonstration purposes, generates 10,000 rows of synthetic chronological parking data.
    In production, this is queried from the PostgreSQL database.
    """
    print("Generating synthetic historical data for training...")
    dates = pd.date_range(start="2026-01-01", periods=10000, freq="15min")
    df = pd.DataFrame({"timestamp": dates})
    
    df["hour"] = df["timestamp"].dt.hour
    df["minute"] = df["timestamp"].dt.minute
    df["day_of_week"] = df["timestamp"].dt.dayofweek
    df["is_weekend"] = df["day_of_week"].apply(lambda x: 1 if x >= 5 else 0)
    
    # Synthetic target: higher occupancy at noon, lower at night.
    df["historical_avg_occupancy"] = 50 + 30 * np.sin((df["hour"] - 8) * np.pi / 12)
    # Add random noise
    df["occupancy_target"] = df["historical_avg_occupancy"] + np.random.normal(0, 5, len(df))
    df["occupancy_target"] = df["occupancy_target"].clip(0, 100)
    return df

def train():
    print("Starting XGBoost Forecasting Pipeline...")
    df = generate_mock_historical_data()
    
    # Chronological Split (No random shuffling)
    train_size = int(len(df) * 0.8)
    df_train = df.iloc[:train_size]
    df_test = df.iloc[train_size:]
    
    features = ["hour", "minute", "day_of_week", "is_weekend", "historical_avg_occupancy"]
    target = "occupancy_target"
    
    forecaster = ParkingForecaster("../models/xgboost_forecaster.pkl")
    model = forecaster.train(df_train, features, target)
    
    print(f"Training complete. Model saved to {forecaster.model_path}")
    print("Feature Importance:")
    print(forecaster.get_feature_importance(features))

if __name__ == "__main__":
    train()
