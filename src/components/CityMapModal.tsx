import React from 'react';
import { BUILDING_ZONES, WORLD_BOUNDARY } from '../shared/gameData.ts';
import type { BuildingZone, RemotePlayerState } from '../shared/types.ts';
import { VENUE_MEDIA } from './locationMedia.ts';

interface CityMapModalProps {
  playerX: number;
  playerZ: number;
  remotePlayers: RemotePlayerState[];
  onFastTravel: (zone: BuildingZone) => void;
  onClose: () => void;
}

export const CityMapModal: React.FC<CityMapModalProps> = ({
  playerX,
  playerZ,
  remotePlayers,
  onFastTravel,
  onClose,
}) => {
  const size = 420;
  const toSvg = (coord: number) => ((coord + WORLD_BOUNDARY) / (WORLD_BOUNDARY * 2)) * size;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Carte de la Ville Éternelle</h2>
            <p className="text-xs text-slate-400">
              Cliquez sur un quartier pour vous y rendre rapidement ou repérer les autres joueurs.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Fermer
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-4 items-start">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[340px] aspect-square rounded-xl bg-emerald-950 border border-slate-700 mx-auto"
          >
            {/* Roads */}
            <rect x={toSvg(-18) - 8} y={0} width={16} height={size} fill="#334155" />
            <rect x={toSvg(18) - 8} y={0} width={16} height={size} fill="#334155" />
            <rect x={0} y={toSvg(-18) - 8} width={size} height={16} fill="#334155" />
            <rect x={0} y={toSvg(18) - 8} width={size} height={16} fill="#334155" />

            {/* Buildings */}
            {BUILDING_ZONES.map((b) => {
              const bx = toSvg(b.x);
              const bz = toSvg(b.z);
              return (
                <g
                  key={b.id}
                  onClick={() => onFastTravel(b)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={bx}
                    cy={bz}
                    r={14}
                    fill={b.accentColor}
                    fillOpacity={0.28}
                    stroke={b.accentColor}
                    strokeWidth={2}
                  />
                  <text
                    x={bx}
                    y={bz + 24}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {b.name}
                  </text>
                </g>
              );
            })}

            {/* Remote Online Players */}
            {remotePlayers.map((rp) => (
              <g key={rp.userId}>
                <circle
                  cx={toSvg(rp.x)}
                  cy={toSvg(rp.z)}
                  r={5.5}
                  fill="#a78bfa"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              </g>
            ))}

            {/* Local Player */}
            <circle
              cx={toSvg(playerX)}
              cy={toSvg(playerZ)}
              r={7}
              fill="#38bdf8"
              stroke="#ffffff"
              strokeWidth={2.5}
            />
          </svg>

          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {BUILDING_ZONES.map((z) => (
              <button
                key={z.id}
                onClick={() => onFastTravel(z)}
                className="w-full text-left rounded-xl bg-slate-800/85 hover:bg-slate-800 border border-slate-700/80 p-2.5 transition cursor-pointer flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={VENUE_MEDIA[z.category].imageUrl}
                    alt={z.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-11 rounded-lg object-cover shrink-0 border border-slate-700"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white flex items-center gap-1.5 truncate">
                      <span
                        className="inline-block w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: z.accentColor }}
                      />
                      <span className="truncate">{z.name}</span>
                    </div>
                    <div className="text-xs text-slate-400 truncate">{z.subtitle}</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-sky-400 shrink-0">Aller →</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
