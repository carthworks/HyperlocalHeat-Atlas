import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import {
  COASTAL_PALM_CELLS,
  DISTRICT_BORDER_EDGES,
  DISTRICT_CENTER_CELLS,
  DISTRICTS,
  HEX_CELLS,
  HEX_RADIUS,
  PLINTH_HEIGHT,
  STATE_BORDER_EDGES,
  STATE_CENTERS,
  STATE_COLORS,
  STATE_NAMES,
  stateOfCell,
} from '../../data/districts';
import { formatLayerValue, LAYERS, sampleColorRamp } from '../../data/layers';
import {
  getCellHeight,
  getCellLayerValue,
  getDistrictLayerValue,
} from '../../services/weatherApi';
import type {
  DistrictWeatherResponse,
  HexCell,
  LayerKey,
  StateFocus,
} from '../../types/weather';

export interface HoveredCellInfo {
  cell: HexCell;
  districtName: string;
  valueLabel: string;
  clientX: number;
  clientY: number;
}

interface HexMapProps {
  data: readonly DistrictWeatherResponse[] | null;
  startIndex: number;
  layer: LayerKey;
  hour: number;
  wave: number;
  shadowsEnabled: boolean;
  focusState: StateFocus;
  showCityLabels: boolean;
  showStateLabels: boolean;
  onSelectDistrict: (districtIndex: number) => void;
  onHoverChange: (info: HoveredCellInfo | null) => void;
}

const LABELED_DISTRICTS = DISTRICTS.filter((d) => Boolean(d.label));
const PALM_LEAF_ANGLES = [0, 1.26, 2.52, 3.78, 5.04];

