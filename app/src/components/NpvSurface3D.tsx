import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildNpvSurfaceGrid, type CapexParams } from "../engines/portfolioEngines";

interface NpvSurface3DProps {
  params: CapexParams;
  theme: "light" | "dark";
}

interface HoverInfo {
  util: number;
  rate: number;
  npv: number;
}

export function NpvSurface3D({ params, theme }: NpvSurface3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [showZeroPlane, setShowZeroPlane] = useState(true);

  const grid = useMemo(() => buildNpvSurfaceGrid(params, 23), [params]);
  const cameraTweenRef = useRef<((x: number, y: number, z: number) => void) | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth || 640, el.clientHeight || 410);
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme === "dark" ? 0x161b22 : 0xf7f8f9);

    const camera = new THREE.PerspectiveCamera(
      36,
      (el.clientWidth || 640) / (el.clientHeight || 410),
      0.1,
      100
    );
    camera.position.set(8.6, 6.4, 8.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 0.1, 0);
    controls.minDistance = 4.5;
    controls.maxDistance = 16;

    // Neutral studio lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0x475569, 1.25));
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.15);
    dir1.position.set(6, 10, 6);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x94a3b8, 0.65);
    dir2.position.set(-6, 5, -5);
    scene.add(dir2);

    const N = grid.utils.length;
    const span = 5.4;
    const absMax = Math.max(Math.abs(grid.zMin), Math.abs(grid.zMax), 40);
    const yScale = 2.0 / absMax;

    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    // Restrained consulting data palette (DESIGN.md)
    const colPosHigh = new THREE.Color(theme === "dark" ? 0x2dd4bf : 0x0f766e);
    const colZero = new THREE.Color(theme === "dark" ? 0x94a3b8 : 0xe2e8f0);
    const colNegLow = new THREE.Color(theme === "dark" ? 0xf87171 : 0xb91c1c);

    for (let r = 0; r < N; r++) {
      for (let u = 0; u < N; u++) {
        const x = -span / 2 + (u / (N - 1)) * span;
        const z = -span / 2 + (r / (N - 1)) * span;
        const npv = grid.values[r][u];
        const y = npv * yScale;
        positions.push(x, y, z);

        const c = new THREE.Color();
        const t = Math.min(1, Math.abs(npv) / absMax);
        if (npv >= 0) c.lerpColors(colZero, colPosHigh, Math.pow(t, 0.68));
        else c.lerpColors(colZero, colNegLow, Math.pow(t, 0.68));
        colors.push(c.r, c.g, c.b);
      }
    }

    for (let r = 0; r < N - 1; r++) {
      for (let u = 0; u < N - 1; u++) {
        const a = r * N + u;
        const b = a + 1;
        const c = a + N;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const surfGeo = new THREE.BufferGeometry();
    surfGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    surfGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    surfGeo.setIndex(indices);
    surfGeo.computeVertexNormals();

    const surfMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const surfMesh = new THREE.Mesh(surfGeo, surfMat);
    scene.add(surfMesh);

    const wireMat = new THREE.MeshBasicMaterial({
      color: theme === "dark" ? 0xf3f5f7 : 0x111315,
      wireframe: true,
      transparent: true,
      opacity: theme === "dark" ? 0.1 : 0.11,
    });
    const wireMesh = new THREE.Mesh(surfGeo, wireMat);
    wireMesh.position.y = 0.008;
    scene.add(wireMesh);

    const accentHex = theme === "dark" ? 0x6b9bff : 0x1b4fd8;

    if (showZeroPlane) {
      const zeroPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(span * 1.03, span * 1.03),
        new THREE.MeshBasicMaterial({
          color: accentHex,
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      zeroPlane.rotation.x = -Math.PI / 2;
      scene.add(zeroPlane);

      const zeroBorder = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-span * 0.515, 0, -span * 0.515),
          new THREE.Vector3(span * 0.515, 0, -span * 0.515),
          new THREE.Vector3(span * 0.515, 0, span * 0.515),
          new THREE.Vector3(-span * 0.515, 0, span * 0.515),
        ]),
        new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.55 })
      );
      scene.add(zeroBorder);
    }

    const gridHelper = new THREE.GridHelper(
      span,
      10,
      theme === "dark" ? 0x2d3643 : 0xcbd5e1,
      theme === "dark" ? 0x1f2630 : 0xe2e8f0
    );
    gridHelper.position.y = -2.2;
    scene.add(gridHelper);

    const uNorm = Math.max(0, Math.min(1, (params.util - 50) / 50));
    const rNorm = Math.max(0, Math.min(1, (params.rate - 4) / 10));
    const uIdx = Math.round(uNorm * (N - 1));
    const rIdx = Math.round(rNorm * (N - 1));
    const baseNpv = grid.values[rIdx][uIdx];
    const bx = -span / 2 + uNorm * span;
    const bz = -span / 2 + rNorm * span;
    const by = baseNpv * yScale;

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 24, 24),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
    );
    marker.position.set(bx, by + 0.08, bz);
    scene.add(marker);

    const stem = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(bx, -2.2, bz),
        new THREE.Vector3(bx, by, bz),
      ]),
      new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.65 })
    );
    scene.add(stem);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onMove = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(surfMesh, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        setHover({
          util: Math.max(50, Math.min(100, 50 + ((pt.x + span / 2) / span) * 50)),
          rate: Math.max(4, Math.min(14, 4 + ((pt.z + span / 2) / span) * 10)),
          npv: pt.y / yScale,
        });
      } else {
        setHover(null);
      }
    };
    const onLeave = () => setHover(null);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerleave", onLeave);

    let camTween = 0;
    cameraTweenRef.current = (x: number, y: number, z: number) => {
      const start = camera.position.clone();
      const end = new THREE.Vector3(x, y, z);
      const t0 = performance.now();
      cancelAnimationFrame(camTween);
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / 440);
        const e = 1 - Math.pow(1 - k, 3);
        camera.position.lerpVectors(start, end, e);
        controls.target.set(0, 0.1, 0);
        if (k < 1) camTween = requestAnimationFrame(step);
      };
      camTween = requestAnimationFrame(step);
    };

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 640;
      const h = el.clientHeight || 410;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(camTween);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      ro.disconnect();
      controls.dispose();
      surfGeo.dispose();
      surfMat.dispose();
      wireMat.dispose();
      renderer.dispose();
    };
  }, [grid, params.rate, params.util, showZeroPlane, theme]);

  return (
    <div className="stage3d-card">
      <div className="stage3d-hud-top">
        <span className="hud-badge">X: 가동률(50→100%) · Z: 할인율(4→14%)</span>
        <span className="hud-badge">
          {hover
            ? `가동률 ${hover.util.toFixed(1)}% · 할인율 ${hover.rate.toFixed(1)}% → NPV ${hover.npv >= 0 ? "+" : ""}${hover.npv.toFixed(1)}억`
            : "곡면 위 호버 시 실시간 NPV 판독"}
        </span>
      </div>
      <div ref={hostRef} className="stage3d-viewport" aria-label="설비투자 가동률 대 할인율 3D NPV 곡면" />
      <div className="stage3d-hud-bottom">
        <div className="stage3d-controls">
          <button type="button" className="btn-sm" onClick={() => cameraTweenRef.current?.(8.6, 6.4, 8.6)}>
            등각
          </button>
          <button type="button" className="btn-sm" onClick={() => cameraTweenRef.current?.(0.01, 2.2, 8.8)}>
            가동률 축
          </button>
          <button type="button" className="btn-sm" onClick={() => cameraTweenRef.current?.(8.8, 2.2, 0.01)}>
            할인율 축
          </button>
          <button type="button" className="btn-sm" aria-pressed={showZeroPlane} onClick={() => setShowZeroPlane((v) => !v)}>
            NPV=0 경계면
          </button>
        </div>
        <span className="hud-badge">코발트 점 = 현재 가정 기준점</span>
      </div>
    </div>
  );
}
