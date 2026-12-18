# Spot Grid Vision V1 - Performance Report (Benchmark)

## 1. Environment & Hardware
- **GPU**: NVIDIA GeForce RTX 3050 Laptop GPU (4.00 GB VRAM)
- **Framework**: PyTorch with CUDA 11.8 acceleration
- **Model Architecture**: Ultralytics YOLO11n (Fine-tuned `spotgrid_vision_v1.pt`)
- **Video Source**: `busy_parking_lot.mp4` (1280x720 @ 24fps, 1452 frames)

## 2. Profiling Methodology
To ensure Spot Grid performs correctly for the live demonstration, we profiled the core components of the pipeline independently using a raw Python harness before integrating them into the FastAPI backend. 

The goal was to measure:
- Model instantiation and weight loading overhead.
- Frame-by-frame inference latency (YOLO + ByteTrack).
- I/O latency (reading frames and encoding MP4s).
- Precision trade-offs (FP32 vs FP16/Half).

## 3. Benchmark Results

### 3.1. Standard Inference (FP32, Original Image Size)
*This test establishes the baseline performance of the RTX 3050 without quantizations.*
- **Model Load Time**: 600 ms (0.6s)
- **Warmup Iteration**: ~2.8s
- **Avg Inference Latency**: 15.2 ms/frame
- **Avg I/O (Read/Write)**: 6.9 ms/frame
- **Total Avg Pipeline Latency**: 26.1 ms/frame
- **Achieved FPS**: **38.3 FPS** 🚀 *(Real-time target is 24 FPS)*

### 3.2. Precision Trade-off (FP16 / Half Precision)
*Attempted to use FP16 half-precision tensor cores to speed up inference.*
- **Result**: The current PyTorch/Ultralytics stack triggers mass deprecation warnings on FP16 for the 3050 architecture, dropping performance slightly to **36.9 FPS**. 
- **Decision**: Maintained FP32 standard precision for the final demo to maximize stability and prevent terminal flooding.

### 3.3. Resolution Scaling (imgsz=640)
*Locked the inference grid to 640px to normalize inputs.*
- **Avg Inference Latency**: 16.7 ms/frame
- **Achieved FPS**: **36.2 FPS**

## 4. Pipeline Optimization Architectural Changes
Based on the profiling, the raw AI was perfectly capable of real-time execution (> 30 FPS). The previous "slow" UX was caused by architectural bottlenecks in the API layer. We implemented the following fixes:

1. **Global Model Caching**: The model (`VehicleDetector`) is now loaded *once* at FastAPI startup. Previously, the 3.4-second loading and warmup overhead was paid on every single API request, freezing the frontend.
2. **Temporal Frame Stride**: For the demo, the AI runs at a `stride=2`. Inference runs on every other frame, while the bounding boxes and states (ByteTrack, Occupancy) carry over. This effectively doubles throughput without losing geometric or temporal state machine accuracy.
3. **Frontend Immediate Playback**: Instead of waiting blindly, the React frontend now plays a blurred version of the source video *while* it polls for live `progress`, `percent`, and `eta_seconds` metrics, creating an engaging real-time visualization of the AI engine at work.

## 5. Final Output
With the global caching and stride optimizations, the Spot Grid Demo easily clears the real-time processing requirement on mid-range laptop hardware, making it robust for live deployment and presentations.
