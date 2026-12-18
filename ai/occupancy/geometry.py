from shapely.geometry import Polygon, box, Point

def calculate_overlap(bbox, polygon_points):
    """
    Calculates the intersection area ratio relative to bounding box area.
    bbox: [x1, y1, x2, y2]
    polygon_points: [(x1, y1), (x2, y2), ...]
    """
    try:
        b = box(bbox[0], bbox[1], bbox[2], bbox[3])
        p = Polygon(polygon_points)
        
        if not p.is_valid:
            p = p.buffer(0)
            
        intersection_area = b.intersection(p).area
        bbox_area = b.area
        
        if bbox_area == 0:
            return 0.0
            
        return intersection_area / bbox_area
    except Exception as e:
        print(f"Geometry error: {e}")
        return 0.0

def calculate_slot_overlap(bbox, polygon_points):
    """
    Calculates the intersection area ratio relative to SLOT POLYGON area.
    bbox: [x1, y1, x2, y2]
    polygon_points: [(x1, y1), (x2, y2), ...]
    """
    try:
        b = box(bbox[0], bbox[1], bbox[2], bbox[3])
        p = Polygon(polygon_points)
        
        if not p.is_valid:
            p = p.buffer(0)
            
        intersection_area = b.intersection(p).area
        polygon_area = p.area
        
        if polygon_area == 0:
            return 0.0
            
        return intersection_area / polygon_area
    except Exception as e:
        return 0.0

def is_center_inside(center_point, polygon_points):
    """
    Checks if the center point of a bounding box is strictly inside the slot polygon.
    """
    try:
        pt = Point(center_point[0], center_point[1])
        p = Polygon(polygon_points)
        return p.contains(pt)
    except Exception:
        return False

def is_bottom_center_inside(bbox, polygon_points):
    """
    Checks if the bottom-center point of a vehicle bounding box is inside the polygon.
    bbox: [x1, y1, x2, y2]
    """
    try:
        bottom_center_x = (bbox[0] + bbox[2]) / 2.0
        bottom_center_y = bbox[3]
        pt = Point(bottom_center_x, bottom_center_y)
        p = Polygon(polygon_points)
        return p.contains(pt)
    except Exception:
        return False

def compute_bipartite_matching(detections, slot_polygons, overlap_thresh=0.30):
    """
    Global 1-to-1 matching algorithm between vehicle detections and slot polygons.
    Prevents 1 vehicle from occupying multiple slots and 1 slot from having multiple vehicles.
    
    Returns:
      matches: dict mapping slot_id -> det_info dict or None
      debug_matches: list of all match attempts for developer debug mode
    """
    candidates = []
    
    for det_idx, det in enumerate(detections):
        bbox = det["bbox"]
        for slot_id, poly in slot_polygons.items():
            overlap_bbox = calculate_overlap(bbox, poly)
            overlap_slot = calculate_slot_overlap(bbox, poly)
            max_overlap = max(overlap_bbox, overlap_slot)
            bottom_inside = is_bottom_center_inside(bbox, poly)
            
            # Match condition: bottom center point inside OR overlap >= threshold
            if bottom_inside or max_overlap >= overlap_thresh:
                # Score combines overlap and confidence, boosting bottom_inside
                score = (max_overlap + (0.5 if bottom_inside else 0.0)) * det.get("confidence", 1.0)
                candidates.append({
                    "det_idx": det_idx,
                    "slot_id": slot_id,
                    "score": score,
                    "overlap": round(max_overlap, 3),
                    "overlap_bbox": round(overlap_bbox, 3),
                    "overlap_slot": round(overlap_slot, 3),
                    "bottom_inside": bottom_inside,
                    "track_id": det.get("track_id", -1),
                    "confidence": round(det.get("confidence", 0.0), 3),
                    "vehicle_class": det.get("class_name", "vehicle"),
                    "bbox": bbox
                })

    # Sort candidates by score descending
    candidates.sort(key=lambda x: x["score"], reverse=True)
    
    assigned_dets = set()
    assigned_slots = set()
    matches = {slot_id: None for slot_id in slot_polygons}
    debug_matches = []

    for cand in candidates:
        det_idx = cand["det_idx"]
        slot_id = cand["slot_id"]
        
        if det_idx not in assigned_dets and slot_id not in assigned_slots:
            assigned_dets.add(det_idx)
            assigned_slots.add(slot_id)
            matches[slot_id] = cand
            debug_matches.append(cand)
            
    return matches, debug_matches

