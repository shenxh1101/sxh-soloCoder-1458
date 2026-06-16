import { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { useFarmStore } from '@/store/farmStore';
import type { CageData } from '@/types';

const TOTAL_LAYERS = 3;
const CAGES_PER_LAYER = 8;
const CAGE_WIDTH = 1.2;
const CAGE_HEIGHT = 1;
const CAGE_DEPTH = 1;
const CAGE_GAP = 0.2;
const LAYER_GAP = 0.3;

interface FarmSceneProps {
  robotCameraRef?: React.MutableRefObject<THREE.PerspectiveCamera | null>;
  onSceneReady?: (scene: THREE.Scene) => void;
}

export default function FarmScene({ robotCameraRef, onSceneReady }: FarmSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animationIdRef = useRef<number>(0);
  const cagesRef = useRef<Map<string, THREE.Group>>(new Map());
  const robotGroupRef = useRef<THREE.Group | null>(null);
  const feedParticlesRef = useRef<THREE.Points | null>(null);
  const alertMaterialsRef = useRef<Map<string, THREE.MeshStandardMaterial>>(new Map());
  const timeRef = useRef<number>(0);

  const { cages, robot, selectedCageId, selectCage, isCameraViewActive } = useFarmStore();

  const getCagePosition = useCallback((layer: number, position: number) => {
    const totalWidth = CAGES_PER_LAYER * CAGE_WIDTH + (CAGES_PER_LAYER - 1) * CAGE_GAP;
    const startX = -totalWidth / 2 + CAGE_WIDTH / 2;
    const x = startX + position * (CAGE_WIDTH + CAGE_GAP);
    const y = layer * (CAGE_HEIGHT + LAYER_GAP) + CAGE_HEIGHT / 2;
    const z = 0;
    return { x, y, z };
  }, []);

  const createCage = useCallback((cageData: CageData, index: number): THREE.Group => {
    const group = new THREE.Group();
    const { x, y, z } = getCagePosition(cageData.layer, cageData.position);
    group.position.set(x, y, z);
    group.userData = { cageId: cageData.id };

    const frameGeo = new THREE.BoxGeometry(CAGE_WIDTH, CAGE_HEIGHT, CAGE_DEPTH);
    const edges = new THREE.EdgesGeometry(frameGeo);
    const frameMaterial = new THREE.LineBasicMaterial({ color: 0x4a5568 });
    const frameLines = new THREE.LineSegments(edges, frameMaterial);
    group.add(frameLines);

    const backGeo = new THREE.PlaneGeometry(CAGE_WIDTH * 0.95, CAGE_HEIGHT * 0.95);
    const backMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    });
    const back = new THREE.Mesh(backGeo, backMaterial);
    back.position.z = -CAGE_DEPTH / 2 + 0.01;
    group.add(back);

    const floorGeo = new THREE.PlaneGeometry(CAGE_WIDTH * 0.95, CAGE_DEPTH * 0.95);
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x334155 });
    const floor = new THREE.Mesh(floorGeo, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -CAGE_HEIGHT / 2 + 0.01;
    group.add(floor);

    const indicatorGeo = new THREE.SphereGeometry(0.06, 16, 16);
    const indicatorMaterial = new THREE.MeshStandardMaterial({
      color: 0x38a169,
      emissive: 0x38a169,
      emissiveIntensity: 0.5,
    });
    const indicator = new THREE.Mesh(indicatorGeo, indicatorMaterial);
    indicator.position.set(CAGE_WIDTH / 2 - 0.1, CAGE_HEIGHT / 2 - 0.1, CAGE_DEPTH / 2 - 0.1);
    indicator.name = 'indicator';
    group.add(indicator);
    alertMaterialsRef.current.set(cageData.id, indicatorMaterial);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(cageData.id, 128, 40);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '18px monospace';
    ctx.fillText(`🌡️ ${cageData.temperature.toFixed(1)}°C`, 128, 75);
    ctx.fillStyle = '#60a5fa';
    ctx.fillText(`💧 ${cageData.humidity.toFixed(1)}%`, 128, 105);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const displayGeo = new THREE.PlaneGeometry(CAGE_WIDTH * 0.85, CAGE_HEIGHT * 0.4);
    const displayMaterial = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
    });
    const display = new THREE.Mesh(displayGeo, displayMaterial);
    display.position.set(0, 0.05, CAGE_DEPTH / 2 - 0.02);
    display.name = 'sensorDisplay';
    group.add(display);

    return group;
  }, [getCagePosition]);

  const updateCageDisplay = useCallback((cageId: string, temp: number, humidity: number, isAlert: boolean) => {
    const cageGroup = cagesRef.current.get(cageId);
    if (!cageGroup) return;

    const display = cageGroup.getObjectByName('sensorDisplay') as THREE.Mesh;
    if (display && display.material instanceof THREE.MeshBasicMaterial && display.material.map) {
      const canvas = (display.material.map as THREE.CanvasTexture).image as HTMLCanvasElement;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const bgColor = isAlert ? 'rgba(127, 29, 29, 0.9)' : 'rgba(15, 23, 42, 0.9)';
      const borderColor = isAlert ? '#ef4444' : '#3b82f6';
      const idColor = isAlert ? '#fca5a5' : '#93c5fd';

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, 248, 120);
      ctx.fillStyle = idColor;
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(cageId, 128, 40);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '18px monospace';
      ctx.fillText(`🌡️ ${temp.toFixed(1)}°C`, 128, 75);
      ctx.fillStyle = '#60a5fa';
      ctx.fillText(`💧 ${humidity.toFixed(1)}%`, 128, 105);

      (display.material.map as THREE.CanvasTexture).needsUpdate = true;
    }

    const indicator = cageGroup.getObjectByName('indicator') as THREE.Mesh;
    if (indicator && indicator.material instanceof THREE.MeshStandardMaterial) {
      const color = isAlert ? 0xe53e3e : 0x38a169;
      indicator.material.color.setHex(color);
      indicator.material.emissive.setHex(color);
    }
  }, []);

  const createRobot = useCallback((): THREE.Group => {
    const group = new THREE.Group();

    const bodyGeo = new THREE.BoxGeometry(0.8, 0.5, 0.6);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      metalness: 0.7,
      roughness: 0.3,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMaterial);
    group.add(body);

    const topGeo = new THREE.BoxGeometry(0.6, 0.15, 0.4);
    const topMaterial = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      metalness: 0.8,
      roughness: 0.2,
    });
    const top = new THREE.Mesh(topGeo, topMaterial);
    top.position.y = 0.32;
    group.add(top);

    const cameraGeo = new THREE.SphereGeometry(0.12, 16, 16);
    const cameraMaterial = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.9,
      roughness: 0.1,
    });
    const camera = new THREE.Mesh(cameraGeo, cameraMaterial);
    camera.position.set(0, 0.1, -0.35);
    camera.name = 'robotCamera';
    group.add(camera);

    const lensGeo = new THREE.CircleGeometry(0.06, 16);
    const lensMaterial = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
    const lens = new THREE.Mesh(lensGeo, lensMaterial);
    lens.position.set(0, 0.1, -0.47);
    group.add(lens);

    const railWheelGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16);
    const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 });
    for (let i = 0; i < 4; i++) {
      const wheel = new THREE.Mesh(railWheelGeo, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(
        (i % 2 === 0 ? -1 : 1) * 0.35,
        0.35,
        (i < 2 ? -1 : 1) * 0.22
      );
      group.add(wheel);
    }

    const lightGeo = new THREE.SphereGeometry(0.04, 8, 8);
    const lightMaterial = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const statusLight = new THREE.Mesh(lightGeo, lightMaterial);
    statusLight.position.set(0.3, 0.2, 0);
    statusLight.name = 'statusLight';
    group.add(statusLight);

    return group;
  }, []);

  const createRail = useCallback((): THREE.Group => {
    const group = new THREE.Group();
    const totalWidth = CAGES_PER_LAYER * CAGE_WIDTH + (CAGES_PER_LAYER - 1) * CAGE_GAP;
    const railLength = totalWidth + 2;

    const railGeo = new THREE.BoxGeometry(railLength, 0.1, 0.3);
    const railMaterial = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.8,
      roughness: 0.3,
    });
    const rail = new THREE.Mesh(railGeo, railMaterial);
    rail.position.y = TOTAL_LAYERS * (CAGE_HEIGHT + LAYER_GAP) + 0.8;
    group.add(rail);

    const supportGeo = new THREE.CylinderGeometry(0.05, 0.05, 2, 8);
    const supportMaterial = new THREE.MeshStandardMaterial({ color: 0x64748b });
    for (let i = 0; i < 4; i++) {
      const support = new THREE.Mesh(supportGeo, supportMaterial);
      support.position.set(
        -railLength / 2 + (i * railLength) / 3,
        TOTAL_LAYERS * (CAGE_HEIGHT + LAYER_GAP) + 1.8,
        0
      );
      group.add(support);
    }

    return group;
  }, []);

  const createFeedParticles = useCallback(() => {
    const particleCount = 200;
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 0.3;
      positions[i * 3 + 1] = Math.random() * 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
      velocities[i * 3] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 1] = -0.05 - Math.random() * 0.03;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));

    const material = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 0.04,
      transparent: true,
      opacity: 0,
    });

    const points = new THREE.Points(geometry, material);
    points.visible = false;
    return points;
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 10, 30);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      50,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 4, 10);
    camera.lookAt(0, 2, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambientLight = new THREE.AmbientLight(0x94a3b8, 0.5);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 0.8);
    mainLight.position.set(5, 10, 5);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.left = -10;
    mainLight.shadow.camera.right = 10;
    mainLight.shadow.camera.top = 10;
    mainLight.shadow.camera.bottom = -5;
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.3);
    fillLight.position.set(-5, 3, 3);
    scene.add(fillLight);

    const groundGeo = new THREE.PlaneGeometry(30, 20);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.8,
    });
    const ground = new THREE.Mesh(groundGeo, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(20, 40, 0x334155, 0x1e293b);
    gridHelper.position.y = -0.49;
    scene.add(gridHelper);

    const rail = createRail();
    scene.add(rail);

    cages.forEach((cageData, index) => {
      const cage = createCage(cageData, index);
      cagesRef.current.set(cageData.id, cage);
      scene.add(cage);
    });

    const robot = createRobot();
    robot.position.set(0, TOTAL_LAYERS * (CAGE_HEIGHT + LAYER_GAP) + 0.3, 0);
    robotGroupRef.current = robot;
    scene.add(robot);

    const particles = createFeedParticles();
    feedParticlesRef.current = particles;
    scene.add(particles);

    if (robotCameraRef) {
      const robotCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 20);
      robotCamera.position.set(0, 0.1, -0.5);
      robotCamera.rotation.y = Math.PI;
      robot.add(robotCamera);
      robotCameraRef.current = robotCamera;
    }

    if (onSceneReady) {
      onSceneReady(scene);
    }

    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let cameraAngle = { theta: 0, phi: Math.PI / 4 };
    let cameraDistance = 10;
    let cameraTarget = new THREE.Vector3(0, 2, 0);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();

      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging && !isCameraViewActive) {
        const deltaX = e.clientX - previousMousePosition.x;
        const deltaY = e.clientY - previousMousePosition.y;

        cameraAngle.theta -= deltaX * 0.01;
        cameraAngle.phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.1, cameraAngle.phi - deltaY * 0.01));

        previousMousePosition = { x: e.clientX, y: e.clientY };
      }
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onClick = (e: MouseEvent) => {
      if (!containerRef.current || isCameraViewActive) return;
      const rect = containerRef.current.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const cageGroups = Array.from(cagesRef.current.values());
      const meshes: THREE.Mesh[] = [];
      cageGroups.forEach((group) => {
        group.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            meshes.push(child);
          }
        });
      });

      const intersects = raycaster.intersectObjects(meshes);
      if (intersects.length > 0) {
        let obj: THREE.Object3D | null = intersects[0].object;
        while (obj && !obj.userData.cageId) {
          obj = obj.parent;
        }
        if (obj && obj.userData.cageId) {
          selectCage(obj.userData.cageId);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (isCameraViewActive) return;
      cameraDistance = Math.max(5, Math.min(20, cameraDistance + e.deltaY * 0.01));
    };

    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('mouseleave', onMouseUp);
    renderer.domElement.addEventListener('click', onClick);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', onResize);

    const animate = () => {
      animationIdRef.current = requestAnimationFrame(animate);
      timeRef.current += 0.016;

      if (!isCameraViewActive) {
        camera.position.x = cameraTarget.x + cameraDistance * Math.sin(cameraAngle.theta) * Math.cos(cameraAngle.phi);
        camera.position.y = cameraTarget.y + cameraDistance * Math.sin(cameraAngle.phi);
        camera.position.z = cameraTarget.z + cameraDistance * Math.cos(cameraAngle.theta) * Math.cos(cameraAngle.phi);
        camera.lookAt(cameraTarget);
      }

      if (robotGroupRef.current) {
        const targetPos = new THREE.Vector3(
          robot.position.x,
          TOTAL_LAYERS * (CAGE_HEIGHT + LAYER_GAP) + 0.3,
          robot.position.z
        );
        robotGroupRef.current.position.lerp(targetPos, 0.1);

        const statusLight = robotGroupRef.current.getObjectByName('statusLight') as THREE.Mesh;
        if (statusLight && statusLight.material instanceof THREE.MeshBasicMaterial) {
          const intensity = (Math.sin(timeRef.current * 4) + 1) / 2;
          statusLight.material.opacity = 0.5 + intensity * 0.5;
        }
      }

      cages.forEach((cage) => {
        if (cage.isAlert) {
          const material = alertMaterialsRef.current.get(cage.id);
          if (material) {
            const pulse = (Math.sin(timeRef.current * 6) + 1) / 2;
            material.emissiveIntensity = 0.3 + pulse * 0.7;
          }
        }
      });

      if (feedParticlesRef.current && feedParticlesRef.current.visible) {
        const positions = feedParticlesRef.current.geometry.attributes.position.array as Float32Array;
        const velocities = feedParticlesRef.current.geometry.attributes.velocity.array as Float32Array;
        for (let i = 0; i < positions.length / 3; i++) {
          positions[i * 3] += velocities[i * 3];
          positions[i * 3 + 1] += velocities[i * 3 + 1];
          positions[i * 3 + 2] += velocities[i * 3 + 2];
          if (positions[i * 3 + 1] < -0.5) {
            positions[i * 3] = (Math.random() - 0.5) * 0.3;
            positions[i * 3 + 1] = 0.5;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
          }
        }
        feedParticlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationIdRef.current);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('mouseleave', onMouseUp);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
      containerRef.current.removeChild(renderer.domElement);
    };
  }, [createCage, createRobot, createRail, createFeedParticles, cages.length, isCameraViewActive, selectCage]);

  useEffect(() => {
    cages.forEach((cage) => {
      updateCageDisplay(cage.id, cage.temperature, cage.humidity, cage.isAlert);
    });
  }, [cages, updateCageDisplay]);

  useEffect(() => {
    if (robotGroupRef.current && robot.targetCageId) {
      const targetCage = cages.find((c) => c.id === robot.targetCageId);
      if (targetCage) {
        const { x } = getCagePosition(targetCage.layer, targetCage.position);
        useFarmStore.getState().updateRobotPosition(
          x,
          TOTAL_LAYERS * (CAGE_HEIGHT + LAYER_GAP) + 0.3,
          0
        );
      }
    }
  }, [robot.targetCageId, cages, getCagePosition]);

  useEffect(() => {
    if (selectedCageId && cameraRef.current && !isCameraViewActive) {
      const cage = cages.find((c) => c.id === selectedCageId);
      if (cage) {
        const { x, y } = getCagePosition(cage.layer, cage.position);
      }
    }
  }, [selectedCageId, cages, getCagePosition, isCameraViewActive]);

  const startFeedAnimation = useCallback((cageId: string) => {
    const cage = cagesRef.current.get(cageId);
    if (!cage || !feedParticlesRef.current) return;

    const particles = feedParticlesRef.current;
    particles.position.copy(cage.position);
    particles.position.y -= CAGE_HEIGHT / 2 - 0.2;
    particles.visible = true;

    if (particles.material instanceof THREE.PointsMaterial) {
      particles.material.opacity = 1;
    }

    setTimeout(() => {
      if (particles.material instanceof THREE.PointsMaterial) {
        particles.material.opacity = 0;
      }
      particles.visible = false;
    }, 2000);
  }, []);

  useEffect(() => {
    (window as any).startFeedAnimation = startFeedAnimation;
  }, [startFeedAnimation]);

  return <div ref={containerRef} className="w-full h-full" />;
}
