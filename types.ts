
export enum UrgencyLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface MedicalFinding {
  area: string;
  observation: string;
  severity: 'Normal' | 'Mild' | 'Moderate' | 'Severe';
  /** Normalized coordinates [ymin, xmin, ymax, xmax] from 0-1000 */
  boundingBox?: [number, number, number, number];
}

export interface AnalysisResult {
  scanType: string;
  primaryDiagnosis: string;
  confidenceScore: number;
  findings: MedicalFinding[];
  recommendations: string[];
  urgency: UrgencyLevel;
  clinicalNarrative: string;
  timestamp: string;
  detailedPathology?: string;
  anatomicalReference?: string;
}

export interface ScanHistory {
  id: string;
  imageUrl: string;
  result: AnalysisResult;
  fileName: string;
}

export type ThemeType = 'clinical-dark' | 'hospital-light' | 'neon-pulse';
export type TextStyleType = 'compact' | 'standard' | 'accessible';

export interface UserSettings {
  userName: string;
  userRole: string;
  theme: ThemeType;
  textStyle: TextStyleType;
  enhancedDetail: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}
