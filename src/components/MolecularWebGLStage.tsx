import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface MolecularWebGLStageProps {
  /** Active step index (0-3) from HeroCasePreview to sync 3D accent color & pulse */
  activeStepIndex?: number;
}

const STEP_COLORS = [
  new THREE.Color('#38BDF8'), // 01 Case Intake — Horizon Sky
  new THREE.Color('#34D399'), // 02 4-Fact Check — Clinical Emerald
  new THREE.Color('#FBBF24'), // 03 Day Zero & SLA — Telemetry Amber
  new THREE.Color('#7DD3FC'), // 04 E2B(R3) Ready — Precision Cyan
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

/** Build a composite hexagonal aromatic ligand ring (benzene motif) with bonded atoms & core */
function createLigandRingGroup(
  radius: number,
  bondMat: THREE.Material,
  atomMat: THREE.Material,
  coreMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const sides = 6;
  const corners: THREE.Vector3[] = [];

  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2;
    corners.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }

  const atomGeo = new THREE.IcosahedronGeometry(radius * 0.14, 1);
  const bondGeo = new THREE.CylinderGeometry(radius * 0.032, radius * 0.032, 1, 8);
  const ringGeo = new THREE.TorusGeometry(radius * 0.68, radius * 0.02, 8, 48);
  const coreGeo = new THREE.OctahedronGeometry(radius * 0.24, 0);

  for (let i = 0; i < sides; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % sides];

    const atom = new THREE.Mesh(atomGeo, atomMat);
    atom.position.copy(a);
    group.add(atom);

    _dir.subVectors(b, a);
    const len = _dir.length();
    _mid.addVectors(a, b).multiplyScalar(0.5);
    _quat.setFromUnitVectors(_up, _dir.clone().normalize());

    const bond = new THREE.Mesh(bondGeo, bondMat);
    bond.position.copy(_mid);
    bond.quaternion.copy(_quat);
    bond.scale.set(1, len, 1);
    group.add(bond);
  }

  // Inner delocalized resonance ring & suspended core node
  const innerRing = new THREE.Mesh(ringGeo, bondMat);
  group.add(innerRing);

  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);

  return group;
}

/**
 * Hardware-accelerated Three.js WebGL pharmaceutical molecular stage.
 * Adapts high-craft biotech visual storytelling (scroll-driven double helix,
 * orbiting aromatic ligand rings, custom Fresnel GLSL aura shader, instanced
 * molecular signal stream, and dynamic step-synced studio lighting).
 */
