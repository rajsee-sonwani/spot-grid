import xgboost as xgb
import pandas as pd
import numpy as np
import pickle
import os

class ParkingForecaster:
    def __init__(self, model_path="models/xgboost_forecaster.pkl"):
        self.model_path = model_path
        self.model = None
        self.is_trained = False
        self._load_model()

    def _load_model(self):
        if os.path.exists(self.model_path):
            with open(self.model_path, "rb") as f:
                self.model = pickle.load(f)
                self.is_trained = True

    def train(self, df_train, features, target):
        """
        df_train: DataFrame containing chronological training data.
        features: list of feature columns
        target: target column (e.g. occupancy_30m)
        """
        X = df_train[features]
        y = df_train[target]
        
        self.model = xgb.XGBRegressor(
            n_estimators=100, 
            learning_rate=0.1, 
            max_depth=6, 
            random_state=42
        )
        self.model.fit(X, y)
        self.is_trained = True
        
        # Save model
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        with open(self.model_path, "wb") as f:
            pickle.dump(self.model, f)
            
        return self.model

    def predict(self, current_features):
        """
        Predicts future occupancy.
        current_features: dict {"hour": 14, "minute": 30, "day_of_week": 2, "is_weekend": 0, "historical_avg_occupancy": 65}
        """
        if not self.is_trained:
            # Fallback if model is not yet trained (demo handling)
            return None
            
        df = pd.DataFrame([current_features])
        prediction = self.model.predict(df)[0]
        return float(prediction)

    def get_feature_importance(self, feature_names):
        if not self.is_trained:
            return {}
        importance = self.model.feature_importances_
        return dict(zip(feature_names, importance))
