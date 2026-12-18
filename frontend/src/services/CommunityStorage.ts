import type { CommunityReport, CommunityConsensus, CommunityReportStatus } from '../types';
import { initialLots } from '../data/demoData';

const COMMUNITY_STORAGE_KEY = 'spotgrid_community_reports';

export function getCommunityReports(): CommunityReport[] {
  const data = localStorage.getItem(COMMUNITY_STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveCommunityReports(reports: CommunityReport[]) {
  localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(reports));
}

export function addCommunityReport(report: Omit<CommunityReport, 'id' | 'timestamp' | 'confirmations'>): CommunityReport {
  const reports = getCommunityReports();
  const newReport: CommunityReport = {
    ...report,
    id: `REP-${Math.random().toString(36).substring(2, 9).toUpperCase()}`, // Deterministic-style hash
    timestamp: new Date().toISOString(),
    confirmations: 1
  };
  
  reports.unshift(newReport);
  saveCommunityReports(reports);
  return newReport;
}

export function confirmCommunityReport(reportId: string) {
  const reports = getCommunityReports();
  const index = reports.findIndex(r => r.id === reportId);
  if (index !== -1) {
    reports[index].confirmations += 1;
    saveCommunityReports(reports);
  }
}

// Deterministic algorithm for confidence and consensus
export function calculateConsensus(facilityId: string): CommunityConsensus | undefined {
  const allReports = getCommunityReports();
  const facilityReports = allReports.filter(r => r.facilityId === facilityId);
  
  if (facilityReports.length === 0) return undefined;

  const now = new Date().getTime();
  
  // Aggregate weighted scores for each status
  const statusScores: Record<CommunityReportStatus, number> = {
    'AVAILABLE': 0,
    'ALMOST_FULL': 0,
    'FULL': 0,
    'CLOSED': 0,
    'UNAVAILABLE': 0,
    'NOT_FOUND': 0,
    'OTHER': 0
  };

  let totalWeight = 0;
  
  // Determine facility coordinates for proximity calculation (assume Parul University for mock if not found)
  let facilityLat = 22.2887;
  let facilityLng = 73.3634;
  const f = initialLots.find(l => l.id === facilityId);
  if (f) {
    facilityLat = f.lat;
    facilityLng = f.lng;
  }

  // Haversine
  const getDist = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  facilityReports.forEach(report => {
    const ageMs = now - new Date(report.timestamp).getTime();
    const ageHours = ageMs / (1000 * 60 * 60);
    
    // Recency Factor: very high if < 30 mins, drops significantly after 2 hours. Max 1.0, Min 0.1 (if older than 24h, skip entirely)
    if (ageHours > 12) return; 
    let recency = 1.0;
    if (ageHours > 0.5) recency = 0.8;
    if (ageHours > 2) recency = 0.5;
    if (ageHours > 6) recency = 0.2;

    // Proximity Factor
    const distKm = getDist(report.location.lat, report.location.lng, facilityLat, facilityLng);
    let proximity = 1.0;
    if (distKm > 0.2) proximity = 0.8;
    if (distKm > 1.0) proximity = 0.4;
    if (distKm > 5.0) proximity = 0.1;

    // Base weight + confirmations
    const weight = (1 + (report.confirmations * 0.2)) * recency * proximity;
    
    statusScores[report.status] += weight;
    totalWeight += weight;
  });

  if (totalWeight === 0) return undefined;

  // Find consensus status (highest score)
  let consensusStatus: CommunityReportStatus = 'AVAILABLE';
  let maxScore = -1;
  
  (Object.entries(statusScores) as [CommunityReportStatus, number][]).forEach(([status, score]) => {
    if (score > maxScore) {
      maxScore = score;
      consensusStatus = status;
    }
  });

  // Calculate Confidence (0-100)
  // Confidence is high if there is strong agreement (maxScore / totalWeight) and enough total weight.
  const agreementRatio = maxScore / totalWeight;
  const volumeFactor = Math.min(1.0, totalWeight / 3); // max out volume factor at combined weight of 3

  let confidence = Math.round((agreementRatio * 0.7 + volumeFactor * 0.3) * 100);
  if (confidence > 99) confidence = 99;

  return {
    confidence,
    status: consensusStatus,
    reportCount: facilityReports.length,
    lastReportTime: facilityReports[0]?.timestamp || new Date().toISOString()
  };
}

export function seedDemoCommunityReports() {
  const existing = localStorage.getItem(COMMUNITY_STORAGE_KEY);
  if (existing) return;

  const now = new Date();
  
  // Parul University - Seed 8 FULL reports (conflict with AI)
  const parulReports: CommunityReport[] = Array.from({ length: 8 }).map((_, i) => ({
    id: `DEMO-REP-PU-${i}`,
    facilityId: 'vad_1', // Parul
    status: 'FULL',
    comment: i === 0 ? "Not a single space left near the main gate." : i === 1 ? "Completely packed." : undefined,
    location: { lat: 22.2885 + (Math.random()*0.001), lng: 73.3630 + (Math.random()*0.001) },
    timestamp: new Date(now.getTime() - (Math.random() * 60 * 60 * 1000)).toISOString(), // within last hour
    confirmations: Math.floor(Math.random() * 5)
  }));

  // Inorbit Mall - Seed 3 AVAILABLE reports (agrees with AI)
  const inorbitReports: CommunityReport[] = Array.from({ length: 3 }).map((_, i) => ({
    id: `DEMO-REP-IO-${i}`,
    facilityId: 'vad_2',
    status: 'AVAILABLE',
    spacesApprox: 40,
    comment: i === 0 ? "Lots of space on level 2." : undefined,
    location: { lat: 22.3160, lng: 73.1670 },
    timestamp: new Date(now.getTime() - (Math.random() * 15 * 60 * 1000)).toISOString(), // within last 15 mins
    confirmations: 2
  }));

  saveCommunityReports([...parulReports, ...inorbitReports].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
}
