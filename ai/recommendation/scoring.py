class RecommendationEngine:
    def __init__(self, weights=None):
        """
        weights: Dictionary defining the importance of each parameter.
        """
        self.weights = weights if weights else {
            "availability": 0.30,
            "predicted_availability": 0.20,
            "distance": 0.15,
            "price": 0.10,
            "traffic": 0.10,
            "safety": 0.10,
            "features": 0.05
        }

    def score_lot(self, lot_data, user_prefs=None):
        """
        lot_data: dict of normalized metrics (0 to 1) for the lot.
        Returns a score from 0 to 100.
        """
        score = 0.0
        reasons = []
        tradeoffs = []

        # Availability
        avail_score = lot_data.get("availability_norm", 0) * self.weights["availability"]
        score += avail_score
        if lot_data.get("availability_norm", 0) > 0.8:
            reasons.append(f"+ High current availability ({lot_data.get('available_spots')} spots)")

        # Distance
        # Assume distance_norm is inverted (1.0 is very close, 0.0 is very far)
        dist_score = lot_data.get("distance_norm", 0) * self.weights["distance"]
        score += dist_score
        if lot_data.get("distance_norm", 0) > 0.7:
            reasons.append(f"+ Very close ({lot_data.get('distance_km')} km)")
        elif lot_data.get("distance_norm", 0) < 0.3:
            tradeoffs.append(f"- Far away ({lot_data.get('distance_km')} km)")

        # Price
        # Assume price_norm is inverted (1.0 is cheap, 0.0 is expensive)
        price_score = lot_data.get("price_norm", 0) * self.weights["price"]
        score += price_score
        if lot_data.get("price_norm", 0) < 0.4:
            tradeoffs.append(f"- More expensive (₹{lot_data.get('price_hr')}/hr)")

        return {
            "lot_id": lot_data["lot_id"],
            "score": round(score * 100, 1),
            "reasons": reasons,
            "tradeoffs": tradeoffs
        }

    def rank_lots(self, lots):
        scored = [self.score_lot(l) for l in lots]
        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored
