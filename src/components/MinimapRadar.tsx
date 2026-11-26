import React from 'react';
import { BUILDING_ZONES, SOTRACO_BUS_STOPS, getCityAt } from '../shared/gameData.ts';
import type { RemotePlayerState } from '../shared/types.ts';

interface MinimapRadarProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  remotePlayers: RemotePlayerState[];
  onClick: () => void;
}

const OUAGA_ROADS = [-118, -70, -18, 18, 70, 118];

export const MinimapRadar: React.FC<MinimapRadarProps> = ({
  playerX,
  playerZ,
  playerYaw,
  remotePlayers,
  onClick,
}) => {
  const size = 120;
  const viewHalfSpan = 95; // Local ±95m tactical radar centered on player
  const toRadarX = (wx: number) => ((wx - playerX + viewHalfSpan) / (viewHalfSpan * 2)) * size;
  const toRadarZ = (wz: number) => ((wz - playerZ + viewHalfSpan) / (viewHalfSpan * 2)) * size;
  const scaleLen = (meters: number) => (meters / (viewHalfSpan * 2)) * size;
  const deg = (playerYaw * 180) / Math.PI;
  const currentCity = getCityAt(playerX, playerZ);

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={onClick}
        title="Ouvrir la carte nationale des 4 villes"
        className="relative rounded-full overflow-hidden border-[3px] border-sky-300/90 shadow-xl bg-emerald-950 cursor-pointer hover:scale-105 transition"
        style={{ width: 92, height: 92 }}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full">
          <rect x={0} y={0} width={size} height={size} fill="#14532d" />

          {/* Comoé River */}
          <rect
            x={0}
            y={toRadarZ(137)}
            width={size}
            height={scaleLen(26)}
            fill="#0284c7"
            fillOpacity={0.78}
          />

          {/* National Highways */}
          <rect
            x={toRadarX(-256)}
            y={toRadarZ(-175) - 2.6}
            width={scaleLen(512)}
            height={5.2}
            fill="#64748b"
          />
          {[-118, 0, 118].map((hx) => (
            <rect
              key={`nh-${hx}`}
              x={toRadarX(hx) - 2.2}
              y={toRadarZ(-175)}
              width={4.4}
              height={scaleLen(57)}
              fill="#64748b"
            />
          ))}
          <rect
            x={toRadarX(0) - 2.6}
            y={toRadarZ(118)}
            width={5.2}
            height={scaleLen(138)}
            fill="#64748b"
          />

          {/* Ouaga Inner Roads */}
          {OUAGA_ROADS.map((rc) => {
            const w = Math.abs(rc) === 18 ? 4.4 : 3.2;
            return (
              <React.Fragment key={`or-${rc}`}>
                <rect
                  x={toRadarX(rc) - w / 2}
                  y={toRadarZ(-123)}
                  width={w}
                  height={scaleLen(246)}
                  fill="#475569"
                />
                <rect
                  x={toRadarX(-123)}
                  y={toRadarZ(rc) - w / 2}
                  width={scaleLen(246)}
                  height={w}
                  fill="#475569"
                />
              </React.Fragment>
            );
          })}

          {/* Bobo, Koudougou & Banfora Local Streets */}
          {[-228, -195, -162].map((bx) => (
            <rect key={`rb-${bx}`} x={toRadarX(bx) - 1.8} y={toRadarZ(-226)} width={3.6} height={scaleLen(102)} fill="#475569" />
          ))}
          {[-196, -152].map((bz) => (
            <rect key={`rbz-${bz}`} x={toRadarX(-258)} y={toRadarZ(bz) - 1.8} width={scaleLen(126)} height={3.6} fill="#475569" />
          ))}
          {[162, 195, 228].map((kx) => (
            <rect key={`rk-${kx}`} x={toRadarX(kx) - 1.8} y={toRadarZ(-226)} width={3.6} height={scaleLen(102)} fill="#475569" />
          ))}
          {[-196, -152].map((kz) => (
            <rect key={`rkz-${kz}`} x={toRadarX(132)} y={toRadarZ(kz) - 1.8} width={scaleLen(126)} height={3.6} fill="#475569" />
          ))}
          {[-34, 34].map((fx) => (
            <rect key={`rf-${fx}`} x={toRadarX(fx) - 1.8} y={toRadarZ(159)} width={3.6} height={scaleLen(102)} fill="#475569" />
          ))}
          {[188, 210, 232].map((fz) => (
            <rect key={`rfz-${fz}`} x={toRadarX(-67)} y={toRadarZ(fz) - 1.8} width={scaleLen(134)} height={3.6} fill="#475569" />
          ))}

          {/* SOTRACO Bus Stops */}
          {SOTRACO_BUS_STOPS.map((st) => (
            <circle
              key={st.id}
              cx={toRadarX(st.x)}
              cy={toRadarZ(st.z)}
              r={2.5}
              fill="#22c55e"
              stroke="#facc15"
              strokeWidth={0.8}
            />
          ))}

          {/* Building markers */}
          {BUILDING_ZONES.map((b) => (
            <circle
              key={b.id}
              cx={toRadarX(b.x)}
              cy={toRadarZ(b.z)}
              r={3.5}
              fill={b.accentColor}
            />
          ))}

          {/* Remote players */}
          {remotePlayers.map((rp) => (
            <circle
              key={rp.userId}
              cx={toRadarX(rp.x)}
              cy={toRadarZ(rp.z)}
              r={3.4}
              fill="#c084fc"
              stroke="#ffffff"
              strokeWidth={1}
            />
          ))}

          {/* Local player directional chevron at center */}
          <g transform={`translate(${size / 2}, ${size / 2}) rotate(${-deg})`}>
            <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#fde047" stroke="#0f172a" strokeWidth={1} />
          </g>
        </svg>
      </button>
      <span
        className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/90 border border-slate-700 shadow"
        style={{ color: currentCity.accentColor }}
      >
        {currentCity.name}
      </span>
    </div>
  );
};