export function HexMap({
  data,
  startIndex,
  layer,
  hour,
  wave,
  shadowsEnabled,
  focusState,
  showCityLabels,
  showStateLabels,
  onSelectDistrict,
  onHoverChange,
}: HexMapProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const plinthRef = useRef<THREE.InstancedMesh>(null);
  const borderRef = useRef<THREE.InstancedMesh>(null);
  const districtLineRef = useRef<THREE.InstancedMesh>(null);
  const isDimmed = (cell: HexCell) => focusState !== 'all' && stateOfCell(cell) !== focusState;
  const pointerDownPos = useRef<[number, number] | null>(null);
  const lastHoverTime = useRef(0);

  const hexGeometry = useMemo(() => {
    const geom = new THREE.CylinderGeometry(HEX_RADIUS * 0.94, HEX_RADIUS * 0.94, 1, 6);
    geom.translate(0, 0.5, 0);
    return geom;
  }, []);

  const borderGeometry = useMemo(() => {
    const geom = new THREE.BoxGeometry(HEX_RADIUS * 1.04, 1, 0.16);
    geom.translate(0, 0.5, 0);
    return geom;
  }, []);
  const districtLineGeometry = useMemo(() => {
    const geom = new THREE.BoxGeometry(HEX_RADIUS * 1.04, 1, 0.09);
    geom.translate(0, 0.5, 0);
    return geom;
  }, []);

  // State-coloured base under every hex: sand for Tamil Nadu, green for Kerala
  useEffect(() => {
    const mesh = plinthRef.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3(1.06, PLINTH_HEIGHT, 1.06);
    const c = new THREE.Color();
    HEX_CELLS.forEach((cell, i) => {
      m.compose(p.set(cell.x, 0, cell.z), q, s);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(STATE_COLORS[stateOfCell(cell)].base));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  const trunkMaterial = useMemo(
    () => new THREE.MeshLambertMaterial({ color: '#8a6a45' }),
    [],
  );
  const leafMaterial = useMemo(
    () => new THREE.MeshLambertMaterial({ color: '#3f9b4f' }),
    [],
  );
  const trunkGeometry = useMemo(
    () => new THREE.CylinderGeometry(0.06, 0.09, 1.3, 5),
    [],
  );
  const leafGeometry = useMemo(() => new THREE.ConeGeometry(0.16, 0.9, 4), []);

  useEffect(() => {
    return () => {
      hexGeometry.dispose();
      borderGeometry.dispose();
      districtLineGeometry.dispose();
      trunkMaterial.dispose();
      leafMaterial.dispose();
      trunkGeometry.dispose();
      leafGeometry.dispose();
    };
  }, [hexGeometry, borderGeometry, districtLineGeometry, trunkMaterial, leafMaterial, trunkGeometry, leafGeometry]);

  const cellHeights = useMemo(() => {
    const heights = new Float32Array(HEX_CELLS.length);
    if (!data) {
      heights.fill(1);
      return heights;
    }
    for (let i = 0; i < HEX_CELLS.length; i++) {
      if (focusState !== 'all' && stateOfCell(HEX_CELLS[i]) !== focusState) {
        heights[i] = 0.12;
        continue;
      }
      const val = getCellLayerValue(data, HEX_CELLS[i], layer, startIndex, hour, wave);
      heights[i] = getCellHeight(val, layer);
    }
    return heights;
  }, [data, startIndex, layer, hour, wave, focusState]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const color = new THREE.Color();
    const stops = LAYERS[layer].stops;

    for (let i = 0; i < HEX_CELLS.length; i++) {
      const cell = HEX_CELLS[i];
      const h = cellHeights[i];
      matrix.compose(pos.set(cell.x, PLINTH_HEIGHT, cell.z), quat, scale.set(1, h, 1));
      mesh.setMatrixAt(i, matrix);

      if (isDimmed(cell)) {
        color.set('#cdd4d8');
      } else if (data) {
        const val = getCellLayerValue(data, cell, layer, startIndex, hour, wave);
        sampleColorRamp(stops, val, color);
      } else {
        color.set('#e7dcc6');
      }
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }

    // White wall along the Tamil Nadu–Kerala border, just above the taller neighbour
    const border = borderRef.current;
    if (border) {
      const up = new THREE.Vector3(0, 1, 0);
      STATE_BORDER_EDGES.forEach((edge, i) => {
        const top = PLINTH_HEIGHT + Math.max(cellHeights[edge.a], cellHeights[edge.b]) + 0.35;
        quat.setFromAxisAngle(up, edge.angle);
        matrix.compose(pos.set(edge.x, 0, edge.z), quat, scale.set(1, top, 1));
        border.setMatrixAt(i, matrix);
      });
      border.instanceMatrix.needsUpdate = true;
    }

    // Thin dark district lines just above the taller neighbouring column
    const lines = districtLineRef.current;
    if (lines) {
      const up = new THREE.Vector3(0, 1, 0);
      DISTRICT_BORDER_EDGES.forEach((edge, i) => {
        const top = PLINTH_HEIGHT + Math.max(cellHeights[edge.a], cellHeights[edge.b]) + 0.06;
        quat.setFromAxisAngle(up, edge.angle);
        matrix.compose(pos.set(edge.x, 0, edge.z), quat, scale.set(1, top, 1));
        lines.setMatrixAt(i, matrix);
      });
      lines.instanceMatrix.needsUpdate = true;
    }
  }, [cellHeights, data, startIndex, layer, hour, wave, focusState]);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!data || e.pointerType !== 'mouse' || e.instanceId == null) return;
    const now = performance.now();
    if (now - lastHoverTime.current < 32) return;
    lastHoverTime.current = now;

    const cell = HEX_CELLS[e.instanceId];
    if (!cell) return;
    const district = DISTRICTS[cell.districtIndex];
    const val = getCellLayerValue(data, cell, layer, startIndex, hour, wave);
    document.body.style.cursor = 'pointer';
    onHoverChange({
      cell,
      districtName: `${district.name} · ${district.state}`,
      valueLabel: `${LAYERS[layer].label}: ${formatLayerValue(val, layer)}`,
      clientX: e.clientX,
      clientY: e.clientY,
    });
  };

  const handlePointerOut = () => {
    document.body.style.cursor = '';
    onHoverChange(null);
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    pointerDownPos.current = [e.clientX, e.clientY];
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!data || !pointerDownPos.current || e.instanceId == null) return;
    const [dx, dy] = pointerDownPos.current;
    pointerDownPos.current = null;
    if (Math.hypot(e.clientX - dx, e.clientY - dy) > 6) return;
    const cell = HEX_CELLS[e.instanceId];
    if (cell) {
      onSelectDistrict(cell.districtIndex);
    }
  };

  return (
    <group>
      <instancedMesh
        ref={plinthRef}
        args={[hexGeometry, undefined, HEX_CELLS.length]}
        receiveShadow={shadowsEnabled}
      >
        <meshLambertMaterial color="#ffffff" />
      </instancedMesh>

      <instancedMesh ref={borderRef} args={[borderGeometry, undefined, STATE_BORDER_EDGES.length]}>
        <meshLambertMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.45} />
      </instancedMesh>

      <instancedMesh ref={districtLineRef} args={[districtLineGeometry, undefined, DISTRICT_BORDER_EDGES.length]}>
        <meshBasicMaterial color="#1d2a33" transparent opacity={0.6} />
      </instancedMesh>

      <instancedMesh
        ref={meshRef}
        args={[hexGeometry, undefined, HEX_CELLS.length]}
        castShadow={shadowsEnabled}
        receiveShadow={shadowsEnabled}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <meshLambertMaterial color="#ffffff" />
      </instancedMesh>

      {/* Coastal palm trees */}
      {COASTAL_PALM_CELLS.map((cell) => (
        <group
          key={cell.index}
          position={[cell.x + 0.15, PLINTH_HEIGHT + cellHeights[cell.index], cell.z]}
          scale={0.9}
        >
          <mesh
            geometry={trunkGeometry}
            material={trunkMaterial}
            position={[0, 0.65, 0]}
            rotation={[0, 0, 0.15]}
          />
          {PALM_LEAF_ANGLES.map((angle, k) => (
            <mesh
              key={k}
              geometry={leafGeometry}
              material={leafMaterial}
              position={[
                0.1 + Math.cos(angle) * 0.25,
                1.3,
                Math.sin(angle) * 0.25,
              ]}
              rotation={[0, angle, 1.9]}
            />
          ))}
        </group>
      ))}

      {/* Floating city labels via Drei Html */}
      {LABELED_DISTRICTS.map((district) => {
        const cell = DISTRICT_CENTER_CELLS.get(district.index);
        if (!showCityLabels || !cell || isDimmed(cell)) return null;
        const height = PLINTH_HEIGHT + cellHeights[cell.index];
        const valueText = data
          ? ` ${formatLayerValue(
              getDistrictLayerValue(data, district.index, layer, startIndex, hour, wave),
              layer,
            )}`
          : '';
        return (
          <Html
            key={district.name}
            position={[cell.x, height + 0.35, cell.z]}
            center
            zIndexRange={[3, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div className="lbl">
              {district.label}
              {valueText}
            </div>
          </Html>
        );
      })}

      {/* Floating state names */}
      {STATE_NAMES.map((state) => {
        if (!showStateLabels || (focusState !== 'all' && focusState !== state)) return null;
        const c = STATE_CENTERS[state];
        return (
          <Html
            key={state}
            position={[state === 'Kerala' ? c.x - 3 : c.x, PLINTH_HEIGHT + 7, c.z]}
            center
            zIndexRange={[2, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div className={`slbl ${STATE_COLORS[state].short.toLowerCase()}`}>{state}</div>
          </Html>
        );
      })}
    </group>
  );
}
