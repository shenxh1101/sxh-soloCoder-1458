import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFarmStore } from '@/store/farmStore';
import { Video, X, Maximize2, Minimize2 } from 'lucide-react';

interface CameraViewProps {
  robotCamera: THREE.PerspectiveCamera | null;
  scene: THREE.Scene | null;
}

export default function CameraView({ robotCamera, scene }: CameraViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animationIdRef = useRef<number>(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  const { robot, selectedCageId, getCageById } = useFarmStore();
  const selectedCage = selectedCageId ? getCageById(selectedCageId) : undefined;

  useEffect(() => {
    if (!containerRef.current || !robotCamera || !scene) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const animate = () => {
      animationIdRef.current = requestAnimationFrame(animate);
      if (robotCamera && scene) {
        renderer.render(scene, robotCamera);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(animationIdRef.current);
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [robotCamera, scene]);

  useEffect(() => {
    if (!containerRef.current || !rendererRef.current) return;
    const handleResize = () => {
      if (containerRef.current && rendererRef.current && robotCamera) {
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        rendererRef.current.setSize(width, height);
        robotCamera.aspect = width / height;
        robotCamera.updateProjectionMatrix();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [robotCamera]);

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-4 left-4 z-50 px-4 py-2 bg-blue-600 text-white rounded-lg shadow-lg hover:bg-blue-500 transition-all flex items-center gap-2"
      >
        <Video size={18} />
        <span className="text-sm">显示摄像头</span>
      </button>
    );
  }

  return (
    <div
      className={`fixed z-40 transition-all duration-300 ${
        isExpanded
          ? 'top-4 left-4 right-84 bottom-4'
          : 'bottom-4 left-4 w-80 h-52'
      }`}
    >
      <div className="w-full h-full bg-slate-900 rounded-lg overflow-hidden border-2 border-blue-500/50 shadow-2xl shadow-blue-500/20">
        <div className="absolute top-0 left-0 right-0 z-10 p-2 bg-gradient-to-b from-black/60 to-transparent">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs text-white font-mono">REC</span>
              <span className="text-xs text-slate-300 font-mono">
                {selectedCageId || '巡检中'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1 text-slate-300 hover:text-white transition-colors"
              >
                {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
              <button
                onClick={() => setIsVisible(false)}
                className="p-1 text-slate-300 hover:text-white transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        </div>

        <div ref={containerRef} className="w-full h-full relative">
          <div className="absolute inset-0 pointer-events-none">
            <div
              className="absolute inset-0 opacity-10"
              style={{
                background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)',
              }}
            />
            <div className="absolute top-4 left-4 w-8 h-8 border-l-2 border-t-2 border-green-400/60" />
            <div className="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-green-400/60" />
            <div className="absolute bottom-4 left-4 w-8 h-8 border-l-2 border-b-2 border-green-400/60" />
            <div className="absolute bottom-4 right-4 w-8 h-8 border-r-2 border-b-2 border-green-400/60" />
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 z-10 p-2 bg-gradient-to-t from-black/70 to-transparent">
          <div className="flex items-center justify-between text-xs text-slate-300 font-mono">
            <span>{new Date().toLocaleTimeString()}</span>
            <span>CAM-01</span>
          </div>
          {selectedCage && (
            <div className="mt-1 flex items-center gap-3 text-xs">
              <span className="text-orange-400">🌡️ {selectedCage.temperature.toFixed(1)}°C</span>
              <span className="text-cyan-400">💧 {selectedCage.humidity.toFixed(1)}%</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