export function MolecularWebGLStage({ activeStepIndex = 0 }: MolecularWebGLStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stepIndexRef = useRef(activeStepIndex);
  const pulseRef = useRef(0);

  // Update mutable refs without recreating the WebGL renderer
  useEffect(() => {
    if (stepIndexRef.current !== activeStepIndex) {
      stepIndexRef.current = activeStepIndex;
      pulseRef.current = 1.0;
    }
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
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x0b0e14, 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0e14);
    scene.fog = new THREE.FogExp2(0x0b0e14, 0.048);

    // Mandatory procedural studio environment map for PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      80
    );
    camera.position.set(0, 0.2, 13.5);

    // Warm/cool 3-point biotech studio lighting rig + step-synced dynamic accent rim
    const hemiLight = new THREE.HemisphereLight(0x9bdcff, 0x0b1622, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xeef6ff, 1.5);
    keyLight.position.set(7, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x38bdf8, 36, 36, 1.5);
    rimLight.position.set(-5.5, 2.5, 5.5);
    scene.add(rimLight);

    const counterLight = new THREE.PointLight(0x34d399, 20, 32, 1.6);
    counterLight.position.set(6.2, -3.4, 3.8);
    scene.add(counterLight);

    // Shared PBR materials with crisp roughness & metalness contrast
    const strandAMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.78,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      emissive: 0x0b2e47,
      emissiveIntensity: 0.55,
    });

    const strandBMat = new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      metalness: 0.74,
      roughness: 0.25,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      emissive: 0x082a23,
      emissiveIntensity: 0.55,
    });

    const bondSteelMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.9,
      roughness: 0.34,
    });

    const nodeGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      metalness: 0.18,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: 0x164e63,
      emissiveIntensity: 0.45,
    });

    const ligandCoreMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.25,
      roughness: 0.12,
      clearcoat: 1.0,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
    });

    // Primary Hero Molecular Assembly
    const heroMolecule = new THREE.Group();
    heroMolecule.position.set(-1.3, 0, -1.8);
    heroMolecule.rotation.z = -0.34;
    scene.add(heroMolecule);

    // 1. Dual Sculpted Double-Helix Backbones (TubeGeometry along smooth CatmullRom curves)
    const turns = 3.2;
    const helixHeight = 16.5;
    const helixRadius = 2.05;
    const curvePtsA: THREE.Vector3[] = [];
    const curvePtsB: THREE.Vector3[] = [];
    const sampleCount = 72;

    for (let i = 0; i < sampleCount; i++) {
      const t = i / (sampleCount - 1);
      const y = (t - 0.5) * helixHeight;
      const angle = t * Math.PI * 2 * turns;
      curvePtsA.push(new THREE.Vector3(Math.cos(angle) * helixRadius, y, Math.sin(angle) * helixRadius));
      curvePtsB.push(new THREE.Vector3(-Math.cos(angle) * helixRadius, y, -Math.sin(angle) * helixRadius));
    }

    const curveA = new THREE.CatmullRomCurve3(curvePtsA);
    const curveB = new THREE.CatmullRomCurve3(curvePtsB);
    const tubeGeoA = new THREE.TubeGeometry(curveA, 96, 0.075, 10, false);
    const tubeGeoB = new THREE.TubeGeometry(curveB, 96, 0.075, 10, false);
    const meshA = new THREE.Mesh(tubeGeoA, strandAMat);
    const meshB = new THREE.Mesh(tubeGeoB, strandBMat);
    heroMolecule.add(meshA, meshB);

    // 2. Instanced Base-Pair Bridges (28 precision metallic rungs)
    const rungCount = 28;
    const rungGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 8);
    const rungsMesh = new THREE.InstancedMesh(rungGeo, bondSteelMat, rungCount);
    rungsMesh.frustumCulled = false;

    // 3. Instanced Crystalline Backbone Nodes (56 faceted atoms)
    const nodeGeo = new THREE.IcosahedronGeometry(0.145, 1);
    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeGlassMat, rungCount * 2);
    nodesMesh.frustumCulled = false;
    const colorSky = new THREE.Color('#7DD3FC');
    const colorMint = new THREE.Color('#6EE7B7');

    for (let i = 0; i < rungCount; i++) {
      const t = (i + 0.5) / rungCount;
      curveA.getPointAt(t, _pA);
      curveB.getPointAt(t, _pB);

      // Rung connecting strand A and strand B
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      _quat.setFromUnitVectors(_up, _dir.clone().normalize());
      _dummy.position.copy(_mid);
      _dummy.quaternion.copy(_quat);
      _dummy.scale.set(1, len, 1);
      _dummy.updateMatrix();
      rungsMesh.setMatrixAt(i, _dummy.matrix);

      // Two crystalline backbone nodes per rung with subtle scale variation
      const sA = 0.88 + (i % 3) * 0.14;
      _dummy.position.copy(_pA);
      _dummy.quaternion.identity();
      _dummy.scale.setScalar(sA);
      _dummy.updateMatrix();
      nodesMesh.setMatrixAt(i * 2, _dummy.matrix);
      nodesMesh.setColorAt(i * 2, i % 2 === 0 ? colorSky : colorMint);

      const sB = 0.92 + ((i + 1) % 3) * 0.12;
      _dummy.position.copy(_pB);
      _dummy.scale.setScalar(sB);
      _dummy.updateMatrix();
      nodesMesh.setMatrixAt(i * 2 + 1, _dummy.matrix);
      nodesMesh.setColorAt(i * 2 + 1, i % 2 === 0 ? colorMint : colorSky);
    }
    rungsMesh.instanceMatrix.needsUpdate = true;
    rungsMesh.computeBoundingSphere();
    nodesMesh.instanceMatrix.needsUpdate = true;
    if (nodesMesh.instanceColor) nodesMesh.instanceColor.needsUpdate = true;
    nodesMesh.computeBoundingSphere();
    heroMolecule.add(rungsMesh, nodesMesh);

    // 4. Custom GLSL Fresnel Aura Shell framing the molecular core
    const auraGeo = new THREE.SphereGeometry(3.8, 36, 28);
    const auraMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColor: { value: new THREE.Color('#38BDF8') },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPulse;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 displaced = position;
          float wave = sin(position.x * 1.4 + uTime * 0.9) * cos(position.y * 1.2 - uTime * 0.7);
          displaced += normal * wave * (0.09 + uPulse * 0.18);
          vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
          vViewPos = -mvPosition.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uPulse;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 3.2);
          float alpha = fresnel * (0.20 + uPulse * 0.22);
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    const auraMesh = new THREE.Mesh(auraGeo, auraMat);
    auraMesh.position.set(-2.4, 0.3, -2.5);
    scene.add(auraMesh);

    // 5. Three Orbiting Aromatic Bio-Active Ligand Rings
    const ligandGroupA = createLigandRingGroup(1.15, bondSteelMat, strandAMat, ligandCoreMat);
    ligandGroupA.position.set(-5.8, 2.2, -0.8);
    scene.add(ligandGroupA);

    const ligandGroupB = createLigandRingGroup(0.88, bondSteelMat, strandBMat, ligandCoreMat);
    ligandGroupB.position.set(5.4, -2.1, -1.6);
    scene.add(ligandGroupB);

    const ligandGroupC = createLigandRingGroup(0.7, bondSteelMat, strandAMat, ligandCoreMat);
    ligandGroupC.position.set(4.5, 3.0, -3.2);
    scene.add(ligandGroupC);

    // 6. GPU Instanced Molecular Stream Field (200 depth-cued synthetic signal particles)
    const particleCount = 200;
    const pGeo = new THREE.OctahedronGeometry(0.065, 0);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.48,
    });
    const particlesMesh = new THREE.InstancedMesh(pGeo, pMat, particleCount);
    particlesMesh.frustumCulled = false;

    const pData = Array.from({ length: particleCount }, (_, i) => {
      const seed = (i * 137.508) % 360;
      return {
        angle: (seed * Math.PI) / 180,
        radius: 3.6 + ((i * 19) % 100) / 11,
        yBase: (((i * 31) % 100) / 100 - 0.5) * 20,
        speed: 0.08 + ((i * 13) % 100) / 620,
        scale: 0.45 + ((i * 23) % 100) / 105,
        phase: i * 0.37,
      };
    });

    const pTintA = new THREE.Color('#38BDF8');
    const pTintB = new THREE.Color('#34D399');
    const pTintC = new THREE.Color('#94A3B8');
    for (let i = 0; i < particleCount; i++) {
      particlesMesh.setColorAt(i, i % 5 === 0 ? pTintB : i % 3 === 0 ? pTintC : pTintA);
    }
    if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
    scene.add(particlesMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth input state (pointer parallax & scroll-driven scrollytelling)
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

      // Exponential damping for physical inertia on pointer & scroll
      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.targetX, 3.2, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.targetY, 3.2, dt);
      scrollSmooth = THREE.MathUtils.damp(scrollSmooth, scrollTarget, 4.0, dt);

      // Decay step-change energy pulse
      pulseRef.current = THREE.MathUtils.damp(pulseRef.current, 0, 2.4, dt);

      // Smoothly shift 3D accent color to match active HeroCasePreview step
      _targetColor.copy(STEP_COLORS[stepIndexRef.current % STEP_COLORS.length]);
      _currentColor.lerp(_targetColor, 1 - Math.exp(-3.6 * dt));
      rimLight.color.copy(_currentColor);
      rimLight.intensity = 34 + pulseRef.current * 24;
      ligandCoreMat.color.copy(_currentColor);
      ligandCoreMat.emissive.copy(_currentColor);
      ligandCoreMat.emissiveIntensity = 0.78 + pulseRef.current * 0.65;
      auraMat.uniforms.uTime.value = elapsed;
      auraMat.uniforms.uPulse.value = pulseRef.current;
      auraMat.uniforms.uColor.value.copy(_currentColor);

      // Scroll-driven double helix torque + vertical choreography + pointer tilt
      heroMolecule.rotation.y = elapsed * 0.14 + scrollSmooth * Math.PI * 1.4 + pointer.x * 0.28;
      heroMolecule.rotation.x = pointer.y * 0.16 + Math.sin(elapsed * 0.22) * 0.04;
      heroMolecule.position.y = (scrollSmooth - 0.1) * 3.8;
      heroMolecule.position.x = -1.35 + scrollSmooth * 2.2 + pointer.x * 0.22;

      auraMesh.position.set(
        heroMolecule.position.x * 1.08,
        Math.sin(elapsed * 0.3) * 0.25 + (0.25 - scrollSmooth * 1.4),
        -2.6
      );

      // Orbiting bio-active ligand rings
      ligandGroupA.rotation.x = elapsed * 0.24 + pointer.y * 0.25;
      ligandGroupA.rotation.y = elapsed * 0.32 + pointer.x * 0.25;
      ligandGroupA.position.y = 2.15 + Math.sin(elapsed * 0.55) * 0.32 + scrollSmooth * 2.2;

      ligandGroupB.rotation.x = -elapsed * 0.21 + pointer.y * 0.2;
      ligandGroupB.rotation.z = elapsed * 0.18;
      ligandGroupB.position.y = -2.0 + Math.cos(elapsed * 0.48) * 0.36 + scrollSmooth * 1.8;

      ligandGroupC.rotation.y = -elapsed * 0.28;
      ligandGroupC.rotation.z = elapsed * 0.22 + pointer.x * 0.18;
      ligandGroupC.position.y = 2.95 + Math.sin(elapsed * 0.42 + 1.2) * 0.28 - scrollSmooth * 1.6;

      // Update instanced particle field spiraling softly around the scene
      for (let i = 0; i < particleCount; i++) {
        const pd = pData[i];
        const a = pd.angle + elapsed * pd.speed + scrollSmooth * 0.85;
        const y =
          ((pd.yBase + elapsed * 0.18 + scrollSmooth * 8 + 10) % 20 + 20) % 20 - 10;
        _dummy.position.set(
          Math.cos(a) * pd.radius,
          y + Math.sin(elapsed * 0.5 + pd.phase) * 0.18,
          Math.sin(a) * pd.radius - 3.0
        );
        _dummy.rotation.set(elapsed * 0.4 + pd.phase, elapsed * 0.3, 0);
        _dummy.scale.setScalar(pd.scale * (1 + pulseRef.current * 0.18));
        _dummy.updateMatrix();
        particlesMesh.setMatrixAt(i, _dummy.matrix);
      }
      particlesMesh.instanceMatrix.needsUpdate = true;

      // Gentle camera parallax framing the asymmetric left-workflow / right-copy hero
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.45, 2.5, dt);
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        0.2 - pointer.y * 0.3,
        2.5,
        dt
      );
      camera.lookAt(0, 0, -1.6);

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

      // Dispose all GPU geometries, materials, textures, and renderer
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
      {/* Dedicated WebGL canvas mount isolated from sibling React HUD overlays */}
      <div ref={containerRef} className="absolute inset-0" />
      {/* Subtle vertical vignette ensuring effortless text contrast on right hero column & lower sections */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 65% at 24% 38%, rgba(11,14,20,0.06) 0%, rgba(11,14,20,0.62) 72%, rgba(11,14,20,0.88) 100%)',
        }}
      />
    </div>
  );
}
