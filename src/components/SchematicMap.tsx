import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Crosshair,
  Flag,
  Home,
  Layers,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type {
  ComputedSafeRoute,
  GeoPoint,
  MapPlace,
  MapVisualStyle,
  NavigationCameraMode,
  NavigationGuidanceMode,
  RoadIntersection,
  RoadSegment,
  UserStartingLocation,
} from '../types/emergencyMap';
import type { PublicPendingReportMapPin } from '../types/hazardReport';
import { projectSchematicPercentToGeoPoint } from '../utils/hazardReportLogic';
import {
  clampPan,
  clampZoom,
  normalizeCompassBearing,
} from '../utils/mapLogic';

interface SchematicMapProps {
  places: MapPlace[];
  intersections: RoadIntersection[];
  roads: RoadSegment[];
  selectedPlaceId: string | null;
  onSelectPlace: (place: MapPlace) => void;
  userLocation: UserStartingLocation | null;
  activeRoute: ComputedSafeRoute | null;
  secondaryRoute: ComputedSafeRoute | null;
  extraBlockedRoadIds: string[];
  activeNavigationPosition?: GeoPoint | null;
  navigationMode?: NavigationGuidanceMode | null;
  isNavigating?: boolean;
  navigationHeadingDeg?: number;
  navigationCameraMode?: NavigationCameraMode;
  traveledPath?: GeoPoint[];
  remainingPath?: GeoPoint[];
  zoom: number;
  panX: number;
  panY: number;
  bearing: number;
  mapStyle: MapVisualStyle;
  hasGoogleMapsKey: boolean;
  onZoomChange: (nextZoom: number) => void;
  onPanChange: (x: number, y: number) => void;
  onBearingChange: (nextBearing: number) => void;
  onRecenter: () => void;
  onToggleMapStyle: () => void;
  onUserPanAway?: () => void;
  focusedAlertZone?: {
    point: GeoPoint;
    radiusPercent: number;
    severity: 'high' | 'medium' | 'low';
    label: string;
  } | null;
  pendingReportPins?: PublicPendingReportMapPin[];
  selectedPendingReportId?: string | null;
  onSelectPendingReport?: (pin: PublicPendingReportMapPin) => void;
  pinPickerMode?: boolean;
  draftPinLocation?: GeoPoint | null;
  onMapPickLocation?: (point: GeoPoint) => void;
  previewOnly?: boolean;
}

function getMarkerShortLabel(place: MapPlace): string {
  if (place.category === 'shelters') {
    return place.status === 'open' && place.availableBeds > 0
      ? `${place.name} · ${place.availableBeds} beds`
      : `${place.name} · Full`;
  }
  if (place.category === 'hazards') {
    return place.confirmationStatus === 'confirmed'
      ? `${place.name} · Blocked`
      : `${place.name} · Check`;
  }
  return `${place.name} · Safe`;
}

function getMobileCompactLabel(place: MapPlace): string {
  if (place.category === 'shelters') {
    const shortName = place.name.split(' ')[0];
    return place.status === 'open' && place.availableBeds > 0
      ? `${shortName} (${place.availableBeds})`
      : `${shortName} · Full`;
  }
  if (place.category === 'hazards') {
    return place.name.replace(' Underpass', '').replace(' South', ' S');
  }
  return place.name.replace(' Sports Ground', '').replace(' Dry Plaza', '');
}

function pointsToSvgString(pts: GeoPoint[]): string {
  return pts.map((p) => `${(p.x * 10).toFixed(1)},${(p.y * 10).toFixed(1)}`).join(' ');
}

