import React, { useMemo, useRef } from 'react';
import { geoMercator, geoNaturalEarth1, geoPath, GeoPermissibleObjects } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import {
  MapLocation,
  MapType,
  SymbolCategory,
  SymbolKind,
} from '../../data/mapPointingData';

export interface MapMarkerItem {
  id: string;
  location: MapLocation;
  status: 'correct' | 'incorrect' | 'neutral' | 'answer';
  label?: string;
  number?: number;
  userCoords?: [number, number] | null;
  userSymbol?: SymbolCategory | null;
  showLabel?: boolean;
}

interface ExamOutlineMapProps {
  mapType: MapType;
  interactive?: boolean;
  onMapTap?: (coords: [number, number]) => void;
  pendingTap?: {
    coords: [number, number];
    symbolCategory: SymbolCategory;
  } | null;
  markers?: MapMarkerItem[];
  showGuideLines?: boolean;
  showBaseLabels?: boolean;
  compact?: boolean;
  ariaLabel?: string;
}

const SVG_W = 640;
const SVG_H = 520;
const PAD = 22;

const NEIGHBOR_IDS = new Set([
  '050', // Bangladesh
  '064', // Bhutan
  '524', // Nepal
  '104', // Myanmar
  '144', // Sri Lanka
  '586', // Pakistan
  '004', // Afghanistan
  '156', // China
]);

// High-accuracy real-world [lon, lat] outline polygon of West Bengal (clockwise)
const WEST_BENGAL_GEO: Geometry = {
  type: 'Polygon',
  coordinates: [
    [
      [88.01, 27.19], // Phalut / Singalila NW
      [88.19, 27.16],
      [88.39, 27.15],
      [88.62, 27.12],
      [88.88, 27.08], // Kalimpong NE
      [89.08, 26.86], // Dooars foothills
      [89.38, 26.76],
      [89.64, 26.74],
      [89.84, 26.68], // Alipurduar / Assam border
      [89.88, 26.42],
      [89.7, 26.2],
      [89.52, 26.02], // Cooch Behar SE
      [89.24, 26.06],
      [88.97, 26.24],
      [88.78, 26.31], // Jalpaiguri S
      [88.54, 26.48],
      [88.43, 26.63], // Siliguri corridor
      [88.24, 26.5],
      [88.04, 26.27], // Uttar Dinajpur W
      [87.92, 26.0],
      [87.84, 25.68],
      [88.04, 25.49],
      [88.38, 25.4],
      [88.75, 25.27], // Dakshin Dinajpur
      [89.01, 25.25],
      [88.92, 25.08],
      [88.62, 25.08],
      [88.45, 24.94],
      [88.36, 24.82],
      [88.16, 24.85], // Malda S
      [87.92, 24.85], // Farakka
      [88.08, 24.58],
      [88.38, 24.44], // Murshidabad E
      [88.71, 24.22],
      [88.78, 23.9],
      [88.86, 23.6], // Nadia E
      [88.88, 23.3],
      [88.94, 23.02], // North 24 Parganas E
      [88.98, 22.74],
      [89.08, 22.34],
      [89.14, 21.92], // Sundarbans SE
      [89.0, 21.65],
      [88.74, 21.58],
      [88.46, 21.56],
      [88.22, 21.6],
      [88.06, 21.68], // Sagar / Hooghly mouth
      [87.86, 21.74],
      [87.58, 21.63], // Digha coast
      [87.34, 21.68],
      [87.08, 21.84], // Odisha border
      [86.78, 22.0],
      [86.68, 22.25], // Jhargram SW
      [86.78, 22.58],
      [86.56, 22.84],
      [86.2, 22.92],
      [85.82, 23.08], // Purulia W tip
      [85.85, 23.42],
      [86.1, 23.64],
      [86.44, 23.68],
      [86.78, 23.82], // Asansol / Chittaranjan
      [86.95, 23.96],
      [87.22, 23.9],
      [87.46, 24.16], // Birbhum W
      [87.64, 24.5],
      [87.78, 24.82],
      [87.82, 25.25], // Malda W
      [87.75, 25.62],
      [87.88, 26.08],
      [88.01, 26.58],
      [88.04, 26.86],
      [88.01, 27.19],
    ],
  ],
};

// Accurate Lakshadweep & Andaman/Nicobar island dots for India exam map
const LAKSHADWEEP_ISLANDS: [number, number][] = [
  [72.64, 10.57],
  [72.78, 11.12],
  [72.92, 10.82],
  [72.19, 10.86],
  [73.03, 8.29], // Minicoy
  [73.63, 10.08],
];

const ANDAMAN_NICOBAR_ISLANDS: Array<{ coords: [number, number]; rx: number; ry: number; rot?: number }> = [
  { coords: [92.88, 13.28], rx: 2.2, ry: 5.5, rot: 10 }, // North Andaman
  { coords: [92.83, 12.62], rx: 2.6, ry: 6.5, rot: 10 }, // Middle Andaman
  { coords: [92.72, 11.88], rx: 2.4, ry: 6.0, rot: 12 }, // South Andaman
  { coords: [92.54, 10.74], rx: 2.0, ry: 3.4, rot: 5 }, // Little Andaman
  { coords: [92.78, 9.18], rx: 1.6, ry: 1.9 }, // Car Nicobar
  { coords: [93.42, 8.05], rx: 1.5, ry: 2.0 }, // Nancowry
  { coords: [93.83, 7.04], rx: 2.0, ry: 4.5, rot: -12 }, // Great Nicobar
];

