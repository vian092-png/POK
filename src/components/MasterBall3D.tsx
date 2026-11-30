import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface MasterBall3DProps {
  /**
   * Optional video URL so a rendered Master Ball loop (.mp4 / .webm)
   * can drop in seamlessly in place of the WebGL scene if desired.
   */
  videoSrc?: string;
}

function createEmblemTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle translucent glossy highlight on upper dome
  const grad = ctx.createRadialGradient(512, 220, 20, 512, 220, 240);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Crisp signature 'M' emblem positioned in front-center of upper hemisphere
  ctx.save();
  ctx.translate(512, 286);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
  ctx.shadowBlur = 12;

  // Draw clean geometric M matching the classic Master Ball silhouette
  ctx.beginPath();
  ctx.moveTo(-74, 46);
  ctx.lineTo(-56, -46);
  ctx.lineTo(-32, -46);
  ctx.lineTo(0, 10);
  ctx.lineTo(32, -46);
  ctx.lineTo(56, -46);
  ctx.lineTo(74, 46);
  ctx.lineTo(50, 46);
  ctx.lineTo(39, -14);
  ctx.lineTo(11, 34);
  ctx.lineTo(-11, 34);
  ctx.lineTo(-39, -14);
  ctx.lineTo(-50, 46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.28, 'rgba(216, 180, 254, 0.85)');
  g.addColorStop(0.65, 'rgba(168, 85, 247, 0.25)');
  g.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const MasterBall3D: React.FC<MasterBall3DProps> = ({ videoSrc }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    if (videoSrc && !videoFailed) return;
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      const isSoftwareGl = (() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        100
      );
      camera.position.set(0, 0.25, 6.2);

      // Studio environment reflections (RoomEnvironment)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      // Three-Point Studio + Cosmic Purple Rim Lighting
      const hemiLight = new THREE.HemisphereLight(0xc4b5fd, 0x171124, 0.85);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
      keyLight.position.set(4.5, 5.5, 5.5);
      scene.add(keyLight);

      const rimLightPurple = new THREE.PointLight(0xa855f7, 8.5, 18, 1.8);
      rimLightPurple.position.set(-3.4, 2.2, -2.5);
      scene.add(rimLightPurple);

      const rimLightMagenta = new THREE.PointLight(0xe879f9, 6.0, 15, 1.8);
      rimLightMagenta.position.set(3.2, -1.8, -2.0);
      scene.add(rimLightMagenta);

      // Composite 8-part Procedural Master Ball Group
      const masterBallGroup = new THREE.Group();
      scene.add(masterBallGroup);

      // Shift Master Ball slightly right-center on desktop so bottom-left hero copy never collides
      const applyResponsivePlacement = () => {
        const w = container.clientWidth;
        if (w >= 1024) {
          masterBallGroup.position.set(1.15, 0.08, 0);
          masterBallGroup.scale.setScalar(1.08);
        } else if (w >= 640) {
          masterBallGroup.position.set(0.45, 0.38, 0);
          masterBallGroup.scale.setScalar(0.92);
        } else {
          masterBallGroup.position.set(0, 0.55, 0);
          masterBallGroup.scale.setScalar(0.76);
        }
      };
      applyResponsivePlacement();

      const disposables: Array<{ dispose: () => void }> = [envTex];

      // Part 1: Glossy Purple Upper Dome
      const topGeo = new THREE.SphereGeometry(1.42, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.485);
      const topMat = new THREE.MeshPhysicalMaterial({
        color: 0x6d28d9,
        roughness: 0.14,
        metalness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.5,
      });
      const topMesh = new THREE.Mesh(topGeo, topMat);
      masterBallGroup.add(topMesh);
      disposables.push(topGeo, topMat);

      // Part 2: Pearlescent White Lower Dome
      const bottomGeo = new THREE.SphereGeometry(
        1.42,
        64,
        32,
        0,
        Math.PI * 2,
        Math.PI * 0.515,
        Math.PI * 0.485
      );
      const bottomMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4f4f8,
        roughness: 0.18,
        metalness: 0.06,
        clearcoat: 0.95,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.35,
      });
      const bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
      masterBallGroup.add(bottomMesh);
      disposables.push(bottomGeo, bottomMat);

      // Part 3: Inner Core Dark Chassis
      const coreGeo = new THREE.SphereGeometry(1.375, 48, 32);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x130e1e,
        roughness: 0.35,
        metalness: 0.85,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      masterBallGroup.add(coreMesh);
      disposables.push(coreGeo, coreMat);

      // Part 4: Equatorial Metallic Groove Band
      const bandGeo = new THREE.TorusGeometry(1.402, 0.048, 24, 96);
      const bandMat = new THREE.MeshStandardMaterial({
        color: 0x1a1428,
        roughness: 0.26,
        metalness: 0.88,
        envMapIntensity: 1.4,
      });
      const bandMesh = new THREE.Mesh(bandGeo, bandMat);
      bandMesh.rotation.x = Math.PI / 2;
      masterBallGroup.add(bandMesh);
      disposables.push(bandGeo, bandMat);

      // Part 5: Curved White 'M' Emblem Overlay on Upper Front Hemisphere
      const emblemTex = createEmblemTexture();
      emblemTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const emblemGeo = new THREE.SphereGeometry(1.426, 64, 32, Math.PI * 0.22, Math.PI * 0.56, 0.14, Math.PI * 0.34);
      const emblemMat = new THREE.MeshPhysicalMaterial({
        map: emblemTex,
        transparent: true,
        roughness: 0.12,
        clearcoat: 1.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const emblemMesh = new THREE.Mesh(emblemGeo, emblemMat);
      // Orient the 'M' directly toward +Z (viewer)
      emblemMesh.rotation.y = 0;
      masterBallGroup.add(emblemMesh);
      disposables.push(emblemTex, emblemGeo, emblemMat);

      // Part 6 & 7: Left and Right Pink/Magenta Raised Side Protrusions
      const bumpGeo = new THREE.SphereGeometry(0.36, 36, 24);
      const bumpMat = new THREE.MeshPhysicalMaterial({
        color: 0xec4899,
        emissive: 0x500724,
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.5,
      });
      disposables.push(bumpGeo, bumpMat);

      const leftBump = new THREE.Mesh(bumpGeo, bumpMat);
      leftBump.scale.set(1.08, 0.72, 0.92);
      leftBump.position.set(-0.92, 0.68, 0.78);
      leftBump.rotation.set(0.28, -0.52, 0.55);
      masterBallGroup.add(leftBump);

      const rightBump = new THREE.Mesh(bumpGeo, bumpMat);
      rightBump.scale.set(1.08, 0.72, 0.92);
      rightBump.position.set(0.92, 0.68, 0.78);
      rightBump.rotation.set(0.28, 0.52, -0.55);
      masterBallGroup.add(rightBump);

      // Part 8: Central Button Housing (Outer Metal Collar + Middle Dark Ring + Glowing White Button)
      const collarGeo = new THREE.CylinderGeometry(0.285, 0.295, 0.13, 48);
      const collarMat = new THREE.MeshStandardMaterial({
        color: 0x241b38,
        roughness: 0.2,
        metalness: 0.9,
      });
      const collarMesh = new THREE.Mesh(collarGeo, collarMat);
      collarMesh.rotation.x = Math.PI / 2;
      collarMesh.position.set(0, 0, 1.385);
      masterBallGroup.add(collarMesh);
      disposables.push(collarGeo, collarMat);

      const innerRingGeo = new THREE.TorusGeometry(0.205, 0.022, 16, 48);
      const innerRingMat = new THREE.MeshStandardMaterial({
        color: 0xc4b5fd,
        emissive: 0xa855f7,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.75,
      });
      const innerRingMesh = new THREE.Mesh(innerRingGeo, innerRingMat);
      innerRingMesh.position.set(0, 0, 1.448);
      masterBallGroup.add(innerRingMesh);
      disposables.push(innerRingGeo, innerRingMat);

      const buttonGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.08, 48);
      const buttonMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: 0xe9d5ff,
        emissiveIntensity: 0.35,
        roughness: 0.1,
        clearcoat: 1.0,
      });
      const buttonMesh = new THREE.Mesh(buttonGeo, buttonMat);
      buttonMesh.rotation.x = Math.PI / 2;
      buttonMesh.position.set(0, 0, 1.435);
      masterBallGroup.add(buttonMesh);
      disposables.push(buttonGeo, buttonMat);

      // Subtle Orbital Halo Ring around Master Ball
      const orbitGeo = new THREE.TorusGeometry(2.05, 0.008, 12, 128);
      const orbitMat = new THREE.MeshBasicMaterial({
        color: 0xc4b5fd,
        transparent: true,
        opacity: 0.22,
      });
      const orbitMesh = new THREE.Mesh(orbitGeo, orbitMat);
      orbitMesh.rotation.set(Math.PI * 0.42, Math.PI * 0.12, 0);
      masterBallGroup.add(orbitMesh);
      disposables.push(orbitGeo, orbitMat);

      // Floating Purple Cosmic Light Particles
      const particleCount = 110;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const radius = 1.95 + Math.random() * 2.7;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
        positions[i * 3 + 2] = radius * Math.cos(phi);
      }
      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particleTex = createParticleTexture();
      const particleMat = new THREE.PointsMaterial({
        size: 0.11,
        map: particleTex,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      masterBallGroup.add(particles);
      disposables.push(particleGeo, particleTex, particleMat);

      // Subtle interactive pointer parallax
      let targetPointerX = 0;
      let targetPointerY = 0;
      let currentPointerX = 0;
      let currentPointerY = 0;

      const onPointerMove = (e: PointerEvent) => {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        targetPointerX = nx * 0.26;
        targetPointerY = ny * 0.16;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        applyResponsivePlacement();
      };
      window.addEventListener('resize', onResize);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setFallbackMode(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);

      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const renderFrame = () => {
        if (disposed) return;
        const elapsed = clock.getElapsedTime();
        const delta = Math.min(0.05, clock.getDelta());

        currentPointerX = THREE.MathUtils.damp(currentPointerX, targetPointerX, 4, delta || 0.016);
        currentPointerY = THREE.MathUtils.damp(currentPointerY, targetPointerY, 4, delta || 0.016);

        if (!prefersReducedMotion) {
          masterBallGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.28 + currentPointerX;
          masterBallGroup.rotation.x = Math.cos(elapsed * 0.28) * 0.08 + currentPointerY;
          masterBallGroup.position.y += Math.sin(elapsed * 1.1) * 0.0006;
          particles.rotation.y = elapsed * 0.08;
          orbitMesh.rotation.z = elapsed * 0.12;
        }

        renderer.render(scene, camera);

        if (prefersReducedMotion) return;
        if (isSoftwareGl) {
          afterDraw(renderFrame);
        } else {
          frameId = requestAnimationFrame(renderFrame);
        }
      };

      renderFrame();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        for (const d of disposables) {
          d.dispose();
        }
        renderer.dispose();
      };
    } catch {
      setFallbackMode(true);
    }
  }, [videoSrc, videoFailed]);

  if (videoSrc && !videoFailed) {
    return (
      <div className="relative w-full h-full flex items-center justify-center lg:justify-end lg:pr-16 pointer-events-none select-none">
        <video
          src={videoSrc}
          autoPlay
          loop
          muted
          playsInline
          onError={() => setVideoFailed(true)}
          className="w-[340px] sm:w-[460px] lg:w-[560px] aspect-square object-contain rounded-full opacity-95"
        />
      </div>
    );
  }

  if (fallbackMode) {
    return (
      <div className="relative w-full h-full flex items-center justify-center lg:justify-end lg:pr-24 pointer-events-none select-none">
        <div className="relative w-72 h-72 sm:w-96 sm:h-96 lg:w-[440px] lg:h-[440px]">
          <div className="absolute inset-4 rounded-full bg-purple-600/25 blur-3xl" aria-hidden="true" />
          <svg viewBox="0 0 240 240" className="w-full h-full drop-shadow-[0_24px_60px_rgba(168,85,247,0.35)]" aria-label="마스터볼 3D 일러스트">
            <defs>
              <radialGradient id="mbTop" cx="38%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#A855F7" />
                <stop offset="55%" stopColor="#6D28D9" />
                <stop offset="100%" stopColor="#2E1065" />
              </radialGradient>
              <radialGradient id="mbBottom" cx="38%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="70%" stopColor="#E4E4E7" />
                <stop offset="100%" stopColor="#A1A1AA" />
              </radialGradient>
            </defs>
            <path d="M 20 120 A 100 100 0 0 1 220 120 Z" fill="url(#mbTop)" />
            <path d="M 20 120 A 100 100 0 0 0 220 120 Z" fill="url(#mbBottom)" />
            <ellipse cx="64" cy="68" rx="22" ry="15" transform="rotate(-35 64 68)" fill="#EC4899" />
            <ellipse cx="176" cy="68" rx="22" ry="15" transform="rotate(35 176 68)" fill="#EC4899" />
            <path d="M 92 84 L 100 48 L 111 48 L 120 68 L 129 48 L 140 48 L 148 84 L 138 84 L 133 61 L 124 78 L 116 78 L 107 61 L 102 84 Z" fill="#FFFFFF" />
            <rect x="20" y="113" width="200" height="14" fill="#181226" />
            <circle cx="120" cy="120" r="24" fill="#181226" />
            <circle cx="120" cy="120" r="16" fill="#FFFFFF" stroke="#C4B5FD" strokeWidth="2.5" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative"
      aria-label="인터랙티브 3D 마스터볼"
    />
  );
};