export function SchematicMap({
  places,
  intersections,
  roads,
  selectedPlaceId,
  onSelectPlace,
  userLocation,
  activeRoute,
  secondaryRoute,
  extraBlockedRoadIds,
  activeNavigationPosition = null,
  navigationMode = null,
  isNavigating = false,
  navigationHeadingDeg = 0,
  navigationCameraMode = 'follow_heading',
  traveledPath = [],
  remainingPath = [],
  zoom,
  panX,
  panY,
  bearing,
  mapStyle,
  hasGoogleMapsKey,
  onZoomChange,
  onPanChange,
  onBearingChange,
  onRecenter,
  onToggleMapStyle,
  onUserPanAway,
  focusedAlertZone = null,
  pendingReportPins = [],
  selectedPendingReportId = null,
  onSelectPendingReport,
  pinPickerMode = false,
  draftPinLocation = null,
  onMapPickLocation,
  previewOnly = false,
}: SchematicMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 960, height: 720 });

  const dragState = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    originPanX: number;
    originPanY: number;
    hasMoved: boolean;
  }>({
    active: false,
    startClientX: 0,
    startClientY: 0,
    originPanX: 0,
    originPanY: 0,
    hasMoved: false,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [guideOpenMobile, setGuideOpenMobile] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isSatellite = mapStyle === 'satellite';
  const nodeMap = new Map(intersections.map((n) => [n.id, n]));

  // Compute exact Google Maps-style Follow Camera transform when actively navigating
  let effectiveZoom = zoom;
  let effectiveBearing = bearing;
  let effectivePanX = panX;
  let effectivePanY = panY;

  if (
    isNavigating &&
    activeNavigationPosition &&
    (navigationCameraMode === 'follow_heading' || navigationCameraMode === 'follow_north')
  ) {
    const isNarrow = containerSize.width < 640;
    effectiveZoom = isNarrow ? 1.55 : 1.48;
    effectiveBearing =
      navigationCameraMode === 'follow_heading' ? navigationHeadingDeg : 0;

    const dx = (activeNavigationPosition.x / 100 - 0.5) * containerSize.width;
    const dy = (activeNavigationPosition.y / 100 - 0.5) * containerSize.height;
    const rad = (-effectiveBearing * Math.PI) / 180;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    // Offset slightly below center (+10% height) so user sees MORE road ahead (Google Maps look-ahead)
    const lookAheadY = containerSize.height * 0.1;
    effectivePanX = -rx * effectiveZoom;
    effectivePanY = lookAheadY - ry * effectiveZoom;
  } else if (isNavigating && navigationCameraMode === 'overview') {
    effectiveZoom = 1.0;
    effectiveBearing = 0;
    effectivePanX = 0;
    effectivePanY = 0;
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[data-map-overlay="true"]')) {
      return;
    }
    dragState.current = {
      active: true,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originPanX: effectivePanX,
      originPanY: effectivePanY,
      hasMoved: false,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startClientX;
    const dy = e.clientY - dragState.current.startClientY;
    if (!dragState.current.hasMoved && Math.hypot(dx, dy) > 6) {
      dragState.current.hasMoved = true;
      if (isNavigating && onUserPanAway) {
        onUserPanAway();
      }
    }
    onPanChange(
      clampPan(dragState.current.originPanX + dx, effectiveZoom),
      clampPan(dragState.current.originPanY + dy, effectiveZoom)
    );
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const wasTap = dragState.current.active && !dragState.current.hasMoved;
    dragState.current.active = false;
    setIsDragging(false);

    if (wasTap && pinPickerMode && onMapPickLocation && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const cx = e.clientX - rect.left - rect.width / 2;
        const cy = e.clientY - rect.top - rect.height / 2;
        const tx = cx - effectivePanX;
        const ty = cy - effectivePanY;
        const sx = tx / effectiveZoom;
        const sy = ty / effectiveZoom;
        const rad = (effectiveBearing * Math.PI) / 180;
        const ux = sx * Math.cos(rad) - sy * Math.sin(rad);
        const uy = sx * Math.sin(rad) + sy * Math.cos(rad);
        const xPercent = ((ux + rect.width / 2) / rect.width) * 100;
        const yPercent = ((uy + rect.height / 2) / rect.height) * 100;
        onMapPickLocation(projectSchematicPercentToGeoPoint(xPercent, yPercent));
      }
    }
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (isNavigating && onUserPanAway) {
      onUserPanAway();
    }
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    onZoomChange(clampZoom(effectiveZoom + delta));
  };

  const handleCompassClick = () => {
    if (bearing === 0) {
      onBearingChange(normalizeCompassBearing(bearing + 25));
    } else {
      onBearingChange(0);
    }
  };

  const destinationShelterId = activeRoute?.destinationShelter.id ?? null;

  return (
    <div
      ref={containerRef}
      data-testid="schematic-map-surface"
      data-map-style={mapStyle}
      data-zoom={effectiveZoom.toFixed(2)}
      data-bearing={Math.round(effectiveBearing)}
      data-navigating={isNavigating ? 'true' : 'false'}
      data-pin-picker={pinPickerMode ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragState.current.active = false;
        setIsDragging(false);
      }}
      onWheel={handleWheel}
      className={`relative w-full h-full overflow-hidden select-none touch-none ${
        isSatellite ? 'bg-[#1a2923]' : 'bg-[#eaf0f6]'
      } ${pinPickerMode ? 'cursor-crosshair' : isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
    >
      {/* Pannable, zoomable, heading-up rotatable map world */}
      <div
        className={`absolute inset-0 w-full h-full origin-center ${
          isDragging
            ? 'transition-none'
            : isNavigating
              ? 'transition-transform duration-300 ease-out'
              : 'transition-transform duration-150 ease-out'
        }`}
        style={{
          transform: `translate(${effectivePanX}px, ${effectivePanY}px) scale(${effectiveZoom}) rotate(${-effectiveBearing}deg)`,
        }}
      >
        {/* Sample neighborhood SVG geography & road network */}
        <svg
          aria-label="Sample neighborhood emergency road network map"
          className="w-full h-full"
          preserveAspectRatio="none"
          viewBox="0 0 1000 1000"
        >
          {/* Base ground */}
          <rect
            x="-400"
            y="-400"
            width="1800"
            height="1800"
            fill={isSatellite ? '#20322b' : '#eaf0f6'}
          />

          {/* Subtle city blocks */}
          {isSatellite ? (
            <g opacity="0.65">
              <rect x="40" y="60" width="280" height="290" rx="18" fill="#2a3f36" />
              <rect x="375" y="230" width="120" height="145" rx="12" fill="#2f453b" />
              <rect x="550" y="230" width="160" height="145" rx="12" fill="#283c34" />
              <rect x="770" y="230" width="180" height="280" rx="16" fill="#263b32" />
              <rect x="55" y="425" width="265" height="260" rx="16" fill="#2b3f37" />
              <rect x="375" y="575" width="120" height="120" rx="12" fill="#32463d" />
              <rect x="550" y="575" width="160" height="120" rx="12" fill="#2b4037" />
            </g>
          ) : (
            <g>
              <rect x="375" y="230" width="120" height="145" rx="14" fill="#dde5ee" />
              <rect x="550" y="230" width="160" height="145" rx="14" fill="#dde5ee" />
              <rect x="770" y="230" width="180" height="275" rx="16" fill="#dde5ee" />
              <rect x="375" y="575" width="120" height="120" rx="14" fill="#dde5ee" />
              <rect x="550" y="575" width="160" height="120" rx="14" fill="#dde5ee" />
            </g>
          )}

          {/* Elevated Safe Green High-Ground Parks */}
          <rect
            x="65"
            y="105"
            width="230"
            height="195"
            rx="24"
            fill={isSatellite ? '#1c4d36' : '#d1fae5'}
            stroke={isSatellite ? '#34d399' : '#86efac'}
            strokeWidth="2.5"
          />
          <rect
            x="765"
            y="85"
            width="175"
            height="155"
            rx="24"
            fill={isSatellite ? '#1c4d36' : '#d1fae5'}
            stroke={isSatellite ? '#34d399' : '#86efac'}
            strokeWidth="2.5"
          />
          <rect
            x="535"
            y="345"
            width="95"
            height="72"
            rx="16"
            fill={isSatellite ? '#20553c' : '#d1fae5'}
            stroke={isSatellite ? '#34d399' : '#86efac'}
            strokeWidth="1.5"
          />

          {/* Southern Drainage Canal / River */}
          <path
            d="M -200 815 Q 240 775 500 830 T 1200 790 L 1200 865 Q 500 910 240 850 T -200 885 Z"
            fill={isSatellite ? '#163b59' : '#bae6fd'}
          />

          {/* Sample road network edges */}
          {roads.map((road) => {
            const from = nodeMap.get(road.fromNodeId);
            const to = nodeMap.get(road.toNodeId);
            if (!from || !to) return null;

            const x1 = from.location.x * 10;
            const y1 = from.location.y * 10;
            const x2 = to.location.x * 10;
            const y2 = to.location.y * 10;

            const isDynamicBlockage = extraBlockedRoadIds.includes(road.id);
            const isConfirmedHazard =
              isDynamicBlockage ||
              road.hazardId === 'hazard-market-flood' ||
              road.hazardId === 'hazard-bypass-tree';
            const isUnconfirmedHazard =
              !isConfirmedHazard &&
              (road.hazardId === 'hazard-station-rising' ||
                road.hazardId === 'hazard-canal-bridge');

            return (
              <g key={road.id}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    isSatellite
                      ? road.isArterial
                        ? '#4c6270'
                        : '#3b4f5c'
                      : road.isArterial
                        ? '#c3d0de'
                        : '#d1dce8'
                  }
                  strokeWidth={road.isArterial ? 26 : 18}
                  strokeLinecap="round"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    isSatellite
                      ? road.isArterial
                        ? '#8da4b5'
                        : '#677e8d'
                      : '#ffffff'
                  }
                  strokeWidth={road.isArterial ? 18 : 12}
                  strokeLinecap="round"
                />
                {isConfirmedHazard && (
                  <>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#fee2e2"
                      strokeOpacity={isSatellite ? 0.85 : 0.95}
                      strokeWidth={22}
                      strokeLinecap="round"
                    />
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#c81e1e"
                      strokeWidth={6}
                      strokeDasharray="14 10"
                      strokeLinecap="round"
                    />
                  </>
                )}
                {isUnconfirmedHazard && (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#d97706"
                    strokeWidth={6}
                    strokeDasharray="10 10"
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}

          {/* Secondary / Alternate Safe Route Preview (dashed) */}
          {!isNavigating && secondaryRoute && secondaryRoute.nodeIds.length >= 2 && (
            <polyline
              data-testid="secondary-route-polyline"
              fill="none"
              stroke={isSatellite ? '#6ee7b7' : '#0d7a5f'}
              strokeOpacity="0.45"
              strokeWidth="12"
              strokeDasharray="16 12"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={secondaryRoute.nodeIds
                .map((id) => {
                  const n = nodeMap.get(id);
                  return n ? `${n.location.x * 10},${n.location.y * 10}` : '';
                })
                .filter(Boolean)
                .join(' ')}
            />
          )}

          {/* Active Safe Route: During navigation, splits into Traveled (gray) + Remaining (glowing Google Maps corridor) */}
          {activeRoute && activeRoute.nodeIds.length >= 2 && (
            <g data-testid="active-route-polyline">
              {isNavigating && traveledPath.length >= 2 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.8"
                    strokeWidth="20"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pointsToSvgString(traveledPath)}
                  />
                  <polyline
                    data-testid="traveled-route-polyline"
                    fill="none"
                    stroke={isSatellite ? '#64748b' : '#94a3b8'}
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pointsToSvgString(traveledPath)}
                  />
                </>
              )}

              {(() => {
                const routePointsStr =
                  isNavigating && remainingPath.length >= 2
                    ? pointsToSvgString(remainingPath)
                    : activeRoute.nodeIds
                        .map((id) => {
                          const n = nodeMap.get(id);
                          return n ? `${n.location.x * 10},${n.location.y * 10}` : '';
                        })
                        .filter(Boolean)
                        .join(' ');

                if (!routePointsStr) return null;

                return (
                  <>
                    <polyline
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={isNavigating ? '26' : '22'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={routePointsStr}
                    />
                    <polyline
                      data-testid="remaining-route-polyline"
                      fill="none"
                      stroke={isNavigating ? '#1d4ed8' : isSatellite ? '#34d399' : '#0d7a5f'}
                      strokeWidth={isNavigating ? '16' : '13'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={
                        !isNavigating && activeRoute.isAlternate ? '18 10' : undefined
                      }
                      points={routePointsStr}
                    />
                    {isNavigating && (
                      <polyline
                        fill="none"
                        stroke="#93c5fd"
                        strokeOpacity="0.85"
                        strokeWidth="5"
                        strokeDasharray="10 22"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={routePointsStr}
                      />
                    )}
                  </>
                );
              })()}
            </g>
          )}

          {/* Road intersections (network nodes) */}
          {intersections.map((node) => {
            const isRouteTurnNode =
              isNavigating && activeRoute?.nodeIds.includes(node.id);
            return (
              <circle
                key={node.id}
                cx={node.location.x * 10}
                cy={node.location.y * 10}
                r={isRouteTurnNode ? 7.5 : 5.5}
                fill={
                  isRouteTurnNode
                    ? '#ffffff'
                    : isSatellite
                      ? '#dce8f0'
                      : '#94a3b8'
                }
                stroke={
                  isRouteTurnNode
                    ? '#1d4ed8'
                    : isSatellite
                      ? '#0f2438'
                      : '#ffffff'
                }
                strokeWidth={isRouteTurnNode ? '3.5' : '2'}
              />
            );
          })}

          {/* Focused Emergency Alert Affected Area Ring */}
          {focusedAlertZone && (
            <g data-testid="alert-affected-zone-overlay">
              <circle
                cx={focusedAlertZone.point.x * 10}
                cy={focusedAlertZone.point.y * 10}
                r={focusedAlertZone.radiusPercent * 10}
                fill={
                  focusedAlertZone.severity === 'high'
                    ? '#c81e1e'
                    : focusedAlertZone.severity === 'medium'
                      ? '#d97706'
                      : '#1d4ed8'
                }
                fillOpacity="0.16"
                stroke={
                  focusedAlertZone.severity === 'high'
                    ? '#c81e1e'
                    : focusedAlertZone.severity === 'medium'
                      ? '#b45309'
                      : '#1d4ed8'
                }
                strokeWidth="4"
                strokeDasharray="12 8"
              />
            </g>
          )}

          {/* Clear road name labels */}
          <g
            fontFamily="Public Sans, sans-serif"
            fontSize="15"
            fontWeight="700"
            fill={isSatellite ? '#e2e8f0' : '#475569'}
          >
            <text x="536" y="280">North Main Rd</text>
            <text x="366" y="302">Bypass Ave</text>
            <text x="758" y="458">Station Rd</text>
            <text x="415" y="704">Canal Rd</text>
            <text
              x="546"
              y="524"
              fill={isSatellite ? '#fecaca' : '#881313'}
            >
              Market Road
            </text>
          </g>
        </svg>

        {/* Google Maps Directional Navigation Arrow Puck */}
        {activeNavigationPosition ? (
          <div
            data-testid="active-navigation-marker"
            data-pos-x={activeNavigationPosition.x.toFixed(1)}
            data-pos-y={activeNavigationPosition.y.toFixed(1)}
            data-heading={Math.round(navigationHeadingDeg)}
            className="absolute z-40 flex flex-col items-center pointer-events-none transition-[left,top] duration-200 ease-linear"
            style={{
              left: `${activeNavigationPosition.x}%`,
              top: `${activeNavigationPosition.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <div
              className="relative w-16 h-16 flex items-center justify-center transition-transform duration-300 ease-out"
              style={{ transform: `rotate(${navigationHeadingDeg}deg)` }}
            >
              {/* Soft directional GPS heading cone */}
              <svg
                viewBox="0 0 80 80"
                className="absolute inset-0 w-16 h-16 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="navConeGrad" x1="0" y1="1" x2="0" y2="0">
                    <stop
                      offset="0%"
                      stopColor={navigationMode === 'simulated_demo' ? '#f59e0b' : '#2563eb'}
                      stopOpacity="0.42"
                    />
                    <stop
                      offset="100%"
                      stopColor={navigationMode === 'simulated_demo' ? '#f59e0b' : '#2563eb'}
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>
                <path d="M40 40 L16 2 A36 36 0 0 1 64 2 Z" fill="url(#navConeGrad)" />
              </svg>

              {/* Outer pulse halo */}
              <span
                className={`location-pulse-ring absolute w-11 h-11 rounded-full ${
                  navigationMode === 'simulated_demo'
                    ? 'bg-[#f59e0b]/45'
                    : 'bg-[#3b82f6]/45'
                }`}
              />

              {/* Crisp white Google Maps navigation puck with directional chevron */}
              <div className="relative w-10 h-10 rounded-full bg-white shadow-lg border-2 border-[#0f2438]/15 flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  className="w-6 h-6"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2.5 L20.5 20.5 L12 16.5 L3.5 20.5 Z"
                    fill={navigationMode === 'simulated_demo' ? '#d97706' : '#1d4ed8'}
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Counter-rotated readable tag */}
            <span
              style={{ transform: `rotate(${effectiveBearing}deg)` }}
              className={`-mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-md whitespace-nowrap ${
                navigationMode === 'simulated_demo'
                  ? 'bg-[#78350f] text-[#fef3c7]'
                  : 'bg-[#0f2438] text-white'
              }`}
            >
              {navigationMode === 'simulated_demo' ? 'Demo' : 'You'}
            </span>
          </div>
        ) : (
          userLocation && (
            <div
              data-testid="user-location-marker"
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center pointer-events-none"
              style={{
                left: `${userLocation.location.x}%`,
                top: `${userLocation.location.y}%`,
                transform: `translate(-50%, -50%) rotate(${effectiveBearing}deg)`,
              }}
            >
              <div className="relative flex items-center justify-center">
                <span className="location-pulse-ring absolute w-10 h-10 rounded-full bg-[#3b82f6]/65" />
                <span className="w-4 h-4 rounded-full bg-[#1d4ed8] border-2 border-white shadow-md" />
              </div>
              <span className="mt-1 px-2.5 py-0.5 rounded-lg bg-[#0f2438] text-white text-[11px] font-bold shadow-sm whitespace-nowrap">
                {userLocation.source === 'gps' ? 'You are here' : `Start: ${userLocation.label}`}
              </span>
            </div>
          )
        )}

        {/* Tappable Place Markers (or compact non-interactive pins in previewOnly mode) */}
        <div className="absolute inset-0 pointer-events-none">
          {previewOnly
            ? places.map((place) => {
                const isFullShelter =
                  place.category === 'shelters' &&
                  (place.status === 'full' || place.availableBeds === 0);
                const isConfirmedHazard =
                  place.category === 'hazards' && place.confirmationStatus === 'confirmed';

                const dotClasses =
                  place.category === 'shelters'
                    ? isFullShelter
                      ? 'bg-[#64748b] border-white text-white'
                      : 'bg-[#0d7a5f] border-white text-white'
                    : place.category === 'hazards'
                      ? isConfirmedHazard
                        ? 'bg-[#c81e1e] border-white text-white'
                        : 'bg-[#d97706] border-white text-white'
                      : 'bg-[#15803d] border-white text-white';

                return (
                  <div
                    key={place.id}
                    style={{
                      left: `${place.location.x}%`,
                      top: `${place.location.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute w-7 h-7 rounded-full border-2 shadow-sm flex items-center justify-center ${dotClasses}`}
                  >
                    {place.category === 'shelters' ? (
                      <Home className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : place.category === 'hazards' ? (
                      isConfirmedHazard ? (
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      )
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </div>
                );
              })
            : places.map((place) => {
                const isSelected = place.id === selectedPlaceId;
                const isDestination = isNavigating && place.id === destinationShelterId;
                const isConfirmedHazard =
                  place.category === 'hazards' && place.confirmationStatus === 'confirmed';

                // During active navigation, focus cleanly on destination shelter + confirmed road blockages
                if (isNavigating && !isDestination && !isConfirmedHazard) {
                  return null;
                }

                const isLeftEdge = place.location.x < 24;
                const isRightEdge = place.location.x > 74;

                const horizontalOffset = isLeftEdge
                  ? '-22%'
                  : isRightEdge
                    ? '-78%'
                    : '-50%';

                let styleClasses = 'bg-white border-[#0d7a5f] text-[#064e3b]';
                let iconBadge = 'bg-[#e6f6f1] text-[#0d7a5f]';

                if (isDestination) {
                  styleClasses = 'bg-[#0d7a5f] border-white text-white shadow-lg ring-2 ring-[#0d7a5f]/50';
                  iconBadge = 'bg-white/20 text-white';
                } else if (
                  place.category === 'shelters' &&
                  (place.status === 'full' || place.availableBeds === 0)
                ) {
                  styleClasses = 'bg-[#f1f5f9] border-[#94a3b8] text-[#475569]';
                  iconBadge = 'bg-[#e2e8f0] text-[#64748b]';
                } else if (place.category === 'hazards') {
                  if (place.confirmationStatus === 'confirmed') {
                    styleClasses = 'bg-[#fef2f2] border-[#c81e1e] text-[#881313]';
                    iconBadge = 'bg-[#fee2e2] text-[#c81e1e]';
                  } else {
                    styleClasses = 'bg-[#fef3c7] border-[#d97706] text-[#78350f]';
                    iconBadge = 'bg-[#fde68a] text-[#b45309]';
                  }
                } else if (place.category === 'safeAreas') {
                  styleClasses = 'bg-[#ecfdf3] border-[#15803d] text-[#14532d]';
                  iconBadge = 'bg-[#dcfce7] text-[#15803d]';
                }

                return (
                  <button
                    key={place.id}
                    type="button"
                    aria-label={`${getMarkerShortLabel(place)} — tap for details`}
                    aria-pressed={isSelected}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPlace(place);
                    }}
                    style={{
                      left: `${place.location.x}%`,
                      top: `${place.location.y}%`,
                      transform: `translate(${horizontalOffset}, -50%) rotate(${effectiveBearing}deg)`,
                    }}
                    className={`pointer-events-auto absolute min-h-[38px] sm:min-h-[42px] max-w-[136px] sm:max-w-[218px] px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border-2 shadow-sm flex items-center gap-1.5 text-left transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${styleClasses} ${
                      isSelected || isDestination ? 'z-30 shadow-md scale-105' : 'z-10'
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${iconBadge}`}>
                      {isDestination ? (
                        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : place.category === 'shelters' ? (
                        <Home className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : place.category === 'hazards' ? (
                        place.confirmationStatus === 'confirmed' ? (
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        )
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="sm:hidden text-[11px] font-bold leading-tight truncate">
                      {getMobileCompactLabel(place)}
                    </span>
                    <span className="hidden sm:inline text-xs font-bold leading-tight line-clamp-2">
                      {getMarkerShortLabel(place)}
                    </span>
                  </button>
                );
              })}

          {/* Resident hazard report pins — Verified reports switch to solid crimson; Unverified remain clearly dashed amber */}
          {!isNavigating &&
            (previewOnly
              ? pendingReportPins.map((pin) => {
                  const isVerified = pin.isVerified || pin.status === 'verified';
                  const isResolved = pin.status === 'resolved';
                  const dotStyle = isVerified
                    ? 'bg-[#b91c1c] border-solid border-white text-white'
                    : isResolved
                      ? 'bg-[#0d7a5f] border-solid border-white text-white'
                      : 'bg-[#fffbeb] border-dashed border-[#b45309] text-[#92400e]';
                  return (
                    <div
                      key={pin.id}
                      style={{
                        left: `${pin.incidentLocation.x}%`,
                        top: `${pin.incidentLocation.y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={`absolute w-6 h-6 rounded-full border-2 shadow-sm flex items-center justify-center ${dotStyle}`}
                    >
                      {isVerified || isResolved ? (
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <Clock className="w-3 h-3" aria-hidden="true" />
                      )}
                    </div>
                  );
                })
              : pendingReportPins.map((pin) => {
                  const isSelected = pin.id === selectedPendingReportId;
                  const isVerified = pin.isVerified || pin.status === 'verified';
                  const isResolved = pin.status === 'resolved';
                  const isLeftEdge = pin.incidentLocation.x < 24;
                  const isRightEdge = pin.incidentLocation.x > 74;
                  const horizontalOffset = isLeftEdge
                    ? '-22%'
                    : isRightEdge
                      ? '-78%'
                      : '-50%';
                  const markerPrefix = isVerified
                    ? 'Verified'
                    : isResolved
                      ? 'Resolved'
                      : 'Unverified · Pending review';
                  const pinContainerStyle = isVerified
                    ? 'border-2 border-solid border-white bg-[#b91c1c] text-white shadow-md'
                    : isResolved
                      ? 'border-2 border-solid border-white bg-[#0d7a5f] text-white shadow-sm'
                      : 'border-2 border-dashed border-[#b45309] bg-[#fffbeb] text-[#78350f] shadow-sm';
                  const pinIconWrapStyle = isVerified
                    ? 'bg-white/20 text-white'
                    : isResolved
                      ? 'bg-white/20 text-white'
                      : 'bg-[#fef3c7] text-[#b45309]';
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      data-testid={`pending-report-pin-${pin.reportCode}`}
                      data-report-status={pin.status}
                      aria-label={`${pin.categoryLabelEn} · ${markerPrefix} (${pin.reportCode}) — tap for details`}
                      aria-pressed={isSelected}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (pinPickerMode && onMapPickLocation) {
                          onMapPickLocation(pin.incidentLocation);
                        } else if (onSelectPendingReport) {
                          onSelectPendingReport(pin);
                        }
                      }}
                      style={{
                        left: `${pin.incidentLocation.x}%`,
                        top: `${pin.incidentLocation.y}%`,
                        transform: `translate(${horizontalOffset}, -50%) rotate(${effectiveBearing}deg)`,
                      }}
                      className={`pointer-events-auto absolute min-h-[40px] max-w-[235px] px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-left transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${pinContainerStyle} ${
                        isSelected ? 'z-30 shadow-lg scale-105 ring-2 ring-[#0f2438]/40' : 'z-20'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${pinIconWrapStyle}`}
                      >
                        {isVerified || isResolved ? (
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="text-[11px] sm:text-xs font-bold leading-tight line-clamp-2">
                        {markerPrefix} · {pin.categoryLabelEn}
                      </span>
                    </button>
                  );
                }))}

          {/* Draft incident pin during Pin Placement Mode */}
          {pinPickerMode && draftPinLocation && (
            <div
              data-testid="draft-incident-pin"
              className="absolute z-40 pointer-events-none flex flex-col items-center"
              style={{
                left: `${draftPinLocation.x}%`,
                top: `${draftPinLocation.y}%`,
                transform: `translate(-50%, -88%) rotate(${effectiveBearing}deg)`,
              }}
            >
              <span className="px-2.5 py-1 rounded-lg bg-[#0f2438] text-[#fde68a] text-[11px] font-bold shadow-md whitespace-nowrap mb-1">
                Incident location pin
              </span>
              <div className="w-10 h-10 rounded-full bg-[#b45309] border-2 border-white shadow-lg flex items-center justify-center text-white">
                <MapPin className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Standard Explore Map Controls (hidden when Google Maps Navigation HUD overlays or Home preview are active) */}
      {!isNavigating && !previewOnly && (
        <>
          <div
            data-map-overlay="true"
            className="absolute right-3 top-3 z-20 flex flex-col gap-2"
          >
            <div className="flex flex-col bg-white border border-[#cbd5e1] rounded-2xl shadow-md overflow-hidden">
              <button
                type="button"
                onClick={() => onZoomChange(clampZoom(zoom + 0.2))}
                aria-label="Zoom in"
                className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-[#0f2438] hover:bg-[#f4f6f9] active:bg-[#e2e8f0] border-b border-[#e2e8f0]"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onZoomChange(clampZoom(zoom - 0.2))}
                aria-label="Zoom out"
                className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-[#0f2438] hover:bg-[#f4f6f9] active:bg-[#e2e8f0]"
              >
                <Minus className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={onRecenter}
              aria-label="Recenter map"
              title="Recenter map"
              className="w-11 h-11 sm:w-12 sm:h-12 bg-white border border-[#cbd5e1] rounded-2xl shadow-md flex items-center justify-center text-[#1d4ed8] hover:bg-[#eff6ff] active:scale-95 transition-transform"
            >
              <Crosshair className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleCompassClick}
              aria-label={
                bearing === 0
                  ? 'Compass: North up. Tap to rotate map orientation'
                  : `Compass: rotated ${bearing} degrees. Tap to reset North up`
              }
              title={bearing === 0 ? 'North up' : 'Reset North up'}
              className={`w-11 h-11 sm:w-12 sm:h-12 border rounded-2xl shadow-md flex flex-col items-center justify-center active:scale-95 transition-all ${
                bearing !== 0
                  ? 'bg-[#0f2438] border-[#0f2438] text-[#6ee7b7]'
                  : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
              }`}
            >
              <Compass
                className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200"
                style={{ transform: `rotate(${-bearing}deg)` }}
                aria-hidden="true"
              />
              <span className="text-[10px] font-bold leading-none mt-0.5 tabular-nums">
                {bearing === 0 ? 'N' : `${bearing}°`}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMapStyle}
              aria-label={`Switch map view to ${isSatellite ? 'Normal' : 'Satellite'}`}
              className={`min-h-[46px] sm:min-h-[48px] px-2 py-1.5 border rounded-2xl shadow-md flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                isSatellite
                  ? 'bg-[#0f2438] border-[#0f2438] text-white'
                  : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
              }`}
            >
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>{isSatellite ? 'Satellite' : 'Normal'}</span>
            </button>
          </div>

          {/* Bottom-Left Visual Map Guide */}
          <div
            data-map-overlay="true"
            className="absolute left-3 bottom-3 z-20 bg-white/95 backdrop-blur-xs border border-[#cbd5e1] rounded-2xl shadow-sm max-w-[220px] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setGuideOpenMobile((prev) => !prev)}
              aria-expanded={guideOpenMobile}
              className="sm:hidden w-full min-h-[42px] px-3 py-1.5 flex items-center justify-between gap-2 text-xs font-bold text-[#0f2438]"
            >
              <span>Map guide</span>
              {guideOpenMobile ? (
                <ChevronDown className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              )}
            </button>

            <div className={`${guideOpenMobile ? 'block' : 'hidden'} sm:block px-3.5 py-3`}>
              <p className="hidden sm:block text-xs font-bold text-[#0f2438] mb-2">
                Map colors & signs
              </p>
              <div className="space-y-1.5 text-xs font-medium text-[#14212e]">
                <div className="flex items-center gap-2">
                  <Home className="w-4 h-4 text-[#0d7a5f] shrink-0" aria-hidden="true" />
                  <span>Open shelter</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#c81e1e] shrink-0" aria-hidden="true" />
                  <span>Road blocked</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#b45309] shrink-0" aria-hidden="true" />
                  <span>Check road</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#15803d] shrink-0" aria-hidden="true" />
                  <span>Safe high ground</span>
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="w-4 h-1.5 rounded-full bg-[#0d7a5f] shrink-0" aria-hidden="true" />
                  <span>Safe walking path</span>
                </div>
                {pendingReportPins.some((p) => p.isVerified) && (
                  <div className="flex items-center gap-2 pt-0.5">
                    <ShieldCheck className="w-4 h-4 text-[#b91c1c] shrink-0" aria-hidden="true" />
                    <span>Verified report</span>
                  </div>
                )}
                {pendingReportPins.some((p) => !p.isVerified && p.status !== 'resolved') && (
                  <div className="flex items-center gap-2 pt-0.5">
                    <Clock className="w-4 h-4 text-[#b45309] shrink-0" aria-hidden="true" />
                    <span>Unverified report</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom-Right Map Source Badge */}
          <div
            data-map-overlay="true"
            className="absolute right-3 bottom-3 z-20 rounded-xl border border-[#cbd5e1] bg-white/95 backdrop-blur-xs px-3 py-1.5 shadow-sm text-right"
          >
            <p className="text-[11px] font-bold text-[#0f2438] leading-tight">
              {hasGoogleMapsKey ? 'Google Maps key ready' : 'Practice road map'}
            </p>
            <p className="text-[10px] text-[#475569] leading-tight">
              {hasGoogleMapsKey ? 'Demo roads shown' : 'No Google Maps key set'}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
