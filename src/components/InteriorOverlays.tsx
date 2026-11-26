import React, { useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  DoorOpen,
  HardHat,
  Package,
  ShieldAlert,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import { formatFcfa, SHOP_CATALOG, type ShopCatalogItem } from '../shared/gameData.ts';
import type {
  BuildingZone,
  CharacterData,
  PoliceFineState,
  RepairBillState,
} from '../shared/types.ts';

interface InteriorRoomHudProps {
  zone: BuildingZone;
  character: CharacterData;
  onExit: () => void;
  onInspectProduct: (item: ShopCatalogItem) => void;
  onOpenZoneServices: () => void;
}

export const InteriorRoomHud: React.FC<InteriorRoomHudProps> = ({
  zone,
  character,
  onExit,
  onInspectProduct,
  onOpenZoneServices,
}) => {
  const [shelfOpen, setShelfOpen] = useState(false);
  const itemsHere = SHOP_CATALOG.filter((item) => item.soldAt.includes(zone.category));

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-2 max-w-xl mx-auto">
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl bg-slate-950/92 border border-amber-400/50 px-3.5 py-2 shadow-xl">
        <div className="flex items-center gap-2 pr-2 border-r border-slate-700">
          <span
            className="w-2.5 h-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: zone.accentColor }}
          />
          <div>
            <div className="text-xs font-extrabold text-white leading-tight">
              Intérieur : {zone.name}
            </div>
            <div className="text-[10px] text-slate-300 leading-tight">
              Approchez d’un comptoir [E] ou de la porte verte pour sortir
            </div>
          </div>
        </div>

        {itemsHere.length > 0 && (
          <button
            onClick={() => setShelfOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-2.5 py-1.5 text-xs cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{shelfOpen ? 'Masquer rayons' : `Rayons (${itemsHere.length})`}</span>
          </button>
        )}

        <button
          onClick={onOpenZoneServices}
          className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold px-2.5 py-1.5 text-xs cursor-pointer"
        >
          <Package className="w-3.5 h-3.5" />
          <span>Services</span>
        </button>

        <button
          onClick={onExit}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-3 py-1.5 text-xs cursor-pointer"
        >
          <DoorOpen className="w-3.5 h-3.5" />
          <span>Sortir</span>
        </button>
      </div>

      {shelfOpen && itemsHere.length > 0 && (
        <div className="w-full rounded-xl bg-slate-950/95 border border-slate-700 p-3 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-amber-300">
              Produits exposés dans {zone.name} · Solde : {formatFcfa(character.money)}
            </span>
            <button
              onClick={() => setShelfOpen(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Fermer les rayons"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
            {itemsHere.map((item) => (
              <button
                key={item.id}
                onClick={() => onInspectProduct(item)}
                className="text-left rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 overflow-hidden transition cursor-pointer flex flex-col"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-20 object-cover"
                />
                <div className="p-2 flex-1 flex flex-col justify-between gap-1">
                  <div className="text-[11px] font-bold text-white leading-tight line-clamp-2">
                    {item.name}
                  </div>
                  <div className="text-[11px] font-extrabold text-emerald-400 tabular-nums">
                    {formatFcfa(item.price)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface ProductInspectModalProps {
  item: ShopCatalogItem;
  character: CharacterData;
  busy: boolean;
  onBuy: (item: ShopCatalogItem, equipAfter?: boolean) => Promise<void>;
  onClose: () => void;
}

export const ProductInspectModal: React.FC<ProductInspectModalProps> = ({
  item,
  character,
  busy,
  onBuy,
  onClose,
}) => {
  const canAfford = character.money >= item.price;
  const ownedQty = character.inventory.find((i) => i.id === item.id)?.quantity ?? 0;
  const ownsVehicle = item.category === 'vehicle' && character.vehicles.includes(item.id);
  const ownsProperty = item.category === 'property' && character.properties.includes(item.name);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/50 shadow-2xl overflow-hidden">
        <div className="relative h-52 bg-slate-950">
          <img
            src={item.imageUrl}
            alt={item.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-transparent" />
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-3 right-3 rounded-lg bg-slate-950/85 hover:bg-slate-800 border border-slate-700 p-1.5 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
            <div>
              <span className="inline-block rounded-md bg-amber-400 text-slate-950 font-extrabold text-[10px] uppercase tracking-wider px-2 py-0.5 mb-1">
                {item.category === 'food'
                  ? 'Cuisine locale'
                  : item.category === 'drink'
                  ? 'Boisson fraîche'
                  : item.category === 'clothing'
                  ? 'Mode & Prêt-à-porter'
                  : item.category === 'shoes'
                  ? 'Chaussures & Baskets'
                  : item.category === 'vehicle'
                  ? item.vehicleKind === 'car'
                    ? 'Automobile'
                    : item.vehicleKind === 'bicycle'
                    ? 'Vélo Urbain'
                    : item.vehicleKind === 'bus'
                    ? 'Bus SOTRACO'
                    : item.vehicleKind === 'plane'
                    ? 'Aviation'
                    : 'Moto / Tricycle'
                  : item.category === 'property'
                  ? 'Immobilier'
                  : 'Équipement & Soins'}
              </span>
              <h3 className="text-lg font-extrabold text-white leading-snug">{item.name}</h3>
            </div>
            <div className="rounded-lg bg-slate-950/90 border border-emerald-500/50 px-2.5 py-1 text-sm font-extrabold text-emerald-400 tabular-nums shrink-0">
              {formatFcfa(item.price)}
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>

          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            {item.hungerRestore && (
              <span className="rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 px-2 py-1">
                +{item.hungerRestore} Faim
              </span>
            )}
            {item.thirstRestore && (
              <span className="rounded-md bg-sky-500/20 border border-sky-500/40 text-sky-300 px-2 py-1">
                +{item.thirstRestore} Soif
              </span>
            )}
            {item.hygieneRestore && (
              <span className="rounded-md bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 px-2 py-1">
                +{item.hygieneRestore} Hygiène
              </span>
            )}
            {item.healthRestore && (
              <span className="rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-2 py-1">
                +{item.healthRestore} Santé
              </span>
            )}
            {item.energyRestore && (
              <span className="rounded-md bg-yellow-500/20 border border-yellow-500/40 text-yellow-300 px-2 py-1">
                +{item.energyRestore} Énergie
              </span>
            )}
            {item.curesIllness && (
              <span className="rounded-md bg-teal-500/20 border border-teal-500/40 text-teal-300 px-2 py-1">
                Guérit la maladie active
              </span>
            )}
            {item.id === 'casque_moto' && (
              <span className="rounded-md bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 px-2 py-1">
                Obligatoire à moto
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-800 pt-3 tabular-nums">
            <span>Votre portefeuille : <strong className="text-white">{formatFcfa(character.money)}</strong></span>
            {ownedQty > 0 && <span>En sac : <strong className="text-sky-300">×{ownedQty}</strong></span>}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              disabled={!canAfford || busy || ownsVehicle || ownsProperty}
              onClick={() => onBuy(item, true)}
              className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-extrabold py-2.5 px-4 text-xs cursor-pointer"
            >
              {ownsVehicle
                ? 'Déjà dans votre garage'
                : ownsProperty
                ? 'Déjà propriétaire'
                : !canAfford
                ? `Fonds insuffisants (${formatFcfa(item.price)})`
                : busy
                ? 'Traitement...'
                : item.id === 'casque_moto'
                ? `Prendre & Porter (${formatFcfa(item.price)})`
                : item.category === 'shoes'
                ? `Acheter & Chausser (${formatFcfa(item.price)})`
                : `Prendre & Payer (${formatFcfa(item.price)})`}
            </button>
            <button
              onClick={onClose}
              className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold py-2.5 px-4 text-xs cursor-pointer"
            >
              Reposer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MechanicRepairModalProps {
  bill: RepairBillState;
  character: CharacterData;
  busy: boolean;
  onPayBill: () => Promise<void>;
  onWorkOffBill: () => Promise<void>;
}

export const MechanicRepairModal: React.FC<MechanicRepairModalProps> = ({
  bill,
  character,
  busy,
  onPayBill,
  onWorkOffBill,
}) => {
  const totalAvailable = character.money + character.bankSavings;
  const canPay = totalAvailable >= bill.amountFcfa;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-orange-500/70 shadow-2xl overflow-hidden">
        <div className="bg-orange-500/15 border-b border-orange-500/40 px-5 py-4 flex items-center gap-3">
          <div className="rounded-xl bg-orange-500 text-slate-950 p-2.5">
            {bill.repaired ? <CheckCircle2 className="w-6 h-6" /> : <Wrench className="w-6 h-6" />}
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-orange-400">
              Atelier Mécanicien · Dépannage
            </div>
            <h3 className="text-base font-extrabold text-white">
              {bill.repaired ? 'Réparation terminée — Facture à régler' : 'Remorquage & Réparation en cours...'}
            </h3>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200 font-bold">
              <Car className="w-4 h-4 text-orange-400" />
              <span>Véhicule : {bill.vehicleName}</span>
            </div>
            <div className="text-slate-400">Cause : {bill.reason}</div>
          </div>

          {!bill.repaired ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-orange-300 font-semibold">
                <span>Moussa (Mécanicien) répare le châssis et le moteur...</span>
                <span>En cours</span>
              </div>
              <div className="h-2.5 w-full rounded-md bg-slate-800 overflow-hidden">
                <div className="h-full w-3/4 bg-orange-500 animate-pulse" />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-orange-950/40 border border-orange-500/50 p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-orange-200">Facture du Mécanicien</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Pièces, dépannage et main-d’œuvre
                  </div>
                </div>
                <div className="text-xl font-extrabold text-orange-400 tabular-nums">
                  {formatFcfa(bill.amountFcfa)}
                </div>
              </div>

              <div className="text-xs text-slate-300 flex items-center justify-between tabular-nums">
                <span>Disponible (Portefeuille + Banque) :</span>
                <strong className={canPay ? 'text-emerald-400' : 'text-rose-400'}>
                  {formatFcfa(totalAvailable)}
                </strong>
              </div>

              {canPay ? (
                <button
                  disabled={busy}
                  onClick={onPayBill}
                  className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold py-3 text-sm cursor-pointer tabular-nums"
                >
                  {busy ? 'Paiement...' : `Payer la facture (${formatFcfa(bill.amountFcfa)})`}
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-rose-300">
                    Fonds insuffisants pour régler en espèces. Vous pouvez aider Moussa à l’atelier pour solder la facture.
                  </p>
                  <button
                    disabled={busy}
                    onClick={onWorkOffBill}
                    className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold py-3 text-xs cursor-pointer"
                  >
                    {busy ? 'En cours...' : 'Aider à l’atelier pour solder la facture'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface PoliceFineModalProps {
  fine: PoliceFineState;
  character: CharacterData;
  ownsHelmet: boolean;
  busy: boolean;
  onPayFine: () => Promise<void>;
  onCommunityService: () => Promise<void>;
  onBuyAndEquipHelmet: () => Promise<void>;
}

export const PoliceFineModal: React.FC<PoliceFineModalProps> = ({
  fine,
  character,
  ownsHelmet,
  busy,
  onPayFine,
  onCommunityService,
  onBuyAndEquipHelmet,
}) => {
  const totalAvailable = character.money + character.bankSavings;
  const canPay = totalAvailable >= fine.amountFcfa;
  const helmetPrice = 8500;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/80 shadow-2xl overflow-hidden">
        <div className="bg-rose-600/20 border-b border-rose-500/40 px-5 py-4 flex items-center gap-3">
          <div className="rounded-xl bg-rose-600 text-white p-2.5">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
              Police Municipale · Contravention
            </div>
            <h3 className="text-base font-extrabold text-white">{fine.title}</h3>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs text-slate-200 leading-relaxed flex gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{fine.description}</span>
          </div>

          <div className="rounded-xl bg-rose-950/40 border border-rose-500/40 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-rose-200">Montant de l’amende</div>
              <div className="text-[11px] text-slate-400">À régler immédiatement</div>
            </div>
            <div className="text-xl font-extrabold text-rose-400 tabular-nums">
              {formatFcfa(fine.amountFcfa)}
            </div>
          </div>

          {fine.reason === 'no_helmet' && !ownsHelmet && (
            <div className="rounded-xl bg-amber-950/35 border border-amber-500/50 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <HardHat className="w-4 h-4" />
                <span>Vous n’avez pas encore de Casque Moto !</span>
              </div>
              <button
                disabled={busy || character.money < helmetPrice}
                onClick={onBuyAndEquipHelmet}
                className="w-full rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-extrabold py-2 text-xs cursor-pointer tabular-nums"
              >
                Acheter & porter le Casque Moto ({formatFcfa(helmetPrice)})
              </button>
            </div>
          )}

          {canPay ? (
            <button
              disabled={busy}
              onClick={onPayFine}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold py-3 text-sm cursor-pointer tabular-nums"
            >
              {busy ? 'Règlement...' : `Payer l’amende (${formatFcfa(fine.amountFcfa)})`}
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-rose-300">
                Fonds insuffisants ({formatFcfa(totalAvailable)} disponibles).
              </p>
              <button
                disabled={busy}
                onClick={onCommunityService}
                className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-extrabold py-3 text-xs cursor-pointer"
              >
                Effectuer un travail d’intérêt général pour solder l’amende
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