// Very subtle faint state reference lines for authentic Indian exam map feel
const INDIA_STATE_HINTS: [number, number][][] = [
  // Rajasthan outline hint
  [[70.0, 27.0], [74.5, 29.8], [77.6, 27.0], [74.8, 24.4], [71.5, 24.5]],
  // Gujarat neck hint
  [[68.8, 23.0], [72.6, 24.4], [74.4, 22.0], [72.8, 20.4]],
  // Maharashtra-Karnataka hint
  [[73.5, 16.0], [77.0, 17.5], [80.0, 18.8]],
  // Andhra/Tamil Nadu hint
  [[77.2, 13.0], [80.2, 13.5]],
  // Kerala strip hint
  [[75.0, 12.6], [76.2, 11.4], [77.1, 10.2], [77.4, 8.3]],
  // West Bengal rough hint
  [[88.0, 27.0], [88.2, 24.8], [87.4, 22.0]],
  // NE Assam hint
  [[89.8, 26.5], [93.8, 27.2], [95.6, 27.5]],
];

function getWorldFeatures(): FeatureCollection<Geometry> {
  const topo = worldAtlas as unknown as Topology<{
    countries: GeometryCollection;
  }>;
  return feature(topo, topo.objects.countries) as FeatureCollection<Geometry>;
}

const WORLD_FEATURES = getWorldFeatures();

function getColorForStatus(status: MapMarkerItem['status'], kind: SymbolKind): string {
  if (status === 'correct') return '#15803D';
  if (status === 'incorrect') return '#DC2626';
  if (status === 'answer') return '#1D4ED8';
  // Neutral / guide ink
  if (kind === 'river' || kind === 'lake' || kind === 'sea' || kind === 'canal') return '#1D4ED8';
  return '#111827';
}

function buildWavySvgPath(pts: [number, number][], amp = 2.6, freq = 0.28): string {
  if (pts.length < 2) return '';
  const dense: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.5) continue;
    const steps = Math.max(2, Math.ceil(dist / 3.5));
    const nx = -dy / dist;
    const ny = dx / dist;
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const wave = Math.sin((i * 10 + t * dist) * freq) * amp;
      dense.push([x1 + dx * t + nx * wave, y1 + dy * t + ny * wave]);
    }
  }
  dense.push(pts[pts.length - 1]);
  return dense
    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
}

function samplePointsAlong(pts: [number, number][], spacing = 14): [number, number][] {
  const result: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const count = Math.max(1, Math.floor(dist / spacing));
    for (let s = 0; s <= count; s += 1) {
      if (i > 0 && s === 0) continue;
      const t = count === 0 ? 0.5 : s / count;
      result.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
    }
  }
  return result.length > 0 ? result : pts;
}

/** Deterministic anti-overlap label placement offsets */
function computeLabelOffsets(
  items: Array<{ id: string; x: number; y: number; text: string }>,
  width: number,
  height: number,
): Map<string, { lx: number; ly: number; anchor: 'start' | 'end' | 'middle' }> {
  const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
  const out = new Map<string, { lx: number; ly: number; anchor: 'start' | 'end' | 'middle' }>();

  const candidates: Array<{ dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }> = [
    { dx: 12, dy: -8, anchor: 'start' },
    { dx: -12, dy: -8, anchor: 'end' },
    { dx: 12, dy: 14, anchor: 'start' },
    { dx: -12, dy: 14, anchor: 'end' },
    { dx: 0, dy: -16, anchor: 'middle' },
    { dx: 0, dy: 20, anchor: 'middle' },
    { dx: 26, dy: -20, anchor: 'start' },
    { dx: -26, dy: -20, anchor: 'end' },
    { dx: 26, dy: 24, anchor: 'start' },
    { dx: -26, dy: 24, anchor: 'end' },
    { dx: 36, dy: 4, anchor: 'start' },
    { dx: -36, dy: 4, anchor: 'end' },
  ];

  for (const item of items) {
    const estW = Math.min(138, Math.max(54, item.text.length * 6.2));
    const estH = 16;

    let best = { lx: item.x + 12, ly: item.y - 8, anchor: 'start' as 'start' | 'end' | 'middle' };
    let bestScore = Infinity;

    for (const c of candidates) {
      let lx = item.x + c.dx;
      const ly = item.y + c.dy;
      const left = c.anchor === 'start' ? lx : c.anchor === 'end' ? lx - estW : lx - estW / 2;
      const right = left + estW;
      const top = ly - estH + 3;
      const bottom = ly + 3;

      let score = 0;
      if (left < 12) {
        if (c.anchor === 'start') {
          score += 500;
        } else {
          lx = 12 + (c.anchor === 'end' ? estW : estW / 2);
          score += 120;
        }
      }
      if (right > width - 12) score += 450;
      if (top < 24) score += 400;
      if (bottom > height - 24) score += 400;

      for (const box of placed) {
        const overlapX = Math.max(0, Math.min(right, box.x + box.w) - Math.max(left, box.x));
        const overlapY = Math.max(0, Math.min(bottom, box.y + box.h) - Math.max(top, box.y));
        if (overlapX > 0 && overlapY > 0) {
          score += overlapX * overlapY * 3 + 120;
        }
      }

      if (score < bestScore) {
        bestScore = score;
        best = { lx, ly, anchor: c.anchor };
      }
    }

    const finalLeft =
      best.anchor === 'start'
        ? best.lx
        : best.anchor === 'end'
          ? best.lx - estW
          : best.lx - estW / 2;
    placed.push({ x: finalLeft - 2, y: best.ly - estH + 1, w: estW + 4, h: estH + 4 });
    out.set(item.id, best);
  }

  return out;
}

