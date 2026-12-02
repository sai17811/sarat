'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { BufferGeometry, Float32BufferAttribute, Color, InstancedMesh, Matrix4, MeshBasicMaterial, MeshPhysicalMaterial, Object3D, TorusGeometry } from 'three';
import { useGLTF } from '@react-three/drei';
import { Mesh, type Object3D as SceneObject } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rowY, rowZ } from '@/lib/hall';
import { SEATS, MAX_SEATS, type Seat } from '@/lib/seats';
import { useStore } from '@/lib/store';
import { getTextures } from './textures';

/** Bake the authoring transforms once, then share the module across every row. */
function seatGeometry(root: SceneObject) {
  root.updateMatrixWorld(true);
  const parts: BufferGeometry[] = [];
  root.traverse(obj => {
    if (!(obj instanceof Mesh)) return;
    const geometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    // Meshopt quantization can store coordinates as normalized integers. Expand
    // these before baking node transforms to avoid clamping translated vertices.
    for (const name of ['position', 'normal']) {
      const attribute = geometry.getAttribute(name);
      if (!attribute.normalized) continue;
      const values = new Float32Array(attribute.count * 3);
      for (let i = 0; i < attribute.count; i++) {
        values.set([attribute.getX(i), attribute.getY(i), attribute.getZ(i)], i * 3);
      }
      geometry.setAttribute(name, new Float32BufferAttribute(values, 3));
    }
    geometry.applyMatrix4(obj.matrixWorld);
    geometry.rotateY(Math.PI);
    parts.push(geometry);
  });
  const merged = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return merged;
}

const C = {
  velvet: new Color(0x8c1d2c), leather: new Color(0x8a5a2b),
  vAvail: new Color(0xb02a3e), lAvail: new Color(0xc4893f),
  taken: new Color(0x2a2527), mine: new Color(0xffb02e), hover: new Color(0xf5e6c8),
};

const noRaycast = () => {};

/**
 * 216 seats in 2 instanced draw calls. Colours are repainted from a store
 * subscription (no React render), and raycasting is switched off entirely
 * unless the booking view is open, so scrolling costs nothing for picking.
 */
export function Seats() {
  const tier = useStore(s => s.tier);
  const lod = tier === 'low' ? '-low' : '';
  const [classic, club] = useGLTF([`/models/v1/stalls${lod}.glb`, `/models/v1/club${lod}.glb`]);
  const groups = useMemo(() => {
    const tx = getTextures();
    return [false, true].map((rec) => ({
      rec,
      list: SEATS.filter((s) => s.rec === rec),
      geometry: seatGeometry(rec ? club.scene : classic.scene),
      material: rec
        ? new MeshPhysicalMaterial({ map: tx.leather, bumpMap: tx.leather, bumpScale: 0.6, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.5 })
        : new MeshPhysicalMaterial({ map: tx.fabric, bumpMap: tx.fabric, bumpScale: 0.8, roughness: 0.82, sheen: 1, sheenRoughness: 0.45, sheenColor: new Color(0xff8a96) }),
    }));
  }, [classic, club]);
  const refs = [useRef<InstancedMesh>(null), useRef<InstancedMesh>(null)];
  const markers = useRef<InstancedMesh>(null);
  const markerGeo = useMemo(() => new TorusGeometry(0.24, 0.035, 8, 40), []);
  const markerMat = useMemo(() => new MeshBasicMaterial({ color: new Color(0xffb347).multiplyScalar(6) }), []);

  useLayoutEffect(() => {
    const m = new Matrix4();
    groups.forEach((g, k) => {
      const mesh = refs[k].current!;
      g.list.forEach((s, li) => mesh.setMatrixAt(li, m.makeTranslation(s.x, rowY(s.row), rowZ(s.row))));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere(); // correct culling + picking for spread-out instances
    });

    let lastKey = '';
    const paint = () => {
      const st = useStore.getState();
      const key = [st.booking, st.view, st.hover, st.selected.join(',')].join('|');
      if (key === lastKey) return;
      lastKey = key;
      const sel = new Set(st.selected);
      groups.forEach((g, k) => {
        const mesh = refs[k].current!;
        g.list.forEach((s, li) => {
          let c: Color;
          if (!st.booking) c = s.rec ? C.leather : C.velvet;
          else if (sel.has(s.i)) c = C.mine;
          else if (s.booked) c = C.taken;
          else if (s.i === st.hover) c = C.hover;
          else c = s.rec ? C.lAvail : C.vAvail;
          mesh.setColorAt(li, c);
        });
        mesh.instanceColor!.needsUpdate = true;
        mesh.raycast = st.booking && st.view < 0 ? InstancedMesh.prototype.raycast : noRaycast;
      });
    };
    paint();
    return useStore.subscribe(paint);
  }, [groups]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => groups.forEach((g) => { g.geometry.dispose(); g.material.dispose(); }), [groups]);

  // Floating rings over the seats you picked (booking overview only).
  const dummy = useMemo(() => new Object3D(), []);
  useFrame((state) => {
    const mk = markers.current;
    if (!mk) return;
    const st = useStore.getState();
    if (!st.booking || st.view >= 0) { mk.count = 0; return; }
    const t = state.clock.elapsedTime;
    let n = 0;
    for (const i of st.selected) {
      if (n >= MAX_SEATS) break;
      const s = SEATS[i];
      dummy.position.set(s.x, rowY(s.row) + 1.75 + Math.sin(t * 3 + i) * 0.08, rowZ(s.row) + 0.1);
      dummy.rotation.set(Math.PI / 2, 0, t);
      dummy.updateMatrix();
      mk.setMatrixAt(n++, dummy.matrix);
    }
    mk.count = n;
    mk.instanceMatrix.needsUpdate = true;
  });

  const handlers = (list: Seat[]) => ({
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      if (e.instanceId === undefined) return;
      const s = list[e.instanceId];
      document.body.style.cursor = s.booked ? 'not-allowed' : 'pointer';
      useStore.getState().setHover(s.i, e.nativeEvent.clientX, e.nativeEvent.clientY);
    },
    onPointerOut: () => {
      document.body.style.cursor = '';
      useStore.getState().setHover(-1);
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (e.delta > 8 || e.instanceId === undefined) return; // ignore drags
      useStore.getState().toggle(list[e.instanceId].i);
    },
  });

  return (
    <>
      {groups.map((g, k) => (
        <instancedMesh
          key={String(g.rec)}
          ref={refs[k]}
          args={[g.geometry, g.material, g.list.length]}
          castShadow
          receiveShadow
          {...handlers(g.list)}
        />
      ))}
      <instancedMesh ref={markers} args={[markerGeo, markerMat, MAX_SEATS]} frustumCulled={false} />
    </>
  );
}
