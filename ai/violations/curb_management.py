import time
from occupancy.geometry import calculate_overlap

class ViolationEngine:
    def __init__(self, violation_zones, persistence_frames=90):
        """
        violation_zones: list of dicts {"zone_id": "z1", "type": "FIRE_LANE", "polygon": [(x,y), ...]}
        persistence_frames: how long a vehicle must stay in the zone to trigger violation
        """
        self.zones = violation_zones
        self.persistence_frames = persistence_frames
        
        # Track history: {track_id: {"zone_id": frames_present, "timestamp": entry_time}}
        self.vehicle_history = {}
        self.active_violations = {}

    def process_frame(self, detections, current_frame_idx):
        """
        Checks all tracked vehicles against violation zones.
        """
        current_tracks = set()
        new_violations = []

        for det in detections:
            track_id = det.get("track_id", -1)
            if track_id == -1:
                continue
                
            current_tracks.add(track_id)
            bbox = det["bbox"]
            
            for zone in self.zones:
                overlap = calculate_overlap(bbox, zone["polygon"])
                
                # If vehicle is inside the zone (e.g. > 30% overlap)
                if overlap > 0.3:
                    zid = zone.get("id", zone.get("zone_id"))
                    if track_id not in self.vehicle_history:
                        self.vehicle_history[track_id] = {"zone_id": zid, "frames": 0, "timestamp": time.time()}
                    
                    if self.vehicle_history[track_id]["zone_id"] == zid:
                        self.vehicle_history[track_id]["frames"] += 1
                        
                        # Trigger violation if threshold met
                        if self.vehicle_history[track_id]["frames"] >= self.persistence_frames:
                            if track_id not in self.active_violations:
                                vio = {
                                    "violation_id": f"VIO-{int(time.time())}-{track_id}",
                                    "track_id": track_id,
                                    "vehicle_class": det["class_name"],
                                    "zone_type": zone["type"],
                                    "timestamp": time.time(),
                                    "confidence": det["confidence"],
                                    "status": "ACTIVE"
                                }
                                self.active_violations[track_id] = vio
                                new_violations.append(vio)
                    break
                else:
                    # If it was in this zone but moved out, reset
                    zid = zone.get("id", zone.get("zone_id"))
                    if track_id in self.vehicle_history and self.vehicle_history[track_id]["zone_id"] == zid:
                        del self.vehicle_history[track_id]
                        if track_id in self.active_violations:
                            self.active_violations[track_id]["status"] = "RESOLVED"
                            # We keep it or move it to a resolved log. For now, remove from active.
                            del self.active_violations[track_id]

        # Clean up lost tracks
        lost_tracks = set(self.vehicle_history.keys()) - current_tracks
        for tid in lost_tracks:
            del self.vehicle_history[tid]
            if tid in self.active_violations:
                self.active_violations[tid]["status"] = "RESOLVED"
                del self.active_violations[tid]

        return new_violations, list(self.active_violations.values())
