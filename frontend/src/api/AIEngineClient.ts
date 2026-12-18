const API_BASE = 'http://localhost:8087/api/v1/ai';

export interface AISlotStatus {
  slot_id: string;
  state: 'FREE' | 'OCCUPIED' | 'PENDING_OCCUPIED' | 'PENDING_FREE';
  vehicle_id?: number | null;
  track_id?: number | null;
  vehicle_class?: string;
  overlap?: number;
  confidence?: number;
  time_in_state?: number;
}

export interface AIDebugMatch {
  det_idx: number;
  slot_id: string;
  score: number;
  overlap: number;
  overlap_bbox?: number;
  overlap_slot?: number;
  bottom_inside: boolean;
  track_id: number;
  confidence: number;
  vehicle_class: string;
}

export interface AIJobStatus {
  job_id?: string;
  session_id?: string;
  status: 'IDLE' | 'READY' | 'INITIALIZING' | 'LOADING_MODEL' | 'RUNNING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'STOPPING' | 'CANCELLED';
  calibration_status?: 'READY' | 'MISSING' | 'INVALID';
  error?: string;
  frame?: number;
  total_frames?: number;
  progress_percent?: number;
  eta_seconds?: number;
  fps?: number;
  latency_ms?: number;
  vehicles_in_frame?: number;
  unique_tracks?: number;
  total_detections?: number;
  total_slots?: number;
  occupied_slots?: number;
  available_slots?: number;
  occupancy_rate?: number;
  violations?: number;
  slots?: AISlotStatus[];
  debug_matches?: AIDebugMatch[];
  output_video?: string;
}

export interface SlotPolygon {
  id: string;
  type: 'REGULAR' | 'EV' | 'ACCESSIBLE';
  polygon: number[][]; // [[x1, y1], [x2, y2], ...]
}

export interface CameraCalibration {
  camera_id: string;
  source_video: string;
  resolution: number[];
  slots: SlotPolygon[];
  zones?: any[];
  status?: string;
}

export const uploadVideo = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch(`${API_BASE}/jobs/upload`, {
    method: 'POST',
    body: formData,
  });
  const data = await response.json();
  return data.filename;
};

export const analyzeVideo = async (videoName: string, cameraId: string = 'DEMO-CAM-01'): Promise<{ job_id: string, session_id: string }> => {
  const response = await fetch(`${API_BASE}/analyze-video`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ video: videoName, camera_id: cameraId }),
  });
  const data = await response.json();
  return { job_id: data.job_id, session_id: data.session_id };
};

export const startJob = async (jobId: string): Promise<void> => {
  await fetch(`${API_BASE}/jobs/${jobId}/start`, { method: 'POST' });
};

export const stopJob = async (jobId: string): Promise<void> => {
  await fetch(`${API_BASE}/jobs/${jobId}/stop`, { method: 'POST' });
};

export const getStreamUrl = (jobId: string): string => {
  return `${API_BASE}/jobs/${jobId}/stream`;
};

export const getWebsocketUrl = (jobId: string): string => {
  return `ws://localhost:8087/api/v1/ai/ws/${jobId}`;
};

export const getActiveJob = async (): Promise<string | null> => {
  try {
    const response = await fetch(`${API_BASE}/jobs/active`);
    const data = await response.json();
    return data.job_id;
  } catch (e) {
    return null;
  }
};

export const getJobStatus = async (jobId: string): Promise<AIJobStatus> => {
  const response = await fetch(`${API_BASE}/jobs/${jobId}`);
  const data = await response.json();
  return data;
};

export const getCalibration = async (cameraId: string): Promise<CameraCalibration> => {
  const response = await fetch(`${API_BASE}/calibration/${cameraId}`);
  return await response.json();
};

export const saveCalibration = async (calibration: CameraCalibration): Promise<void> => {
  await fetch(`${API_BASE}/calibration`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(calibration)
  });
};

export const autoSuggestSlots = async (video: string, cameraId: string = 'DEMO-CAM-01'): Promise<CameraCalibration> => {
  const response = await fetch(`${API_BASE}/calibration/auto-suggest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ video, camera_id: cameraId })
  });
  return await response.json();
};

export const getVideoFrameUrl = (videoName: string): string => {
  return `${API_BASE}/video-frame/${videoName}`;
};

