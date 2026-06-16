import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import FarmScene from '@/components/FarmScene';
import ControlPanel from '@/components/ControlPanel';
import CameraView from '@/components/CameraView';
import { useFarmStore } from '@/store/farmStore';

export default function Home() {
  const sceneRef = useRef<THREE.Scene | null>(null);
  const robotCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  const { updateSensorData, config } = useFarmStore();

  useEffect(() => {
    const timer = setInterval(() => {
      updateSensorData();
    }, config.sensorUpdateInterval);

    return () => clearInterval(timer);
  }, [updateSensorData, config.sensorUpdateInterval]);

  useEffect(() => {
    let lastTime = 0;
    let currentCageIndex = 0;
    const allCages: string[] = [];
    for (let l = 0; l < 3; l++) {
      for (let p = 0; p < 8; p++) {
        allCages.push(`L${l + 1}-C${String(p + 1).padStart(2, '0')}`);
      }
    }

    const checkSchedule = () => {
      const now = new Date();
      const timeStr = now.toTimeString().slice(0, 5);
      const schedule = useFarmStore.getState().config.schedule;

      schedule.forEach((item) => {
        if (item.enabled && item.time === timeStr && now.getSeconds() === 0) {
          const { feedRow } = useFarmStore.getState();
          for (let layer = 0; layer < 3; layer++) {
            setTimeout(() => feedRow(layer), layer * 2000);
          }
        }
      });
    };

    const scheduleTimer = setInterval(checkSchedule, 1000);
    return () => clearInterval(scheduleTimer);
  }, []);

  const handleSceneReady = (scene: THREE.Scene) => {
    sceneRef.current = scene;
    setSceneReady(true);
  };

  return (
    <div className="w-screen h-screen bg-slate-950 flex overflow-hidden">
      <div className="flex-1 relative">
        <FarmScene
          robotCameraRef={robotCameraRef}
          onSceneReady={handleSceneReady}
        />

        {sceneReady && (
          <CameraView
            robotCamera={robotCameraRef.current}
            scene={sceneRef.current}
          />
        )}

        <div className="absolute top-4 left-4 z-10">
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300 font-mono tracking-wider">
            SMART FARM
          </h1>
          <p className="text-xs text-slate-400 mt-1">自动化立体养殖监控系统 v1.0</p>
        </div>

        <div className="absolute top-4 right-84 z-10 flex gap-2">
          <div className="px-3 py-1.5 bg-slate-800/80 backdrop-blur rounded-lg border border-slate-700 text-xs">
            <span className="text-slate-400">笼位总数: </span>
            <span className="text-blue-400 font-bold font-mono">24</span>
          </div>
          <div className="px-3 py-1.5 bg-slate-800/80 backdrop-blur rounded-lg border border-slate-700 text-xs">
            <span className="text-slate-400">异常: </span>
            <span className="text-red-400 font-bold font-mono">
              {useFarmStore.getState().cages.filter((c) => c.isAlert).length}
            </span>
          </div>
        </div>

        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 text-xs text-slate-500">
          拖拽旋转视角 · 滚轮缩放 · 点击笼位选中
        </div>
      </div>

      <ControlPanel />
    </div>
  );
}