export const ExamOutlineMap: React.FC<ExamOutlineMapProps> = ({
  mapType,
  interactive = false,
  onMapTap,
  pendingTap,
  markers = [],
  showGuideLines = true,
  showBaseLabels = true,
  compact = false,
  ariaLabel,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const patternPrefix = useMemo(() => `vp_map_${mapType}_${Math.random().toString(36).slice(2, 7)}`, [mapType]);

  // Configure projection fitted precisely into the printable exam frame
  const { projection, pathGen, primaryFeatures, neighborFeatures, europeFeatures } = useMemo(() => {
    const innerBox = {
      type: 'Polygon' as const,
      coordinates: [],
    };
    void innerBox;

    if (mapType === 'india') {
      const indiaFeat = WORLD_FEATURES.features.find((f) => String(f.id) === '356');
      const neighbors = WORLD_FEATURES.features.filter((f) => NEIGHBOR_IDS.has(String(f.id)));
      const fitObj: GeoPermissibleObjects = {
        type: 'MultiPoint',
        coordinates: [
          [67.2, 6.2],
          [97.8, 36.8],
        ],
      };
      const proj = geoMercator().fitExtent(
        [
          [PAD + 20, PAD + 14],
          [SVG_W - PAD - 16, SVG_H - PAD - 14],
        ],
        fitObj,
      );
      return {
        projection: proj,
        pathGen: geoPath(proj),
        primaryFeatures: indiaFeat ? [indiaFeat] : [],
        neighborFeatures: neighbors,
        europeFeatures: [],
      };
    }

    if (mapType === 'west_bengal') {
      const wbFeature = {
        type: 'Feature' as const,
        id: 'WB',
        properties: { name: 'West Bengal' },
        geometry: WEST_BENGAL_GEO,
      };
      const proj = geoMercator().fitExtent(
        [
          [PAD + 64, PAD + 22],
          [SVG_W - PAD - 64, SVG_H - PAD - 20],
        ],
        wbFeature,
      );
      return {
        projection: proj,
        pathGen: geoPath(proj),
        primaryFeatures: [wbFeature],
        neighborFeatures: [],
        europeFeatures: [],
      };
    }

    if (mapType === 'europe') {
      const fitObj: GeoPermissibleObjects = {
        type: 'MultiPoint',
        coordinates: [
          [-10.5, 35.0],
          [46.5, 60.5],
        ],
      };
      const proj = geoMercator().fitExtent(
        [
          [PAD + 8, PAD + 12],
          [SVG_W - PAD - 8, SVG_H - PAD - 12],
        ],
        fitObj,
      );
      return {
        projection: proj,
        pathGen: geoPath(proj),
        primaryFeatures: [],
        neighborFeatures: [],
        europeFeatures: WORLD_FEATURES.features,
      };
    }

    // World
    const proj = geoNaturalEarth1().fitExtent(
      [
        [PAD + 6, PAD + 18],
        [SVG_W - PAD - 6, SVG_H - PAD - 18],
      ],
      WORLD_FEATURES,
    );
    return {
      projection: proj,
      pathGen: geoPath(proj),
      primaryFeatures: WORLD_FEATURES.features,
      neighborFeatures: [],
      europeFeatures: [],
    };
  }, [mapType]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onMapTap || !svgRef.current) return;
    const svg = svgRef.current;
    const ctm = svg.getScreenCTM();
    if (!ctm || !projection.invert) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgPt = pt.matrixTransform(ctm.inverse());
    const coords = projection.invert([svgPt.x, svgPt.y]);
    if (!coords) return;
    onMapTap([coords[0], coords[1]]);
  };

  const tropicY = useMemo(() => {
    if (mapType === 'india') return projection([80, 23.44])?.[1] ?? null;
    if (mapType === 'west_bengal') return projection([88, 23.44])?.[1] ?? null;
    return null;
  }, [mapType, projection]);

  const worldLatLines = useMemo(() => {
    if (mapType !== 'world') return [];
    return [
      { lat: 23.44, label: 'Tropic of Cancer (23½°N)' },
      { lat: 0, label: 'Equator (0°)' },
      { lat: -23.44, label: 'Tropic of Capricorn (23½°S)' },
    ].map((line) => ({
      ...line,
      y: projection([0, line.lat])?.[1] ?? 0,
    }));
  }, [mapType, projection]);

  // Compute screen coordinates for pending tap
  const pendingScreen = pendingTap ? projection(pendingTap.coords) : null;

  // Compute label placements for all labeled markers
  const labelOffsets = useMemo(() => {
    const items = markers
      .filter((m) => m.showLabel !== false && (m.label || m.location.nameBn))
      .map((m) => {
        const pt = projection(m.location.coords) ?? [0, 0];
        const shortName = m.label || m.location.nameBn.split('(')[0].trim();
        return {
          id: m.id,
          x: pt[0],
          y: pt[1],
          text: m.number ? `${m.number}. ${shortName}` : shortName,
        };
      });
    return computeLabelOffsets(items, SVG_W, SVG_H);
  }, [markers, projection]);

  const renderSymbolGeometry = (
    loc: MapLocation,
    color: string,
    keyPrefix: string,
  ) => {
    const center = projection(loc.coords);
    if (!center) return null;
    const [cx, cy] = center;

    // Region / Plateau / Soil / Forest / Desert shaded oval
    if (
      loc.symbolKind === 'plateau' ||
      loc.symbolKind === 'soil' ||
      loc.symbolKind === 'forest' ||
      loc.symbolKind === 'desert' ||
      loc.symbolKind === 'region' ||
      (loc.symbolKind === 'sea' && loc.regionRadius)
    ) {
      let rx = 28;
      let ry = 18;
      if (loc.regionRadius) {
        const edgeX = projection([loc.coords[0] + loc.regionRadius[0], loc.coords[1]]);
        const edgeY = projection([loc.coords[0], loc.coords[1] + loc.regionRadius[1]]);
        if (edgeX) rx = Math.max(14, Math.abs(edgeX[0] - cx));
        if (edgeY) ry = Math.max(12, Math.abs(edgeY[1] - cy));
      }

      const patternId =
        loc.symbolKind === 'plateau'
          ? `url(#${patternPrefix}_hatch)`
          : loc.symbolKind === 'soil'
            ? `url(#${patternPrefix}_dots)`
            : loc.symbolKind === 'forest'
              ? `url(#${patternPrefix}_forest)`
              : loc.symbolKind === 'desert'
                ? `url(#${patternPrefix}_sand)`
                : loc.symbolKind === 'sea'
                  ? `url(#${patternPrefix}_wave)`
                  : `url(#${patternPrefix}_region)`;

      return (
        <g key={`${keyPrefix}_region`}>
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            fill={patternId}
            stroke={color}
            strokeWidth={1.6}
            strokeDasharray={loc.symbolKind === 'sea' ? '4 3' : '3 2'}
            fillOpacity={0.85}
          />
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={color} fillOpacity={0.09} stroke="none" />
          <circle cx={cx} cy={cy} r={2.8} fill={color} />
        </g>
      );
    }

    // River: wavy curved line + arrow
    if (loc.symbolKind === 'river') {
      const pathPts =
        loc.path && loc.path.length >= 2
          ? loc.path.map((c) => projection(c)).filter((p): p is [number, number] => Boolean(p))
          : [
              [cx - 24, cy - 12] as [number, number],
              [cx, cy] as [number, number],
              [cx + 24, cy + 12] as [number, number],
            ];
      const d = buildWavySvgPath(pathPts, 2.3, 0.25);
      const last = pathPts[pathPts.length - 1];
      const prev = pathPts[Math.max(0, pathPts.length - 2)];
      const angle = Math.atan2(last[1] - prev[1], last[0] - prev[0]) * (180 / Math.PI);
      return (
        <g key={`${keyPrefix}_river`}>
          <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
          <path d={d} fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" />
          <g transform={`translate(${last[0].toFixed(1)}, ${last[1].toFixed(1)}) rotate(${angle.toFixed(1)})`}>
            <polygon points="0,0 -7,-3.5 -7,3.5" fill={color} />
          </g>
          <circle cx={cx} cy={cy} r={2.6} fill={color} stroke="#FFFFFF" strokeWidth={1} />
        </g>
      );
    }

    // Mountain range: chain of crisp ▲▲▲ triangles
    if (loc.symbolKind === 'mountain') {
      const basePts =
        loc.path && loc.path.length >= 2
          ? loc.path.map((c) => projection(c)).filter((p): p is [number, number] => Boolean(p))
          : [
              [cx - 18, cy] as [number, number],
              [cx + 18, cy] as [number, number],
            ];
      const samples = samplePointsAlong(basePts, 16);
      return (
        <g key={`${keyPrefix}_mtn`}>
          {samples.map(([sx, sy], i) => (
            <polygon
              key={i}
              points={`${sx},${sy - 7.5} ${sx - 6},${sy + 3.5} ${sx + 6},${sy + 3.5}`}
              fill="#FFFFFF"
              stroke={color}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          ))}
        </g>
      );
    }

    // Single Peak: bold ▲ triangle
    if (loc.symbolKind === 'peak') {
      return (
        <g key={`${keyPrefix}_peak`}>
          <polygon
            points={`${cx},${cy - 10} ${cx - 8},${cy + 5} ${cx + 8},${cy + 5}`}
            fill={color}
            stroke="#FFFFFF"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <circle cx={cx} cy={cy + 0.5} r={1.6} fill="#FFFFFF" />
        </g>
      );
    }

    // Lake / Sea label dot
    if (loc.symbolKind === 'lake' || loc.symbolKind === 'sea') {
      return (
        <g key={`${keyPrefix}_water`}>
          <ellipse cx={cx} cy={cy} rx={10} ry={5.5} fill="#DBEAFE" stroke={color} strokeWidth={1.6} />
          <path
            d={`M${cx - 6},${cy - 1} q3,-2 6,0 t6,0 M${cx - 5},${cy + 2} q2.5,-1.5 5,0 t5,0`}
            fill="none"
            stroke={color}
            strokeWidth={1}
          />
        </g>
      );
    }

    // Canal
    if (loc.symbolKind === 'canal') {
      return (
        <g key={`${keyPrefix}_canal`}>
          <rect x={cx - 8} y={cy - 4} width={16} height={8} rx={2} fill="#FFFFFF" stroke={color} strokeWidth={1.6} />
          <line x1={cx - 5} y1={cy - 1.5} x2={cx + 5} y2={cy - 1.5} stroke={color} strokeWidth={1.2} />
          <line x1={cx - 5} y1={cy + 1.5} x2={cx + 5} y2={cy + 1.5} stroke={color} strokeWidth={1.2} />
        </g>
      );
    }

    // Port: anchor icon
    if (loc.symbolKind === 'port') {
      return (
        <g key={`${keyPrefix}_port`}>
          <circle cx={cx} cy={cy} r={8.5} fill="#FFFFFF" stroke={color} strokeWidth={1.6} />
          <circle cx={cx} cy={cy - 3.6} r={1.5} fill="none" stroke={color} strokeWidth={1.3} />
          <line x1={cx} y1={cy - 2} x2={cx} y2={cy + 4.5} stroke={color} strokeWidth={1.4} />
          <line x1={cx - 3.2} y1={cy - 0.5} x2={cx + 3.2} y2={cy - 0.5} stroke={color} strokeWidth={1.3} />
          <path
            d={`M${cx - 4.2},${cy + 1.8} Q${cx},${cy + 6.5} ${cx + 4.2},${cy + 1.8}`}
            fill="none"
            stroke={color}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        </g>
      );
    }

    // Historical site: diamond + center dot
    if (loc.symbolKind === 'historical') {
      return (
        <g key={`${keyPrefix}_hist`}>
          <polygon
            points={`${cx},${cy - 7.5} ${cx + 7.5},${cy} ${cx},${cy + 7.5} ${cx - 7.5},${cy}`}
            fill="#FFFFFF"
            stroke={color}
            strokeWidth={1.8}
          />
          <circle cx={cx} cy={cy} r={2.8} fill={color} />
        </g>
      );
    }

    // Default City / Industrial Center: clean black dot with white halo
    return (
      <g key={`${keyPrefix}_city`}>
        <circle cx={cx} cy={cy} r={6} fill="#FFFFFF" stroke={color} strokeWidth={1.6} />
        <circle cx={cx} cy={cy} r={3} fill={color} />
      </g>
    );
  };

  const renderPendingGlyph = (x: number, y: number, cat: SymbolCategory) => {
    const color = '#1D4ED8';
    if (cat === 'mountain') {
      return (
        <g className="pointer-events-none">
          <circle cx={x} cy={y} r={14} fill="#1D4ED8" fillOpacity={0.12} stroke={color} strokeDasharray="3 2" />
          <polygon points={`${x - 6},${y - 5} ${x - 11},${y + 4} ${x - 1},${y + 4}`} fill="#FFFFFF" stroke={color} strokeWidth={1.6} />
          <polygon points={`${x + 5},${y - 6} ${x},${y + 4} ${x + 10},${y + 4}`} fill={color} stroke="#FFFFFF" strokeWidth={1} />
        </g>
      );
    }
    if (cat === 'river') {
      return (
        <g className="pointer-events-none">
          <circle cx={x} cy={y} r={14} fill="#1D4ED8" fillOpacity={0.12} stroke={color} strokeDasharray="3 2" />
          <path
            d={`M${x - 11},${y} q3.5,-5 7,0 t7,0 t7,0`}
            fill="none"
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </g>
      );
    }
    if (cat === 'region') {
      return (
        <g className="pointer-events-none">
          <ellipse
            cx={x}
            cy={y}
            rx={18}
            ry={12}
            fill={`url(#${patternPrefix}_hatch_blue)`}
            stroke={color}
            strokeWidth={1.8}
            strokeDasharray="3 2"
          />
        </g>
      );
    }
    return (
      <g className="pointer-events-none">
        <circle cx={x} cy={y} r={12} fill="#1D4ED8" fillOpacity={0.14} stroke={color} strokeDasharray="3 2" />
        <circle cx={x} cy={y} r={4.5} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />
      </g>
    );
  };

  return (
    <div className="w-full bg-white border border-slate-300 rounded-xl shadow-sm overflow-hidden select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        role="img"
        aria-label={ariaLabel || `${mapType} outline map for exam pointing`}
        onClick={handleSvgClick}
        className={`block w-full h-auto bg-white ${
          interactive ? 'cursor-crosshair touch-manipulation' : ''
        } ${compact ? 'max-h-[300px]' : ''}`}
      >
        <defs>
          {/* Classic cartographic hatching & stipple patterns */}
          <pattern id={`${patternPrefix}_hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="#334155" strokeWidth="1.2" />
          </pattern>
          <pattern id={`${patternPrefix}_hatch_blue`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#1D4ED8" strokeWidth="1.3" />
          </pattern>
          <pattern id={`${patternPrefix}_region`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#475569" strokeWidth="1.1" />
          </pattern>
          <pattern id={`${patternPrefix}_dots`} width="7" height="7" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill="#334155" />
            <circle cx="5.5" cy="5.5" r="0.9" fill="#334155" />
          </pattern>
          <pattern id={`${patternPrefix}_sand`} width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="3" r="0.9" fill="#475569" />
            <circle cx="6" cy="1.5" r="0.8" fill="#475569" />
            <path d="M1,6.5 q2,-1.2 4,0" fill="none" stroke="#64748B" strokeWidth="0.7" />
          </pattern>
          <pattern id={`${patternPrefix}_forest`} width="10" height="10" patternUnits="userSpaceOnUse">
            <polygon points="5,1.5 2.5,6.5 7.5,6.5" fill="none" stroke="#15803D" strokeWidth="0.9" />
            <line x1="5" y1="6.5" x2="5" y2="8.5" stroke="#15803D" strokeWidth="0.9" />
          </pattern>
          <pattern id={`${patternPrefix}_wave`} width="12" height="8" patternUnits="userSpaceOnUse">
            <path d="M0,4 q3,-2 6,0 t6,0" fill="none" stroke="#2563EB" strokeWidth="0.8" />
          </pattern>
          <clipPath id={`${patternPrefix}_frame_clip`}>
            <rect x="10" y="10" width={SVG_W - 20} height={SVG_H - 20} />
          </clipPath>
        </defs>

        {/* Paper background */}
        <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="#FFFFFF" />

        {/* Clipped map region */}
        <g clipPath={`url(#${patternPrefix}_frame_clip)`}>
          {/* Faint ocean tint for Europe & World */}
          {(mapType === 'europe' || mapType === 'world') && (
            <rect x="10" y="10" width={SVG_W - 20} height={SVG_H - 20} fill="#F8FAFC" />
          )}

          {/* India neighboring countries (lighter dashed context) */}
          {mapType === 'india' &&
            neighborFeatures.map((f, idx) => (
              <path
                key={`nb_${idx}`}
                d={pathGen(f) || ''}
                fill="#F3F4F6"
                stroke="#9CA3AF"
                strokeWidth={0.8}
                strokeDasharray="3 2"
              />
            ))}

          {/* Europe countries */}
          {mapType === 'europe' &&
            europeFeatures.map((f, idx) => (
              <path
                key={`eu_${idx}`}
                d={pathGen(f) || ''}
                fill="#FFFFFF"
                stroke="#1F2937"
                strokeWidth={0.95}
              />
            ))}

          {/* Primary Landmasses (India, West Bengal, World) */}
          {mapType !== 'europe' &&
            primaryFeatures.map((f, idx) => (
              <path
                key={`pr_${idx}`}
                d={pathGen(f) || ''}
                fill="#FFFFFF"
                stroke="#111827"
                strokeWidth={mapType === 'world' ? 0.75 : 1.75}
                strokeLinejoin="round"
              />
            ))}

          {/* Faint dashed state outline hints inside India for authentic exam sheet */}
          {mapType === 'india' &&
            showGuideLines &&
            INDIA_STATE_HINTS.map((line, i) => {
              const pts = line
                .map((c) => projection(c))
                .filter((p): p is [number, number] => Boolean(p));
              if (pts.length < 2) return null;
              const d = pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
              return (
                <path
                  key={`hint_${i}`}
                  d={d}
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth={0.75}
                  strokeDasharray="2 3"
                />
              );
            })}

          {/* Lakshadweep & Andaman-Nicobar Islands on India map */}
          {mapType === 'india' && (
            <g>
              {LAKSHADWEEP_ISLANDS.map((c, i) => {
                const pt = projection(c);
                if (!pt) return null;
                return (
                  <circle
                    key={`lk_${i}`}
                    cx={pt[0]}
                    cy={pt[1]}
                    r={1.9}
                    fill="#FFFFFF"
                    stroke="#111827"
                    strokeWidth={1.1}
                  />
                );
              })}
              {ANDAMAN_NICOBAR_ISLANDS.map((isl, i) => {
                const pt = projection(isl.coords);
                if (!pt) return null;
                return (
                  <ellipse
                    key={`an_${i}`}
                    cx={pt[0]}
                    cy={pt[1]}
                    rx={isl.rx}
                    ry={isl.ry}
                    transform={`rotate(${isl.rot || 0} ${pt[0]} ${pt[1]})`}
                    fill="#FFFFFF"
                    stroke="#111827"
                    strokeWidth={1.2}
                  />
                );
              })}
            </g>
          )}

          {/* Tropic of Cancer dashed line on India & West Bengal */}
          {showGuideLines && tropicY !== null && (
            <g>
              <line
                x1={12}
                y1={tropicY}
                x2={SVG_W - 12}
                y2={tropicY}
                stroke="#94A3B8"
                strokeWidth={0.85}
                strokeDasharray="5 4"
              />
              <text
                x={SVG_W - 18}
                y={tropicY - 4}
                textAnchor="end"
                fontSize="8.5"
                fontStyle="italic"
                fill="#64748B"
              >
                কর্কটক্রান্তি রেখা (23½°N)
              </text>
            </g>
          )}

          {/* World Equator & Tropics */}
          {showGuideLines &&
            mapType === 'world' &&
            worldLatLines.map((line, i) => (
              <g key={`lat_${i}`}>
                <line
                  x1={12}
                  y1={line.y}
                  x2={SVG_W - 12}
                  y2={line.y}
                  stroke={line.lat === 0 ? '#64748B' : '#94A3B8'}
                  strokeWidth={line.lat === 0 ? 1 : 0.75}
                  strokeDasharray={line.lat === 0 ? '6 3' : '4 4'}
                />
                <text x={18} y={line.y - 3} fontSize="8" fontStyle="italic" fill="#64748B">
                  {line.label}
                </text>
              </g>
            ))}

          {/* Base reference labels for authentic printable exam maps */}
          {showBaseLabels && mapType === 'india' && (
            <g className="pointer-events-none" fill="#6B7280" fontStyle="italic" fontSize="9.5">
              {(() => {
                const ar = projection([68.4, 15.2]);
                const bob = projection([88.5, 14.8]);
                const io = projection([79.0, 6.9]);
                const lk = projection([69.5, 10.1]);
                const an = projection([94.6, 10.6]);
                const bd = projection([90.3, 23.7]);
                const np = projection([83.8, 28.5]);
                const sl = projection([81.0, 7.6]);
                return (
                  <>
                    {ar && <text x={ar[0]} y={ar[1]} textAnchor="middle">আরব সাগর</text>}
                    {bob && <text x={bob[0]} y={bob[1]} textAnchor="middle">বঙ্গোপসাগর</text>}
                    {io && <text x={io[0]} y={io[1]} textAnchor="middle" fontSize="9">ভারত মহাসাগর</text>}
                    {lk && <text x={lk[0]} y={lk[1]} textAnchor="middle" fontSize="7.5">লাক্ষাদ্বীপ</text>}
                    {an && (
                      <text x={an[0]} y={an[1]} textAnchor="start" fontSize="7.3">
                        আন্দামান ও নিকোবর
                      </text>
                    )}
                    {bd && <text x={bd[0]} y={bd[1]} textAnchor="middle" fontSize="8">বাংলাদেশ</text>}
                    {np && <text x={np[0]} y={np[1]} textAnchor="middle" fontSize="8">নেপাল</text>}
                    {sl && <text x={sl[0]} y={sl[1]} textAnchor="start" fontSize="7.5">শ্রীলঙ্কা</text>}
                  </>
                );
              })()}
            </g>
          )}

          {showBaseLabels && mapType === 'west_bengal' && (
            <g className="pointer-events-none" fill="#64748B" fontStyle="italic" fontSize="9.5">
              {(() => {
                const bd = projection([89.55, 24.35]);
                const jh = projection([85.95, 23.95]);
                const br = projection([86.85, 25.45]);
                const od = projection([86.4, 21.65]);
                const bob = projection([88.35, 21.22]);
                const np = projection([87.62, 27.05]);
                const bt = projection([89.45, 27.15]);
                const sk = projection([88.45, 27.32]);
                return (
                  <>
                    {bd && <text x={bd[0]} y={bd[1]} textAnchor="middle">বাংলাদেশ</text>}
                    {jh && <text x={jh[0]} y={jh[1]} textAnchor="middle">ঝাড়খণ্ড</text>}
                    {br && <text x={br[0]} y={br[1]} textAnchor="middle">বিহার</text>}
                    {od && <text x={od[0]} y={od[1]} textAnchor="middle">ওড়িশা</text>}
                    {bob && <text x={bob[0]} y={bob[1]} textAnchor="middle">বঙ্গোপসাগর</text>}
                    {np && <text x={np[0]} y={np[1]} textAnchor="middle" fontSize="8.5">নেপাল</text>}
                    {bt && <text x={bt[0]} y={bt[1]} textAnchor="middle" fontSize="8.5">ভুটান</text>}
                    {sk && <text x={sk[0]} y={sk[1]} textAnchor="middle" fontSize="8">সিকিম</text>}
                  </>
                );
              })()}
            </g>
          )}

          {/* Render wrong-tap dashed guide lines FIRST so symbols sit cleanly above */}
          {markers.map((m) => {
            if (m.status !== 'incorrect' || !m.userCoords) return null;
            const userPt = projection(m.userCoords);
            const rightPt = projection(m.location.coords);
            if (!userPt || !rightPt) return null;
            return (
              <g key={`guide_${m.id}`}>
                <line
                  x1={userPt[0]}
                  y1={userPt[1]}
                  x2={rightPt[0]}
                  y2={rightPt[1]}
                  stroke="#DC2626"
                  strokeWidth={1.3}
                  strokeDasharray="4 3"
                  opacity={0.75}
                />
                {/* Cross mark at student's wrong tap */}
                <g transform={`translate(${userPt[0].toFixed(1)}, ${userPt[1].toFixed(1)})`}>
                  <circle r={6.5} fill="#FEE2E2" stroke="#DC2626" strokeWidth={1.4} />
                  <line x1={-3} y1={-3} x2={3} y2={3} stroke="#DC2626" strokeWidth={1.6} />
                  <line x1={3} y1={-3} x2={-3} y2={3} stroke="#DC2626" strokeWidth={1.6} />
                </g>
              </g>
            );
          })}

          {/* Render all solution / practice / answer-map symbols */}
          {markers.map((m) => {
            const color = getColorForStatus(m.status, m.location.symbolKind);
            return renderSymbolGeometry(m.location, color, m.id);
          })}

          {/* Render numbered badges on top for Combined 10-Marks Answer Map */}
          {markers.map((m) => {
            if (!m.number) return null;
            const pt = projection(m.location.coords);
            if (!pt) return null;
            const bg =
              m.status === 'correct'
                ? '#15803D'
                : m.status === 'incorrect'
                  ? '#DC2626'
                  : '#111827';
            return (
              <g key={`num_${m.id}`} transform={`translate(${pt[0].toFixed(1)}, ${(pt[1] - 11).toFixed(1)})`}>
                <circle r={7.5} fill={bg} stroke="#FFFFFF" strokeWidth={1.3} />
                <text
                  textAnchor="middle"
                  dy="3"
                  fontSize="8.5"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  {m.number}
                </text>
              </g>
            );
          })}

          {/* Render clean leader lines & crisp text labels */}
          {markers.map((m) => {
            if (m.showLabel === false) return null;
            const pt = projection(m.location.coords);
            const off = labelOffsets.get(m.id);
            if (!pt || !off) return null;
            const shortName = m.label || m.location.nameBn.split('(')[0].trim();
            const text = m.number ? `${m.number}. ${shortName}` : shortName;
            const color =
              m.status === 'correct'
                ? '#14532D'
                : m.status === 'incorrect'
                  ? '#991B1B'
                  : m.status === 'answer'
                    ? '#1E3A8A'
                    : '#0F172A';
            return (
              <g key={`lbl_${m.id}`} className="pointer-events-none">
                <line
                  x1={pt[0]}
                  y1={pt[1]}
                  x2={off.lx}
                  y2={off.ly - 3}
                  stroke={color}
                  strokeWidth={0.75}
                  opacity={0.7}
                />
                <text
                  x={off.lx}
                  y={off.ly}
                  textAnchor={off.anchor}
                  fontSize="9.5"
                  fontWeight="600"
                  stroke="#FFFFFF"
                  strokeWidth={3.2}
                  strokeLinejoin="round"
                  paintOrder="stroke"
                  fill={color}
                >
                  {text}
                </text>
              </g>
            );
          })}

          {/* Active pending student tap */}
          {pendingScreen && pendingTap && (
            renderPendingGlyph(pendingScreen[0], pendingScreen[1], pendingTap.symbolCategory)
          )}
        </g>

        {/* Double-line classic school exam sheet border frame */}
        <rect
          x="6"
          y="6"
          width={SVG_W - 12}
          height={SVG_H - 12}
          fill="none"
          stroke="#111827"
          strokeWidth={1.6}
        />
        <rect
          x="10"
          y="10"
          width={SVG_W - 20}
          height={SVG_H - 20}
          fill="none"
          stroke="#374151"
          strokeWidth={0.8}
        />

        {/* North Arrow (Top Right) */}
        <g transform={`translate(${SVG_W - 34}, 38)`} className="pointer-events-none">
          <circle cx={0} cy={0} r={14} fill="#FFFFFF" fillOpacity={0.9} stroke="#374151" strokeWidth={0.8} />
          <polygon points="0,-10 -3.5,2 0,-0.5 3.5,2" fill="#111827" />
          <line x1={0} y1={-0.5} x2={0} y2={8} stroke="#111827" strokeWidth={1} />
          <text x={0} y={-11} textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#111827">
            N
          </text>
        </g>

        {/* Classic Exam Map Scale Bar (Bottom Left) */}
        {!compact && (
          <g transform={`translate(22, ${SVG_H - 24})`} className="pointer-events-none">
            <rect x={-4} y={-12} width={88} height={18} fill="#FFFFFF" fillOpacity={0.88} />
            <rect x={0} y={-2} width={30} height={4} fill="#111827" stroke="#111827" strokeWidth={0.7} />
            <rect x={30} y={-2} width={30} height={4} fill="#FFFFFF" stroke="#111827" strokeWidth={0.7} />
            <text x={0} y={-4} fontSize="7" fill="#374151">0</text>
            <text x={30} y={-4} textAnchor="middle" fontSize="7" fill="#374151">
              {mapType === 'west_bengal' ? '75 km' : mapType === 'europe' ? '500 km' : mapType === 'world' ? '2500 km' : '400 km'}
            </text>
            <text x={60} y={-4} textAnchor="middle" fontSize="7" fill="#374151">
              {mapType === 'west_bengal' ? '150' : mapType === 'europe' ? '1000' : mapType === 'world' ? '5000' : '800'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
