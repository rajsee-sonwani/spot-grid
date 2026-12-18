import cv2
import argparse
from pathlib import Path

def extract_frames(source_video, output_dir, frame_interval):
    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    
    cap = cv2.VideoCapture(source_video)
    if not cap.isOpened():
        print(f"Error: Could not open {source_video}")
        return
        
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    print(f"Video FPS: {fps:.2f}, Total Frames: {total_frames}")
    
    frame_count = 0
    saved_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
            
        if frame_count % frame_interval == 0:
            filename = out_path / f"frame_{frame_count:06d}.jpg"
            cv2.imwrite(str(filename), frame)
            saved_count += 1
            if saved_count % 50 == 0:
                print(f"Saved {saved_count} frames...")
                
        frame_count += 1
        
    cap.release()
    print(f"\nExtraction complete! Saved {saved_count} frames to {output_dir}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract frames from CCTV video for training.")
    parser.add_argument("--source", required=True, help="Path to source video")
    parser.add_argument("--output", default="../datasets/spotgrid_custom/raw", help="Output directory")
    parser.add_argument("--interval", type=int, default=30, help="Save 1 frame every N frames (default 30)")
    
    args = parser.parse_args()
    extract_frames(args.source, args.output, args.interval)
