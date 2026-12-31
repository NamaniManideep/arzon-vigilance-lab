import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface MolecularWebGLStageProps {
  /** Active step index (0-3) from HeroCasePreview for subtle ambient rim tint */
  activeStepIndex?: number;
}

const STEP_COLORS = [
  new THREE.Color('#38BDF8'), // 01 Case Intake
  new THREE.Color('#34D399'), // 02 4-Fact Check
  new THREE.Color('#FBBF24'), // 03 Day Zero & SLA
  new THREE.Color('#7DD3FC'), // 04 E2B(R3) Ready
];

// Reusable math helpers allocated once outside the animation loop (zero per-frame GC)
const _dummy = new THREE.Object3D();
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _targetColor = new THREE.Color();
const _currentColor = new THREE.Color('#38BDF8');

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Minimalist, single-motif Three.js WebGL pharmaceutical backdrop.
 * Renders one calm, finely proportioned double-helix sculpture in generous
 * dark negative space with gentle scroll rotation, subtle pointer parallax,
 * and restrained rim-light tinting synced to the 4-step workflow panel.
 */
export function MolecularWebGLStage({ activeStepIndex = 0 }: MolecularWebGLStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stepIndexRef = useRef(activeStepIndex);

  useEffect(() => {
    stepIndexRef.current = activeStepIndex;
  }, [activeStepIndex]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x0b0e14, 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0e14);
    scene.fog = new THREE.FogExp2(0x0b0e14, 0.068);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      38,
      window.innerWidth / window.innerHeight,
      0.1,
      60
    );
    camera.position.set(0, 0, 14.5);

    // Restrained studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x8ecae6, 0x0b131d, 0.48);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe6f2ff, 1.0);
    keyLight.position.set(6, 8, 7);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x38bdf8, 16, 30, 1.8);
    rimLight.position.set(-4.5, 2.0, 5.0);
    scene.add(rimLight);

    // Refined muted metallic/satin materials so the helix stays quiet behind typography
    const strandAMat = new THREE.MeshPhysicalMaterial({
      color: 0x2c6f94,
      metalness: 0.72,
      roughness: 0.34,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
      emissive: 0x071e2f,
      emissiveIntensity: 0.35,
    });

    const strandBMat = new THREE.MeshPhysicalMaterial({
      color: 0x246b5c,
      metalness: 0.72,
      roughness: 0.36,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
      emissive: 0x061f1a,
      emissiveIntensity: 0.32,
    });

    const bondSteelMat = new THREE.MeshStandardMaterial({
      color: 0x3b4758,
      metalness: 0.85,
      roughness: 0.42,
    });

    const nodeMat = new THREE.MeshPhysicalMaterial({
      color: 0xaad8ee,
      metalness: 0.25,
      roughness: 0.28,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
    });

    // Single serene double-helix centerpiece
    const helix = new THREE.Group();
    helix.position.set(0.4, 0, -2.5);
    helix.rotation.z = -0.32;
    scene.add(helix);

    const turns = 2.6;
    const helixHeight = 16.0;
    const helixRadius = 1.9;
    const curvePtsA: THREE.Vector3[] = [];
    const curvePtsB: THREE.Vector3[] = [];
    const sampleCount = 72;

    for (let i = 0; i < sampleCount; i++) {
      const t = i / (sampleCount - 1);
      const y = (t - 0.5) * helixHeight;
      const angle = t * Math.PI * 2 * turns;
      curvePtsA.push(
        new THREE.Vector3(Math.cos(angle) * helixRadius, y, Math.sin(angle) * helixRadius)
      );
      curvePtsB.push(
        new THREE.Vector3(-Math.cos(angle) * helixRadius, y, -Math.sin(angle) * helixRadius)
      );
    }

    const curveA = new THREE.CatmullRomCurve3(curvePtsA);
    const curveB = new THREE.CatmullRomCurve3(curvePtsB);
    const tubeGeoA = new THREE.TubeGeometry(curveA, 96, 0.052, 10, false);
    const tubeGeoB = new THREE.TubeGeometry(curveB, 96, 0.052, 10, false);
    helix.add(new THREE.Mesh(tubeGeoA, strandAMat), new THREE.Mesh(tubeGeoB, strandBMat));

    const rungCount = 24;
    const rungGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 8);
    const rungsMesh = new THREE.InstancedMesh(rungGeo, bondSteelMat, rungCount);
    rungsMesh.frustumCulled = false;

    const nodeGeo = new THREE.SphereGeometry(0.095, 16, 12);
    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, rungCount * 2);
    nodesMesh.frustumCulled = false;

    const tintSky = new THREE.Color('#7DD3FC');
    const tintMint = new THREE.Color('#6EE7B7');

    for (let i = 0; i < rungCount; i++) {
      const t = (i + 0.5) / rungCount;
      curveA.getPointAt(t, _pA);
      curveB.getPointAt(t, _pB);

      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      _quat.setFromUnitVectors(_up, _dir.clone().normalize());

      _dummy.position.copy(_mid);
      _dummy.quaternion.copy(_quat);
      _dummy.scale.set(1, len, 1);
      _dummy.updateMatrix();
      rungsMesh.setMatrixAt(i, _dummy.matrix);

      _dummy.position.copy(_pA);
      _dummy.quaternion.identity();
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      nodesMesh.setMatrixAt(i * 2, _dummy.matrix);
      nodesMesh.setColorAt(i * 2, i % 2 === 0 ? tintSky : tintMint);

      _dummy.position.copy(_pB);
      _dummy.updateMatrix();
      nodesMesh.setMatrixAt(i * 2 + 1, _dummy.matrix);
      nodesMesh.setColorAt(i * 2 + 1, i % 2 === 0 ? tintMint : tintSky);
    }

    rungsMesh.instanceMatrix.needsUpdate = true;
    rungsMesh.computeBoundingSphere();
    nodesMesh.instanceMatrix.needsUpdate = true;
    if (nodesMesh.instanceColor) nodesMesh.instanceColor.needsUpdate = true;
    nodesMesh.computeBoundingSphere();
    helix.add(rungsMesh, nodesMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };
    let scrollTarget = 0;
    let scrollSmooth = 0;

    const updateScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.targetY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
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
    }

    const renderTick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.targetX, 2.8, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.targetY, 2.8, dt);
      scrollSmooth = THREE.MathUtils.damp(scrollSmooth, scrollTarget, 3.5, dt);

      _targetColor.copy(STEP_COLORS[stepIndexRef.current % STEP_COLORS.length]);
      _currentColor.lerp(_targetColor, 1 - Math.exp(-2.8 * dt));
      rimLight.color.copy(_currentColor);

      helix.rotation.y = elapsed * 0.1 + scrollSmooth * Math.PI * 1.15 + pointer.x * 0.18;
      helix.rotation.x = pointer.y * 0.08;
      helix.position.y = (scrollSmooth - 0.1) * 2.6;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.25, 2.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, -pointer.y * 0.18, 2.2, dt);
      camera.lookAt(0, 0, -2.5);

      renderer.render(scene, camera);

      if (!reducedMotion) {
        if (isSoftwareGl) afterDraw(renderTick);
        else frameId = window.requestAnimationFrame(renderTick);
      }
    };

    renderTick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#0B0E14]"
      aria-hidden="true"
    >
      <div ref={containerRef} className="absolute inset-0" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 65% at 50% 42%, rgba(11,14,20,0.22) 0%, rgba(11,14,20,0.68) 68%, rgba(11,14,20,0.92) 100%)',
        }}
      />
    </div>
  );
}
