import collections
import time

class SlotStateMachine:
    def __init__(self, slot_id, occupied_thresh=3, free_thresh=5):
        self.slot_id = slot_id
        self.state = "FREE" # Possible states: FREE, PENDING_OCCUPIED, OCCUPIED, PENDING_FREE
        self.occupied_thresh = occupied_thresh
        self.free_thresh = free_thresh
        self.history = collections.deque(maxlen=max(occupied_thresh, free_thresh))
        
        self.current_vehicle_id = None
        self.vehicle_class = None
        self.overlap = 0.0
        self.last_transition_time = time.time()
        self.occupancy_confidence = 0.0

    def update(self, match_info=None):
        """
        Updates state machine with match info dict (or None if unassigned this frame).
        match_info: { track_id, confidence, overlap, vehicle_class, ... }
        """
        is_present = match_info is not None
        self.history.append(1 if is_present else 0)
        
        # Check last N frames
        recent_presents = list(self.history)[-self.occupied_thresh:]
        recent_absents = list(self.history)[-self.free_thresh:]
        
        present_count = sum(recent_presents)
        absent_count = len(recent_absents) - sum(recent_absents)
        
        if is_present and match_info:
            self.current_vehicle_id = match_info.get("track_id", -1)
            self.vehicle_class = match_info.get("vehicle_class", "vehicle")
            self.overlap = match_info.get("overlap", 0.0)
            conf = match_info.get("confidence", 0.0)
            self.occupancy_confidence = (self.occupancy_confidence * 0.7) + (conf * 0.3) if self.occupancy_confidence > 0 else conf

        if self.state in ["FREE", "PENDING_OCCUPIED"]:
            if present_count >= self.occupied_thresh:
                self._transition_to("OCCUPIED")
            elif is_present:
                self.state = "PENDING_OCCUPIED"
            else:
                self.state = "FREE"
                
        elif self.state in ["OCCUPIED", "PENDING_FREE"]:
            if absent_count >= self.free_thresh:
                self._transition_to("FREE")
            elif not is_present:
                self.state = "PENDING_FREE"
            else:
                self.state = "OCCUPIED"
                
        return self.state

    def _transition_to(self, new_state):
        if self.state != new_state:
            self.state = new_state
            self.last_transition_time = time.time()
            if new_state == "FREE":
                self.current_vehicle_id = None
                self.vehicle_class = None
                self.overlap = 0.0
                self.occupancy_confidence = 0.0

    def get_status(self):
        return {
            "slot_id": self.slot_id,
            "state": self.state,
            "vehicle_id": self.current_vehicle_id,
            "track_id": self.current_vehicle_id,
            "vehicle_class": self.vehicle_class,
            "overlap": round(self.overlap, 3),
            "confidence": round(self.occupancy_confidence, 4),
            "time_in_state": round(time.time() - self.last_transition_time, 2)
        }

