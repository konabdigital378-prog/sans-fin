import React from 'react';
import { BUILDING_ZONES, WORLD_BOUNDARY } from '../shared/gameData.ts';
import type { RemotePlayerState } from '../shared/types.ts';

interface MinimapRadarProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  remotePlayers: RemotePlayerState[];
  onClick: () => void;
}

export const MinimapRadar: React.FC<MinimapRadarProps> = ({
  playerX,
  playerZ,
  playerYaw,
  remotePlayers,
  onClick,
}) => {
  const size = 120;
  const toRadar = (coord: number) => ((coord + WORLD_BOUNDARY) / (WORLD_BOUNDARY * 2)) * size;
  const px = toRadar(playerX);
  const pz = toRadar(playerZ);
  const deg = (playerYaw * 180) / Math.PI;

  return (
    <button
      type="button"
      onClick={onClick}
      title="Ouvrir la carte complète"
      className="relative rounded-full overflow-hidden border-[3px] border-sky-300/90 shadow-xl bg-emerald-950 cursor-pointer hover:scale-105 transition"
      style={{ width: 92, height: 92 }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full">
        {/* Park & city background */}
        <rect x={0} y={0} width={size} height={size} fill="#14532d" />
        <rect x={toRadar(-18) - 3} y={0} width={6} height={size} fill="#475569" />
        <rect x={toRadar(18) - 3} y={0} width={6} height={size} fill="#475569" />
        <rect x={0} y={toRadar(-18) - 3} width={size} height={6} fill="#475569" />
        <rect x={0} y={toRadar(18) - 3} width={size} height={6} fill="#475569" />

        {/* District markers */}
        {BUILDING_ZONES.map((b) => (
          <circle
            key={b.id}
            cx={toRadar(b.x)}
            cy={toRadar(b.z)}
            r={4.2}
            fill={b.accentColor}
          />
        ))}

        {/* Remote players */}
        {remotePlayers.map((rp) => (
          <circle
            key={rp.userId}
            cx={toRadar(rp.x)}
            cy={toRadar(rp.z)}
            r={3.2}
            fill="#c084fc"
            stroke="#ffffff"
            strokeWidth={1}
          />
        ))}

        {/* Local player directional chevron */}
        <g transform={`translate(${px}, ${pz}) rotate(${-deg})`}>
          <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#fde047" stroke="#0f172a" strokeWidth={1} />
        </g>
      </svg>
    </button>
  );
};
