import { create } from 'zustand';
import type {
  CageData,
  RobotState,
  SystemConfig,
  FeedRecord,
  CageHistory,
  HistoryDataPoint,
} from '@/types';

const TOTAL_LAYERS = 3;
const CAGES_PER_LAYER = 8;

function generateCageId(layer: number, position: number): string {
  return `L${layer + 1}-C${String(position + 1).padStart(2, '0')}`;
}

function generateInitialCages(): CageData[] {
  const cages: CageData[] = [];
  for (let layer = 0; layer < TOTAL_LAYERS; layer++) {
    for (let pos = 0; pos < CAGES_PER_LAYER; pos++) {
      cages.push({
        id: generateCageId(layer, pos),
        layer,
        position: pos,
        temperature: 22 + Math.random() * 8,
        humidity: 50 + Math.random() * 20,
        lastFeedTime: null,
        feedCount: 0,
        isAlert: false,
        alertType: null,
      });
    }
  }
  return cages;
}

function generateHistoryData(): CageHistory[] {
  const histories: CageHistory[] = [];
  const now = Date.now();
  const hours24 = 24 * 60 * 60 * 1000;

  for (let layer = 0; layer < TOTAL_LAYERS; layer++) {
    for (let pos = 0; pos < CAGES_PER_LAYER; pos++) {
      const cageId = generateCageId(layer, pos);
      const data: HistoryDataPoint[] = [];
      const baseTemp = 22 + Math.random() * 6;
      const baseHumidity = 55 + Math.random() * 15;

      for (let i = 0; i < 288; i++) {
        const timestamp = now - hours24 + (i * 5 * 60 * 1000);
        data.push({
          timestamp,
          temperature: baseTemp + (Math.random() - 0.5) * 4,
          humidity: baseHumidity + (Math.random() - 0.5) * 10,
        });
      }
      histories.push({ cageId, data });
    }
  }
  return histories;
}

interface FarmStore {
  cages: CageData[];
  robot: RobotState;
  config: SystemConfig;
  feedRecords: FeedRecord[];
  histories: CageHistory[];
  selectedCageId: string | null;
  isCameraViewActive: boolean;
  updateSensorData: () => void;
  selectCage: (cageId: string | null) => void;
  feedCage: (cageId: string) => void;
  feedRow: (layer: number) => void;
  setRobotTarget: (cageId: string | null) => void;
  setRobotMoving: (moving: boolean) => void;
  setRobotFeeding: (feeding: boolean) => void;
  updateRobotPosition: (x: number, y: number, z: number) => void;
  updateThresholds: (temp: { min: number; max: number }, humidity: { min: number; max: number }) => void;
  toggleSchedule: (index: number) => void;
  addSchedule: (time: string) => void;
  removeSchedule: (index: number) => void;
  toggleCameraView: () => void;
  checkAlerts: () => void;
  getCageById: (id: string) => CageData | undefined;
  getCageHistory: (cageId: string) => CageHistory | undefined;
}

