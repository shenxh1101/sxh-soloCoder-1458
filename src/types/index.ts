export interface CageData {
  id: string;
  layer: number;
  position: number;
  temperature: number;
  humidity: number;
  lastFeedTime: Date | null;
  feedCount: number;
  isAlert: boolean;
  alertType: 'temperature' | 'humidity' | 'both' | null;
}

export interface RobotState {
  position: { x: number; y: number; z: number };
  targetCageId: string | null;
  isMoving: boolean;
  isFeeding: boolean;
  speed: number;
}

export interface SystemConfig {
  tempThreshold: { min: number; max: number };
  humidityThreshold: { min: number; max: number };
  schedule: ScheduleItem[];
  sensorUpdateInterval: number;
}

export interface ScheduleItem {
  time: string;
  enabled: boolean;
}

export interface HistoryDataPoint {
  timestamp: number;
  temperature: number;
  humidity: number;
}

export interface CageHistory {
  cageId: string;
  data: HistoryDataPoint[];
}

export interface FeedRecord {
  cageId: string;
  timestamp: Date;
  type: 'single' | 'row' | 'scheduled';
}

export interface DailyReport {
  date: string;
  maxTemperature: number;
  minTemperature: number;
  avgHumidity: number;
  totalFeedCount: number;
  cageFeedCounts: { cageId: string; count: number }[];
  alertCount: number;
}
