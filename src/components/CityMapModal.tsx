import React, { useMemo, useState } from 'react';
import {
  BUILDING_ZONES,
  CITIES,
  SOTRACO_BUS_STOPS,
  WORLD_BOUNDARY,
  getCityAt,
  getZoneCityId,
} from '../shared/gameData.ts';
import type { BuildingZone, CityId, RemotePlayerState } from '../shared/types.ts';
import { VENUE_MEDIA } from './locationMedia.ts';

interface CityMapModalProps {
  playerX: number;
  playerZ: number;
  remotePlayers: RemotePlayerState[];
  onFastTravel: (zone: BuildingZone) => void;
  onClose: () => void;
}

const OUAGA_ROAD_COORDS = [-118, -70, -18, 18, 70, 118];

export const CityMapModal: React.FC<CityMapModalProps> = ({
  playerX,
  playerZ,
  remotePlayers,
  onFastTravel,
  onClose,
}) => {
  const [selectedCity, setSelectedCity] = useState<'all' | CityId>('all');
  const currentCity = useMemo(() => getCityAt(playerX, playerZ), [playerX, playerZ]);

  const size = 460;
  const toSvg = (coord: number) => ((coord + WORLD_BOUNDARY) / (WORLD_BOUNDARY * 2)) * size;
  const scaleLen = (meters: number) => (meters / (WORLD_BOUNDARY * 2)) * size;

  const visibleZones = useMemo(
    () =>
      selectedCity === 'all'
        ? BUILDING_ZONES
        : BUILDING_ZONES.filter((z) => getZoneCityId(z) === selectedCity),
    [selectedCity],
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-4xl rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Carte Nationale · 4 Villes Connectées
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full border"
                style={{
                  borderColor: currentCity.accentColor,
                  color: currentCity.accentColor,
                }}
              >
                Position : {currentCity.name}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Ouaga-Centre, Bobo-Sya, Koudougou-Cité & Banfora-Cascades · Cliquez sur une ville ou un lieu pour voyager.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Fermer
          </button>
        </div>

        {/* City Filter Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCity('all')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              selectedCity === 'all'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Tout le pays ({BUILDING_ZONES.length})
          </button>
          {CITIES.map((c) => {
            const count = BUILDING_ZONES.filter((z) => getZoneCityId(z) === c.id).length;
            const active = selectedCity === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCity(c.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  active ? 'bg-slate-700 text-white ring-1 ring-white/40' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.accentColor }} />
                {c.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-4 items-start">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[380px] aspect-square rounded-xl bg-emerald-950 border border-slate-700 mx-auto"
          >
            {/* Urban District Pads */}
            <rect
              x={toSvg(-123)}
              y={toSvg(-123)}
              width={scaleLen(246)}
              height={scaleLen(246)}
              fill="#1e293b"
              fillOpacity={0.5}
              rx={4}
            />
            <rect
              x={toSvg(-261)}
              y={toSvg(-229)}
              width={scaleLen(132)}
              height={scaleLen(108)}
              fill="#064e3b"
              fillOpacity={0.55}
              rx={4}
            />
            <rect
              x={toSvg(129)}
              y={toSvg(-229)}
              width={scaleLen(132)}
              height={scaleLen(108)}
              fill="#0c4a6e"
              fillOpacity={0.55}
              rx={4}
            />
            <rect
              x={toSvg(-70)}
              y={toSvg(156)}
              width={scaleLen(140)}
              height={scaleLen(108)}
              fill="#164e63"
              fillOpacity={0.55}
              rx={4}
            />

            {/* Comoé River & Highway Bridge */}
            <rect
              x={0}
              y={toSvg(137)}
              width={size}
              height={scaleLen(26)}
              fill="#0284c7"
              fillOpacity={0.72}
            />

            {/* National Highways */}
            {/* RN14 Trans-Nord (Bobo <-> Ouaga <-> Koudougou) */}
            <rect
              x={toSvg(-256)}
              y={toSvg(-175) - 3.5}
              width={scaleLen(512)}
              height={7}
              fill="#475569"
            />
            {/* North-South connectors RN14 -> Ouaga */}
            {[-118, 0, 118].map((hx) => (
              <rect
                key={`ns-${hx}`}
                x={toSvg(hx) - 3}
                y={toSvg(-175)}
                width={6}
                height={scaleLen(57)}
                fill="#475569"
              />
            ))}
            {/* RN7 Autoroute du Sud (Ouaga <-> Bridge <-> Banfora) */}
            <rect
              x={toSvg(0) - 3.5}
              y={toSvg(118)}
              width={7}
              height={scaleLen(138)}
              fill="#64748b"
            />

            {/* Ouaga Inner Avenues */}
            {OUAGA_ROAD_COORDS.map((rc) => {
              const w = Math.abs(rc) === 18 ? 5 : 3.5;
              return (
                <React.Fragment key={`ouaga-${rc}`}>
                  <rect
                    x={toSvg(rc) - w / 2}
                    y={toSvg(-123)}
                    width={w}
                    height={scaleLen(246)}
                    fill="#334155"
                  />
                  <rect
                    x={toSvg(-123)}
                    y={toSvg(rc) - w / 2}
                    width={scaleLen(246)}
                    height={w}
                    fill="#334155"
                  />
                </React.Fragment>
              );
            })}

            {/* Bobo-Sya Local Streets */}
            {[-228, -195, -162].map((bx) => (
              <rect key={`bx-${bx}`} x={toSvg(bx) - 1.5} y={toSvg(-226)} width={3} height={scaleLen(102)} fill="#475569" />
            ))}
            {[-196, -152].map((bz) => (
              <rect key={`bz-${bz}`} x={toSvg(-258)} y={toSvg(bz) - 1.5} width={scaleLen(126)} height={3} fill="#475569" />
            ))}

            {/* Koudougou Local Streets */}
            {[162, 195, 228].map((kx) => (
              <rect key={`kx-${kx}`} x={toSvg(kx) - 1.5} y={toSvg(-226)} width={3} height={scaleLen(102)} fill="#475569" />
            ))}
            {[-196, -152].map((kz) => (
              <rect key={`kz-${kz}`} x={toSvg(132)} y={toSvg(kz) - 1.5} width={scaleLen(126)} height={3} fill="#475569" />
            ))}

            {/* Banfora Local Streets */}
            {[-34, 34].map((fx) => (
              <rect key={`fx-${fx}`} x={toSvg(fx) - 1.5} y={toSvg(159)} width={3} height={scaleLen(102)} fill="#475569" />
            ))}
            {[188, 210, 232].map((fz) => (
              <rect key={`fz-${fz}`} x={toSvg(-67)} y={toSvg(fz) - 1.5} width={scaleLen(134)} height={3} fill="#475569" />
            ))}

            {/* Airport Runways (Ouaga + Banfora) */}
            <rect
              x={toSvg(72)}
              y={toSvg(-118)}
              width={scaleLen(56)}
              height={6}
              rx={2}
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth={1}
            />
            <rect
              x={toSvg(53)}
              y={toSvg(218)}
              width={scaleLen(58)}
              height={5}
              rx={2}
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth={1}
            />

            {/* City Center Labels */}
            {CITIES.map((city) => (
              <text
                key={`label-${city.id}`}
                x={toSvg(city.centerX)}
                y={toSvg(city.centerZ) - (city.id === 'ouaga' ? 42 : 46)}
                textAnchor="middle"
                fill={city.accentColor}
                fontSize="10"
                fontWeight="800"
                opacity={0.9}
              >
                {city.name.toUpperCase()}
              </text>
            ))}

            {/* SOTRACO Bus Stops */}
            {SOTRACO_BUS_STOPS.map((st) => {
              const sx = toSvg(st.x);
              const sz = toSvg(st.z);
              return (
                <rect
                  key={st.id}
                  x={sx - 3}
                  y={sz - 3}
                  width={6}
                  height={6}
                  rx={1.5}
                  fill="#16a34a"
                  stroke="#facc15"
                  strokeWidth={1}
                />
              );
            })}

            {/* Buildings */}
            {visibleZones.map((b) => {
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
                    r={6.2}
                    fill={b.accentColor}
                    fillOpacity={0.35}
                    stroke={b.accentColor}
                    strokeWidth={1.5}
                  />
                  <title>{b.name}</title>
                </g>
              );
            })}

            {/* Remote Online Players */}
            {remotePlayers.map((rp) => (
              <circle
                key={rp.userId}
                cx={toSvg(rp.x)}
                cy={toSvg(rp.z)}
                r={4.2}
                fill="#a78bfa"
                stroke="#ffffff"
                strokeWidth={1.2}
              />
            ))}

            {/* Local Player */}
            <circle
              cx={toSvg(playerX)}
              cy={toSvg(playerZ)}
              r={5.8}
              fill="#38bdf8"
              stroke="#ffffff"
              strokeWidth={1.8}
            />
          </svg>

          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {visibleZones.map((z) => {
              const cityObj = CITIES.find((c) => c.id === getZoneCityId(z));
              return (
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
                      <div className="text-[11px] text-slate-400 truncate">
                        <span className="font-semibold" style={{ color: cityObj?.accentColor }}>
                          {cityObj?.name}
                        </span>{' '}
                        · {z.subtitle}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-sky-400 shrink-0">Aller →</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