export const useFarmStore = create<FarmStore>((set, get) => ({
  cages: generateInitialCages(),
  robot: {
    position: { x: 0, y: 3.5, z: 0 },
    targetCageId: null,
    isMoving: false,
    isFeeding: false,
    speed: 3,
  },
  config: {
    tempThreshold: { min: 18, max: 30 },
    humidityThreshold: { min: 40, max: 80 },
    schedule: [
      { time: '08:00', enabled: true },
      { time: '17:00', enabled: true },
    ],
    sensorUpdateInterval: 3000,
  },
  feedRecords: [],
  histories: generateHistoryData(),
  selectedCageId: null,
  isCameraViewActive: false,

  updateSensorData: () => {
    set((state) => {
      const newCages = state.cages.map((cage) => {
        const tempChange = (Math.random() - 0.5) * 1.5;
        const humChange = (Math.random() - 0.5) * 3;
        const newTemp = Math.max(15, Math.min(35, cage.temperature + tempChange));
        const newHum = Math.max(30, Math.min(90, cage.humidity + humChange));
        return { ...cage, temperature: newTemp, humidity: newHum };
      });

      const now = Date.now();
      const newHistories = state.histories.map((h) => {
        const cage = newCages.find((c) => c.id === h.cageId);
        if (cage) {
          const newData = [...h.data];
          newData.push({
            timestamp: now,
            temperature: cage.temperature,
            humidity: cage.humidity,
          });
          if (newData.length > 288) newData.shift();
          return { ...h, data: newData };
        }
        return h;
      });

      return { cages: newCages, histories: newHistories };
    });
    get().checkAlerts();
  },

  selectCage: (cageId) => set({ selectedCageId: cageId }),

  feedCage: (cageId) => {
    const now = new Date();
    set((state) => {
      const newCages = state.cages.map((cage) =>
        cage.id === cageId
          ? { ...cage, lastFeedTime: now, feedCount: cage.feedCount + 1 }
          : cage
      );
      const newRecord: FeedRecord = {
        cageId,
        timestamp: now,
        type: 'single',
      };
      return {
        cages: newCages,
        feedRecords: [...state.feedRecords, newRecord],
      };
    });
  },

  feedRow: (layer) => {
    const now = new Date();
    set((state) => {
      const newCages = state.cages.map((cage) =>
        cage.layer === layer
          ? { ...cage, lastFeedTime: now, feedCount: cage.feedCount + 1 }
          : cage
      );
      const newRecords: FeedRecord[] = state.cages
        .filter((c) => c.layer === layer)
        .map((c) => ({
          cageId: c.id,
          timestamp: now,
          type: 'row',
        }));
      return {
        cages: newCages,
        feedRecords: [...state.feedRecords, ...newRecords],
      };
    });
  },

  setRobotTarget: (cageId) =>
    set((state) => ({ robot: { ...state.robot, targetCageId: cageId } })),

  setRobotMoving: (moving) =>
    set((state) => ({ robot: { ...state.robot, isMoving: moving } })),

  setRobotFeeding: (feeding) =>
    set((state) => ({ robot: { ...state.robot, isFeeding: feeding } })),

  updateRobotPosition: (x, y, z) =>
    set((state) => ({
      robot: { ...state.robot, position: { x, y, z } },
    })),

  updateThresholds: (temp, humidity) =>
    set((state) => ({
      config: {
        ...state.config,
        tempThreshold: temp,
        humidityThreshold: humidity,
      },
    })),

  toggleSchedule: (index) =>
    set((state) => {
      const newSchedule = [...state.config.schedule];
      newSchedule[index] = {
        ...newSchedule[index],
        enabled: !newSchedule[index].enabled,
      };
      return { config: { ...state.config, schedule: newSchedule } };
    }),

  addSchedule: (time) =>
    set((state) => ({
      config: {
        ...state.config,
        schedule: [...state.config.schedule, { time, enabled: true }],
      },
    })),

  removeSchedule: (index) =>
    set((state) => {
      const newSchedule = state.config.schedule.filter((_, i) => i !== index);
      return { config: { ...state.config, schedule: newSchedule } };
    }),

  toggleCameraView: () =>
    set((state) => ({ isCameraViewActive: !state.isCameraViewActive })),

  checkAlerts: () => {
    const { config } = get();
    set((state) => {
      const newCages = state.cages.map((cage) => {
        const tempAlert =
          cage.temperature < config.tempThreshold.min ||
          cage.temperature > config.tempThreshold.max;
        const humAlert =
          cage.humidity < config.humidityThreshold.min ||
          cage.humidity > config.humidityThreshold.max;

        let alertType: 'temperature' | 'humidity' | 'both' | null = null;
        if (tempAlert && humAlert) alertType = 'both';
        else if (tempAlert) alertType = 'temperature';
        else if (humAlert) alertType = 'humidity';

        return {
          ...cage,
          isAlert: tempAlert || humAlert,
          alertType,
        };
      });
      return { cages: newCages };
    });
  },

  getCageById: (id) => get().cages.find((c) => c.id === id),

  getCageHistory: (cageId) => get().histories.find((h) => h.cageId === cageId),
}));
