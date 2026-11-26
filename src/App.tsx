import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Briefcase,
  Bus,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Hand,
  HardHat,
  Heart,
  Map as MapIcon,
  MessageCircle,
  Package,
  Pause,
  Plane,
  Send,
  Settings,
  ShieldAlert,
  Sun,
  CloudRain,
  CloudSnow,
  CloudFog,
  TrafficCone,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { ActionDrawer, DrawerTab } from './components/ActionDrawer.tsx';
import { CityMapModal } from './components/CityMapModal.tsx';
import {
  InteriorRoomHud,
  MechanicRepairModal,
  PoliceFineModal,
  ProductInspectModal,
} from './components/InteriorOverlays.tsx';
import { MinimapRadar } from './components/MinimapRadar.tsx';
import { SchoolQuizModal } from './components/SchoolQuizModal.tsx';
import { TitleAuthScreen } from './components/TitleAuthScreen.tsx';
import { TouchControls } from './components/TouchControls.tsx';
import { GAME_LOGO_URL, getCharacterPortraitUrl } from './components/locationMedia.ts';
import {
  applyJobInFirestore,
  bankActionInFirestore,
  businessActionInFirestore,
  buyItemInFirestore,
  celebrateEventInFirestore,
  completeAcceptedSocialInviteInFirestore,
  completePhysicalWorkMissionInFirestore,
  createCharacterInFirestore,
  fetchCharacterOnce,
  getSynchronizedWorldTime,
  haveChildInFirestore,
  inheritCharacterInFirestore,
  mechanicHelperShiftInFirestore,
  nurtureChildInFirestore,
  payChargeInFirestore,
  performActivityInFirestore,
  respondSocialInviteInFirestore,
  sendGlobalChatMessage,
  sendPrivateMessage,
  sendSocialInviteInFirestore,
  setOfflinePresence,
  setOnlinePresence,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeCharacter,
  subscribeChildren,
  subscribeGlobalChat,
  subscribeOnlinePresence,
  subscribePrivateMessages,
  subscribeRelationships,
  subscribeSocialInvites,
  subscribeTransactions,
  syncCharacterProgressToFirestore,
  toggleLifeModeInFirestore,
  updatePresenceMovement,
  validateSchoolQuizInFirestore,
} from './lib/firestoreGameService.ts';
import { soundEngine } from './game/audio.ts';
import {
  GameCanvas,
  NearbyInteractionTarget,
  TouchInputState,
} from './game/GameCanvas.tsx';
import {
  AGING_SPEED_MULTIPLIERS,
  BUILDING_ZONES,
  formatAge,
  formatFcfa,
  getIllnessDetails,
  getLifeStage,
  isBicycleVehicle,
  isBusVehicle,
  isCarVehicle,
  isMotorcycleVehicle,
  isPlaneVehicle,
  JOB_PHYSICAL_MISSIONS,
  JOBS,
  LIFE_STAGES,
  SHOP_CATALOG,
  type ShopCatalogItem,
  WEATHER_LABELS,
} from './shared/gameData.ts';
import type {
  ActiveWorkMission,
  AgingSpeed,
  BuildingZone,
  BusBoardingState,
  BusStopDefinition,
  CharacterData,
  ChatMessage,
  ChildRecord,
  CulturalEventId,
  Gender,
  HairStyle,
  IllnessState,
  InteriorStation,
  LifeMode,
  NpcCitizenInfo,
  NpcDialogueResult,
  NpcInteractionAction,
  OutfitStyle,
  PoliceFineState,
  PolicePursuitState,
  PoseAction,
  PrivateMessage,
  RelationshipRecord,
  RemotePlayerState,
  RepairBillState,
  ShoeStyle,
  SocialNotification,
  TrafficLightPhase,
  TransactionRecord,
  WorldTimeState,
} from './shared/types.ts';

function readStoredJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const firebaseUserRef = useRef<User | null>(null);
  firebaseUserRef.current = firebaseUser;

  const [character, setCharacter] = useState<CharacterData | null>(null);
  const characterRef = useRef<CharacterData | null>(null);
  characterRef.current = character;

  const [isPlaying, setIsPlaying] = useState(false);
  const isPlayingRef = useRef(false);
  isPlayingRef.current = isPlaying;

  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const remotePlayersRef = useRef<RemotePlayerState[]>([]);
  remotePlayersRef.current = remotePlayers;

  const [worldTime, setWorldTime] = useState<WorldTimeState>(() => getSynchronizedWorldTime());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [relationships, setRelationships] = useState<RelationshipRecord[]>([]);
  const [childrenList, setChildrenList] = useState<ChildRecord[]>([]);
  const [socialNotifs, setSocialNotifs] = useState<SocialNotification[]>([]);

  const [nearby, setNearby] = useState<NearbyInteractionTarget | null>(null);
  const nearbyRef = useRef<NearbyInteractionTarget | null>(null);
  nearbyRef.current = nearby;

  const [drawerTab, setDrawerTab] = useState<DrawerTab | null>(null);
  const [activeBuilding, setActiveBuilding] = useState<BuildingZone | null>(null);
  const [activeInteriorZone, setActiveInteriorZone] = useState<BuildingZone | null>(null);
  const activeInteriorZoneRef = useRef<BuildingZone | null>(null);
  activeInteriorZoneRef.current = activeInteriorZone;

  const [activeQuizTrack, setActiveQuizTrack] = useState<'public' | 'private' | null>(null);
  const [activeWorkMission, setActiveWorkMission] = useState<ActiveWorkMission | null>(null);
  const activeWorkMissionRef = useRef<ActiveWorkMission | null>(null);
  activeWorkMissionRef.current = activeWorkMission;

  const [nearWorkCheckpoint, setNearWorkCheckpoint] = useState(false);
  const nearWorkCheckpointRef = useRef(false);
  nearWorkCheckpointRef.current = nearWorkCheckpoint;

  const [nearestBusStop, setNearestBusStop] = useState<BusStopDefinition | null>(null);
  const [boardingBus, setBoardingBus] = useState<BusBoardingState | null>(null);
  const boardingBusRef = useRef<BusBoardingState | null>(null);
  boardingBusRef.current = boardingBus;

  const [ridingBusIndex, setRidingBusIndex] = useState<number | null>(null);
  const ridingBusIndexRef = useRef<number | null>(null);
  ridingBusIndexRef.current = ridingBusIndex;

  const [diningPartnerName, setDiningPartnerName] = useState<string | null>(null);
  const [localSpeechText, setLocalSpeechText] = useState<string | null>(null);
  const speechTimeoutRef = useRef<number | null>(null);
  const [proximityTalkDraft, setProximityTalkDraft] = useState('');

  const [inspectedItem, setInspectedItem] = useState<ShopCatalogItem | null>(null);
  const [wearingHelmet, setWearingHelmet] = useState(false);
  const [repairBill, setRepairBill] = useState<RepairBillState | null>(null);
  const repairBillRef = useRef<RepairBillState | null>(null);
  repairBillRef.current = repairBill;

  const [policePursuit, setPolicePursuit] = useState<PolicePursuitState | null>(null);
  const policePursuitRef = useRef<PolicePursuitState | null>(null);
  policePursuitRef.current = policePursuit;

  const [policeFine, setPoliceFine] = useState<PoliceFineState | null>(null);
  const policeFineRef = useRef<PoliceFineState | null>(null);
  policeFineRef.current = policeFine;

  const [trafficLightPhase, setTrafficLightPhase] = useState<TrafficLightPhase>('ns_green');
  const [overlayBusy, setOverlayBusy] = useState(false);
  const [successorName, setSuccessorName] = useState('');

  const [showMap, setShowMap] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [touchEnabled, setTouchEnabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });

  const lastSavedAgeRef = useRef<number>(0.25);
  const lastMoveSentAtRef = useRef<number>(0);
  const lastSentMoveStateRef = useRef<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    isJumping: boolean;
  } | null>(null);
  const pendingMoveTimerRef = useRef<number | null>(null);
  const lastMovePayloadRef = useRef<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    isJumping: boolean;
  } | null>(null);
  const seenChatIdsRef = useRef<Set<string>>(new Set());
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const processedAcceptedInviteIdsRef = useRef<Set<string>>(new Set());
  const seenDeclinedInviteIdsRef = useRef<Set<string>>(new Set());
  const permissionToastShownRef = useRef(false);
  const lastNpcGreetAtRef = useRef<number>(0);

  const touchInputRef = useRef<TouchInputState>({
    moveX: 0,
    moveY: 0,
    run: false,
    jumpRequested: false,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const handleBgFirestoreError = useCallback(
    (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('missing or insufficient permissions')) {
        if (!permissionToastShownRef.current) {
          permissionToastShownRef.current = true;
          showToast(
            'Synchronisation Firestore refusée : publiez les règles firestore.rules à jour dans Firebase Console.',
          );
        }
      }
    },
    [showToast],
  );

  const triggerLocalSpeechBubble = useCallback((text: string) => {
    if (speechTimeoutRef.current !== null) {
      window.clearTimeout(speechTimeoutRef.current);
    }
    setLocalSpeechText(text);
    speechTimeoutRef.current = window.setTimeout(() => {
      setLocalSpeechText(null);
      speechTimeoutRef.current = null;
    }, 6500);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  // Load/save local gameplay flags (helmet equipped, unpaid mechanic bill, unpaid police fine) per uid
  useEffect(() => {
    const uid = character?.userId;
    if (!uid) {
      setWearingHelmet(false);
      setRepairBill(null);
      setPoliceFine(null);
      setPolicePursuit(null);
      setActiveInteriorZone(null);
      setInspectedItem(null);
      return;
    }
    const ownsHelmet = character.inventory.some((i) => i.id === 'casque_moto' && i.quantity > 0);
    const savedHelmet = readStoredJson<boolean>(`uvsf_helmet_${uid}`, false);
    setWearingHelmet(ownsHelmet && savedHelmet);
    const savedBill = readStoredJson<RepairBillState | null>(`uvsf_bill_${uid}`, null);
    setRepairBill(savedBill);
    const savedFine = readStoredJson<PoliceFineState | null>(`uvsf_fine_${uid}`, null);
    setPoliceFine(savedFine);
  }, [character?.userId]);

  useEffect(() => {
    const uid = character?.userId;
    if (!uid) return;
    try {
      window.localStorage.setItem(`uvsf_helmet_${uid}`, JSON.stringify(wearingHelmet));
    } catch {
      // Ignore storage quota issues
    }
  }, [character?.userId, wearingHelmet]);

  useEffect(() => {
    const uid = character?.userId;
    if (!uid) return;
    try {
      if (repairBill) {
        window.localStorage.setItem(`uvsf_bill_${uid}`, JSON.stringify(repairBill));
      } else {
        window.localStorage.removeItem(`uvsf_bill_${uid}`);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [character?.userId, repairBill]);

  useEffect(() => {
    const uid = character?.userId;
    if (!uid) return;
    try {
      if (policeFine) {
        window.localStorage.setItem(`uvsf_fine_${uid}`, JSON.stringify(policeFine));
      } else {
        window.localStorage.removeItem(`uvsf_fine_${uid}`);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [character?.userId, policeFine]);

  // Repair progress completion timer when towed to Mechanic
  useEffect(() => {
    if (!repairBill || repairBill.repaired) return;
    const t = window.setTimeout(() => {
      soundEngine.playRepairTools();
      setRepairBill((prev) => (prev ? { ...prev, repaired: true } : null));
    }, 3000);
    return () => window.clearTimeout(t);
  }, [repairBill?.repaired, Boolean(repairBill)]);

  // Periodic police siren while actively chased
  useEffect(() => {
    if (!isPlaying || !policePursuit || activeInteriorZone) return;
    const id = window.setInterval(() => {
      soundEngine.playPoliceSiren();
    }, 3600);
    return () => window.clearInterval(id);
  }, [isPlaying, Boolean(policePursuit), Boolean(activeInteriorZone)]);

  // Synchronized global day/night & weather clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setWorldTime(getSynchronizedWorldTime());
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = subscribeAuth(async (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
      if (!u) {
        setIsPlaying(false);
        setCharacter(null);
        setRemotePlayers([]);
        setTransactions([]);
        setRelationships([]);
        setChildrenList([]);
        setChatMessages([]);
        setSocialNotifs([]);
        return;
      }

      try {
        const existingChar = await fetchCharacterOnce(u.uid);
        setCharacter(existingChar);
        if (existingChar) {
          lastSavedAgeRef.current = existingChar.ageYears;
        }
      } catch (err) {
        showToast(
          err instanceof Error
            ? 'Impossible de charger votre personnage depuis Firestore.'
            : 'Erreur de chargement Firestore.',
        );
      }
    });
    return () => unsub();
  }, [showToast]);

  // Keep character profile synced from Firestore without fighting active 60fps simulation ticks
  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = subscribeCharacter(firebaseUser.uid, (remoteChar) => {
      if (!remoteChar) return;
      setCharacter((prev) => {
        if (!prev || !isPlayingRef.current) {
          lastSavedAgeRef.current = remoteChar.ageYears;
          return remoteChar;
        }
        return {
          ...prev,
          money: remoteChar.money,
          bankSavings: remoteChar.bankSavings,
          educationLevel: remoteChar.educationLevel,
          schoolType: remoteChar.schoolType,
          housingType: remoteChar.housingType,
          lifeMode: remoteChar.lifeMode,
          illness: remoteChar.illness,
          generation: remoteChar.generation,
          isDeceased: remoteChar.isDeceased,
          deathReason: remoteChar.deathReason,
          jobId: remoteChar.jobId,
          businessName: remoteChar.businessName,
          businessLevel: remoteChar.businessLevel,
          investments: remoteChar.investments,
          inventory: remoteChar.inventory,
          properties: remoteChar.properties,
          vehicles: remoteChar.vehicles,
          drivingVehicleId: remoteChar.drivingVehicleId,
          outfitColor: remoteChar.outfitColor,
          outfitStyle: remoteChar.outfitStyle,
          shoeColor: remoteChar.shoeColor,
          shoeStyle: remoteChar.shoeStyle,
          photoUrl: remoteChar.photoUrl,
          agingSpeed: remoteChar.agingSpeed,
          spouseUserId: remoteChar.spouseUserId,
          spouseName: remoteChar.spouseName,
        };
      });
    });
    return () => unsub();
  }, [firebaseUser?.uid]);

  // Save character progress to Firestore
  const saveProgress = useCallback(
    async (silent = true) => {
      const char = characterRef.current;
      if (!char || !firebaseUserRef.current) return;
      try {
        await syncCharacterProgressToFirestore(char, lastSavedAgeRef.current);
        lastSavedAgeRef.current = char.ageYears;
        if (!silent) {
          soundEngine.playChime();
          showToast('Progression sauvegardée sur Firestore.');
        }
      } catch (err) {
        if (!silent) showToast((err as Error).message);
      }
    },
    [showToast],
  );

  // Periodic Auto-save every 10 seconds while playing
  useEffect(() => {
    if (!isPlaying || !firebaseUser || !character) return;
    const id = window.setInterval(() => {
      void saveProgress(true);
    }, 10000);
    return () => window.clearInterval(id);
  }, [isPlaying, firebaseUser?.uid, Boolean(character), saveProgress]);

  // Firestore Real-Time Multiplayer Subscriptions
  useEffect(() => {
    const uid = firebaseUser?.uid;
    const charId = character?.userId;
    if (!isPlaying || !uid || !charId || !characterRef.current) {
      setRemotePlayers([]);
      return;
    }

    let cancelled = false;
    void setOnlinePresence(characterRef.current).catch(handleBgFirestoreError);

    const unsubTx = subscribeTransactions(uid, setTransactions);
    const unsubRel = subscribeRelationships(uid, setRelationships);
    const unsubChildren = subscribeChildren(uid, setChildrenList);
    const unsubPm = subscribePrivateMessages(uid, (pms) => {
      if (!cancelled) setPrivateMessages(pms);
    });
    const unsubPresence = subscribeOnlinePresence(uid, (players) => {
      if (!cancelled) setRemotePlayers(players);
    });

    const unsubChat = subscribeGlobalChat((msgs) => {
      if (cancelled) return;
      setChatMessages(msgs);
      const isInitialLoad = seenChatIdsRef.current.size === 0;
      for (const m of msgs) {
        if (!seenChatIdsRef.current.has(m.id)) {
          seenChatIdsRef.current.add(m.id);
          if (!isInitialLoad && m.userId !== uid) {
            soundEngine.playVoiceChirp(25);
          }
        }
      }
    });

    const unsubInvites = subscribeSocialInvites(uid, {
      onPendingIncoming: (notifs) => {
        if (cancelled) return;
        for (const n of notifs) {
          if (!seenNotifIdsRef.current.has(n.id)) {
            seenNotifIdsRef.current.add(n.id);
            soundEngine.playChime();
          }
        }
        setSocialNotifs(notifs);
      },
      onAcceptedOutgoing: (accepted) => {
        if (cancelled) return;
        for (const inv of accepted) {
          if (processedAcceptedInviteIdsRef.current.has(inv.id)) continue;
          processedAcceptedInviteIdsRef.current.add(inv.id);
          void completeAcceptedSocialInviteInFirestore({
            myUid: uid,
            inviteId: inv.id,
            toUid: inv.toUid,
            toName: inv.toName,
            kind: inv.kind,
          })
            .then((msg) => {
              soundEngine.playChime();
              showToast(msg);
              if (inv.kind === 'restaurant') {
                const restoZone = BUILDING_ZONES.find((z) => z.category === 'restaurant');
                if (restoZone) {
                  setDiningPartnerName(inv.toName);
                  setActiveInteriorZone(restoZone);
                  setDrawerTab(null);
                  setShowMap(false);
                }
              }
            })
            .catch(handleBgFirestoreError);
        }
      },
      onDeclinedOutgoing: (declined) => {
        if (cancelled) return;
        for (const inv of declined) {
          if (seenDeclinedInviteIdsRef.current.has(inv.id)) continue;
          seenDeclinedInviteIdsRef.current.add(inv.id);
          showToast(`${inv.toName} a décliné votre invitation.`);
        }
      },
    });

    const onBeforeUnload = () => {
      void setOfflinePresence(uid);
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      cancelled = true;
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (pendingMoveTimerRef.current !== null) {
        window.clearTimeout(pendingMoveTimerRef.current);
        pendingMoveTimerRef.current = null;
      }
      unsubTx();
      unsubRel();
      unsubChildren();
      unsubPm();
      unsubPresence();
      unsubChat();
      unsubInvites();
      void setOfflinePresence(uid);
    };
  }, [isPlaying, firebaseUser?.uid, character?.userId, showToast, handleBgFirestoreError]);

  const handleHudTick = useCallback(
    (patch: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      ageYears: number;
      needs: CharacterData['needs'];
    }) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          x: patch.x,
          y: patch.y,
          z: patch.z,
          yaw: patch.yaw,
          ageYears: patch.ageYears,
          needs: patch.needs,
        };
      });
    },
    [],
  );

  // Throttled Firestore presence update (~220ms when moving, 15s heartbeat when idle)
  const handleEmitMove = useCallback(
    (state: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      speed: number;
      isJumping: boolean;
    }) => {
      const char = characterRef.current;
      const uid = firebaseUserRef.current?.uid;
      if (!char || !uid || !isPlayingRef.current) return;

      const prev = lastSentMoveStateRef.current;
      const now = Date.now();
      const elapsed = now - lastMoveSentAtRef.current;
      const changed =
        !prev ||
        Math.abs(prev.x - state.x) > 0.03 ||
        Math.abs(prev.y - state.y) > 0.03 ||
        Math.abs(prev.z - state.z) > 0.03 ||
        Math.abs(prev.yaw - state.yaw) > 0.03 ||
        Math.abs(prev.speed - state.speed) > 0.1 ||
        prev.isJumping !== state.isJumping;

      if (!changed && elapsed < 15000) {
        return;
      }

      lastMovePayloadRef.current = state;

      const flush = () => {
        const latest = lastMovePayloadRef.current;
        const c = characterRef.current;
        if (!latest || !c || !isPlayingRef.current) return;
        lastMoveSentAtRef.current = Date.now();
        lastSentMoveStateRef.current = { ...latest };
        void updatePresenceMovement(
          uid,
          {
            ...latest,
            ageYears: c.ageYears,
            outfitColor: c.outfitColor,
            drivingVehicleId: c.drivingVehicleId,
          },
          c,
        ).catch(handleBgFirestoreError);
      };

      if (elapsed >= 220) {
        if (pendingMoveTimerRef.current !== null) {
          window.clearTimeout(pendingMoveTimerRef.current);
          pendingMoveTimerRef.current = null;
        }
        flush();
      } else if (pendingMoveTimerRef.current === null) {
        pendingMoveTimerRef.current = window.setTimeout(() => {
          pendingMoveTimerRef.current = null;
          flush();
        }, 220 - elapsed);
      }
    },
    [handleBgFirestoreError],
  );

  const handleNurtureChild = useCallback(async () => {
    const char = characterRef.current;
    if (!char) return;
    try {
      const res = await nurtureChildInFirestore(char);
      setCharacter(res.character);
      characterRef.current = res.character;
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  }, [showToast]);

  const handleActivity = useCallback(
    async (action: string, itemId?: string) => {
      const char = characterRef.current;
      if (!char) return;
      if (action === 'study_public' || action === 'study_private') {
        const stg = LIFE_STAGES[getLifeStage(char.ageYears, char.lifeMode)];
        if (!stg.canStudy) {
          showToast('Vous devez atteindre 4 ans (Enfant) pour étudier.');
          return;
        }
        if (action === 'study_private' && char.money < 15000) {
          showToast('Fonds insuffisants pour l’Institut Privé (15 000 FCFA).');
          return;
        }
        setDrawerTab(null);
        setActiveQuizTrack(action === 'study_private' ? 'private' : 'public');
        return;
      }
      try {
        const res = await performActivityInFirestore(char, action, itemId);
        setCharacter(res.character);
        characterRef.current = res.character;
        if (res.character.outfitColor !== char.outfitColor) {
          void updatePresenceMovement(
            char.userId,
            {
              x: res.character.x,
              y: res.character.y,
              z: res.character.z,
              yaw: res.character.yaw,
              speed: 0,
              isJumping: false,
              outfitColor: res.character.outfitColor,
            },
            res.character,
          ).catch(handleBgFirestoreError);
        }
        soundEngine.playChime();
        showToast(res.feedback);
      } catch (err) {
        showToast((err as Error).message);
      }
    },
    [showToast, handleBgFirestoreError],
  );

  const handleCompleteSchoolQuiz = async (score: number, total: number) => {
    const char = characterRef.current;
    const track = activeQuizTrack;
    if (!char || !track) return;
    try {
      setOverlayBusy(true);
      const res = await validateSchoolQuizInFirestore({ char, track, score, total });
      setCharacter(res.character);
      characterRef.current = res.character;
      setActiveQuizTrack(null);
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setOverlayBusy(false);
    }
  };

  const handlePerformWorkCheckpoint = useCallback(() => {
    const mission = activeWorkMissionRef.current;
    const char = characterRef.current;
    if (!mission || mission.isAnimatingWork || !char) return;

    setActiveWorkMission((prev) => (prev ? { ...prev, isAnimatingWork: true } : null));
    setCharacter((prev) => (prev ? { ...prev, poseAction: 'work' } : prev));
    soundEngine.playRepairTools();

    window.setTimeout(async () => {
      const latestChar = characterRef.current;
      const latestMission = activeWorkMissionRef.current;
      if (!latestChar || !latestMission) return;

      const resetPoseChar: CharacterData = { ...latestChar, poseAction: 'auto' };
      setCharacter(resetPoseChar);
      characterRef.current = resetPoseChar;

      const nextStep = latestMission.stepIndex + 1;
      if (nextStep < latestMission.checkpoints.length) {
        setActiveWorkMission({
          ...latestMission,
          stepIndex: nextStep,
          isAnimatingWork: false,
        });
        soundEngine.playChime();
        showToast(
          `Étape ${nextStep}/${latestMission.checkpoints.length} terminée ! Prochaine étape : ${latestMission.checkpoints[nextStep].label}`,
        );
      } else {
        setActiveWorkMission(null);
        try {
          const res = await completePhysicalWorkMissionInFirestore(resetPoseChar);
          setCharacter(res.character);
          characterRef.current = res.character;
          soundEngine.playCoin();
          showToast(res.feedback);
        } catch (err) {
          showToast((err as Error).message);
        }
      }
    }, 2200);
  }, [showToast]);

  const handleBoardOrExitBus = useCallback(() => {
    const char = characterRef.current;
    if (!char) return;
    if (ridingBusIndexRef.current !== null) {
      setRidingBusIndex(null);
      soundEngine.playChime();
      showToast('Vous êtes descendu du bus SOTRACO.');
      return;
    }
    const b = boardingBusRef.current;
    if (!b) return;
    if (char.drivingVehicleId) {
      const dismount: CharacterData = { ...char, drivingVehicleId: null };
      setCharacter(dismount);
      characterRef.current = dismount;
    }
    setActiveInteriorZone(null);
    setRidingBusIndex(b.busIndex);
    soundEngine.playChime();
    showToast('Vous êtes monté à bord du Bus SOTRACO !');
  }, [showToast]);

  const handleNpcAction = useCallback(
    (npc: NpcCitizenInfo, action: NpcInteractionAction) => {
      triggerLocalSpeechBubble(
        action === 'greet' ? 'Bonjour !' : 'Excusez-moi, quelle heure est-il ?',
      );
      window.dispatchEvent(
        new CustomEvent('uvsf:npc-interact', {
          detail: { npcId: npc.id, action },
        }),
      );
    },
    [triggerLocalSpeechBubble],
  );

  const handleNpcDialogue = useCallback(
    (res: NpcDialogueResult) => {
      soundEngine.playChime();
      showToast(`${res.npcName} (${res.npcRole}) : « ${res.reply} »`);
      if (res.action === 'greet' && Date.now() - lastNpcGreetAtRef.current > 8000) {
        lastNpcGreetAtRef.current = Date.now();
        setCharacter((prev) => {
          if (!prev) return prev;
          const nextNeeds = {
            ...prev.needs,
            happiness: Math.min(100, prev.needs.happiness + 2),
          };
          const next = { ...prev, needs: nextNeeds };
          characterRef.current = next;
          return next;
        });
      }
    },
    [showToast],
  );

  // Keyboard shortcuts for HUD dock (`H`), interactions (`E` / `T`), & Escape to close drawers / exit interior
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (!isPlaying) return;
      if (e.code === 'KeyH') {
        setDockCollapsed((v) => !v);
      } else if (e.code === 'Escape') {
        if (inspectedItem) setInspectedItem(null);
        else if (drawerTab) setDrawerTab(null);
        else if (showMap) setShowMap(false);
        else if (activeQuizTrack) setActiveQuizTrack(null);
        else if (activeInteriorZone && !repairBillRef.current) setActiveInteriorZone(null);
      } else if (e.code === 'KeyT' && !e.repeat) {
        if (
          inspectedItem ||
          drawerTab ||
          showMap ||
          activeQuizTrack ||
          repairBillRef.current ||
          policeFineRef.current
        ) {
          return;
        }
        if (nearbyRef.current?.type === 'npc' && nearbyRef.current.npc) {
          handleNpcAction(nearbyRef.current.npc, 'ask_time');
        }
      } else if (e.code === 'KeyE' && !e.repeat) {
        if (
          inspectedItem ||
          drawerTab ||
          showMap ||
          activeQuizTrack ||
          repairBillRef.current ||
          policeFineRef.current
        ) {
          return;
        }
        if (
          nearWorkCheckpointRef.current &&
          activeWorkMissionRef.current &&
          !activeWorkMissionRef.current.isAnimatingWork
        ) {
          handlePerformWorkCheckpoint();
        } else if (!nearbyRef.current && (boardingBusRef.current || ridingBusIndexRef.current !== null)) {
          handleBoardOrExitBus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isPlaying,
    drawerTab,
    showMap,
    inspectedItem,
    activeInteriorZone,
    activeQuizTrack,
    handlePerformWorkCheckpoint,
    handleBoardOrExitBus,
    handleNpcAction,
  ]);

  const handleInteractStation = useCallback(
    (station: InteriorStation) => {
      if (station.kind === 'exit') {
        soundEngine.playChime();
        setActiveInteriorZone(null);
        setDiningPartnerName(null);
        return;
      }
      if (station.kind === 'product' && station.itemId) {
        const item = SHOP_CATALOG.find((c) => c.id === station.itemId);
        if (item) {
          soundEngine.playChime();
          setInspectedItem(item);
        }
        return;
      }
      if (station.kind === 'repair') {
        soundEngine.playChime();
        if (!repairBillRef.current && activeInteriorZoneRef.current) {
          setActiveBuilding(activeInteriorZoneRef.current);
          setDrawerTab('building');
        }
        return;
      }
      if (station.kind === 'child') {
        void handleNurtureChild();
        return;
      }
      if (station.kind === 'service') {
        if (station.actionId === 'open_drawer' && activeInteriorZoneRef.current) {
          soundEngine.playChime();
          setActiveBuilding(activeInteriorZoneRef.current);
          setDrawerTab('building');
        } else if (station.actionId) {
          void handleActivity(station.actionId);
        }
      }
    },
    [handleActivity, handleNurtureChild],
  );

  const handleInteract = useCallback(
    (target: NearbyInteractionTarget) => {
      if (target.type === 'npc' && target.npc) {
        handleNpcAction(target.npc, 'greet');
        return;
      }
      soundEngine.playChime();
      if (target.type === 'station' && target.station) {
        handleInteractStation(target.station);
      } else if (target.type === 'child') {
        void handleNurtureChild();
      } else if (target.type === 'building' && target.building) {
        if (target.building.category === 'park') {
          setActiveBuilding(target.building);
          setDrawerTab('building');
        } else {
          setDrawerTab(null);
          setShowMap(false);
          if (target.building.category !== 'restaurant') {
            setDiningPartnerName(null);
          }
          setActiveInteriorZone(target.building);
          showToast(`Bienvenue à l'intérieur : ${target.building.name}`);
        }
      } else if (target.type === 'player') {
        setDrawerTab('social');
      }
    },
    [handleInteractStation, handleNpcAction, handleNurtureChild, showToast],
  );

  const handlePlayerCrash = useCallback(
    (info: { vehicleKind: 'car' | 'moto'; speed: number }) => {
      if (repairBillRef.current) return;
      const char = characterRef.current;
      if (!char) return;
      const vehicleId = char.drivingVehicleId || (info.vehicleKind === 'car' ? 'voiture_berline' : 'moto_jakarta');
      const vehicleInfo = SHOP_CATALOG.find((c) => c.id === vehicleId);
      const mechanicZone = BUILDING_ZONES.find((z) => z.category === 'mechanic') ?? BUILDING_ZONES[0];

      const billAmount =
        info.vehicleKind === 'car'
          ? 25000 + Math.round(info.speed * 600)
          : 9000 + Math.round(info.speed * 350);

      // Disembark vehicle cleanly and tow to mechanic workshop
      const nextChar: CharacterData = {
        ...char,
        drivingVehicleId: null,
        x: mechanicZone.interactX,
        y: 0,
        z: mechanicZone.interactZ,
      };
      setCharacter(nextChar);
      characterRef.current = nextChar;
      window.dispatchEvent(
        new CustomEvent('uvsf:teleport', {
          detail: { x: mechanicZone.interactX, z: mechanicZone.interactZ },
        }),
      );
      void syncCharacterProgressToFirestore(nextChar, lastSavedAgeRef.current).catch(handleBgFirestoreError);

      setPolicePursuit(null);
      setDrawerTab(null);
      setShowMap(false);
      setInspectedItem(null);
      setActiveInteriorZone(mechanicZone);
      soundEngine.playRepairTools();

      setRepairBill({
        vehicleId,
        vehicleName: vehicleInfo?.name || 'Votre véhicule',
        reason: `Collision routière à ${Math.round(info.speed * 4)} km/h — Remorquage d’urgence`,
        amountFcfa: billAmount,
        repaired: false,
      });
      showToast('Accident ! Remorquage automatique vers l’Atelier Mécanicien.');
    },
    [showToast, handleBgFirestoreError],
  );

  const handlePoliceViolation = useCallback(
    (reason: 'red_light' | 'no_helmet') => {
      if (policeFineRef.current || repairBillRef.current) return;
      const nextPursuit: PolicePursuitState =
        reason === 'red_light'
          ? {
              reason: 'red_light',
              title: 'Feu rouge grillé !',
              fineFcfa: 10000,
              startedAt: Date.now(),
            }
          : {
              reason: 'no_helmet',
              title: 'Conduite à moto sans casque !',
              fineFcfa: 5000,
              startedAt: Date.now(),
            };
      setPolicePursuit((prev) => {
        if (prev?.reason === 'red_light' && reason === 'no_helmet') return prev;
        return nextPursuit;
      });
      soundEngine.playPoliceSiren();
      showToast(`POLICE : ${nextPursuit.title} La patrouille vous poursuit !`);
    },
    [showToast],
  );

  const handlePoliceCaught = useCallback(() => {
    const pursuit = policePursuitRef.current;
    if (!pursuit || policeFineRef.current) return;
    setPolicePursuit(null);
    soundEngine.playPoliceSiren();
    setPoliceFine({
      reason: pursuit.reason,
      title: pursuit.title,
      description:
        pursuit.reason === 'red_light'
          ? 'Vous avez franchi un carrefour alors que le feu tricolore était rouge. Le respect du code de la route est obligatoire.'
          : 'Le port du casque intégral est obligatoire à moto et mototaxi. Procurez-vous un casque à l’Atelier ou au Marché.',
      amountFcfa: pursuit.fineFcfa,
    });
  }, []);

  const handleContractIllness = useCallback(
    (illness: IllnessState) => {
      setCharacter((prev) => {
        if (!prev || prev.illness) return prev;
        const next = { ...prev, illness };
        characterRef.current = next;
        void syncCharacterProgressToFirestore(next, lastSavedAgeRef.current).catch(handleBgFirestoreError);
        return next;
      });
      soundEngine.playChime();
      showToast(`Vous êtes tombé malade : ${illness.name}. Consultez vite au CSPS !`);
    },
    [showToast, handleBgFirestoreError],
  );

  const handleCharacterDeceased = useCallback(
    (reason: string) => {
      setCharacter((prev) => {
        if (!prev || prev.isDeceased) return prev;
        const next = { ...prev, isDeceased: true, deathReason: reason };
        characterRef.current = next;
        void syncCharacterProgressToFirestore(next, lastSavedAgeRef.current).catch(handleBgFirestoreError);
        return next;
      });
    },
    [handleBgFirestoreError],
  );

  const handleUpdatePose = useCallback((pose: PoseAction) => {
    setCharacter((prev) => {
      if (!prev || prev.poseAction === pose) return prev;
      return { ...prev, poseAction: pose };
    });
  }, []);

  const handleCreateCharacter = async (payload: {
    name: string;
    familyName: string;
    lifeMode: LifeMode;
    photoUrl: string | null;
    gender: Gender;
    faceStyle: number;
    hairStyle: HairStyle;
    outfitStyle: OutfitStyle;
    shoeStyle: ShoeStyle;
    shoeColor: string;
    skinColor: string;
    hairColor: string;
    outfitColor: string;
    eyeColor: string;
  }): Promise<CharacterData> => {
    const user = firebaseUserRef.current;
    if (!user) throw new Error('Connectez-vous avec Google avant de créer votre personnage.');
    const created = await createCharacterInFirestore({
      user,
      ...payload,
    });
    lastSavedAgeRef.current = created.ageYears;
    setCharacter(created);
    setIsPlaying(true);
    return created;
  };

  const handleApplyJob = async (jobId: string) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      const res = await applyJobInFirestore(char, jobId);
      setCharacter(res.character);
      characterRef.current = res.character;
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleWorkShift = async () => {
    const char = characterRef.current;
    if (!char || !char.jobId) return;
    const job = JOBS.find((j) => j.id === char.jobId);
    const missionCfg = JOB_PHYSICAL_MISSIONS[char.jobId];
    if (!job || !missionCfg) {
      showToast('Choisissez d’abord un métier disponible.');
      return;
    }
    setActiveInteriorZone(null);
    setDrawerTab(null);
    setShowMap(false);
    setActiveWorkMission({
      jobId: job.id,
      jobTitle: job.title,
      payPerShift: job.payPerShift + char.educationLevel * 1500,
      stepIndex: 0,
      checkpoints: missionCfg.checkpoints,
      isAnimatingWork: false,
    });
    soundEngine.playChime();
    showToast(`Mission lancée ! Rendez-vous au repère doré : ${missionCfg.checkpoints[0].label}`);
  };

  const handleBuyItem = async (itemId: string, equipAfter = false) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      setOverlayBusy(true);
      const res = await buyItemInFirestore(char, itemId);
      setCharacter(res.character);
      characterRef.current = res.character;
      if (itemId === 'casque_moto' && equipAfter) {
        setWearingHelmet(true);
      }
      void updatePresenceMovement(
        char.userId,
        {
          x: res.character.x,
          y: res.character.y,
          z: res.character.z,
          yaw: res.character.yaw,
          speed: 0,
          isJumping: false,
          outfitColor: res.character.outfitColor,
          drivingVehicleId: res.character.drivingVehicleId,
        },
        res.character,
      ).catch(handleBgFirestoreError);
      soundEngine.playPayment();
      showToast(res.feedback);
      setInspectedItem(null);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setOverlayBusy(false);
    }
  };

  const handleToggleHelmet = () => {
    const char = characterRef.current;
    if (!char) return;
    const ownsHelmet = char.inventory.some((i) => i.id === 'casque_moto' && i.quantity > 0);
    if (!ownsHelmet) {
      const helmetItem = SHOP_CATALOG.find((c) => c.id === 'casque_moto');
      if (helmetItem) {
        setInspectedItem(helmetItem);
      }
      showToast('Achetez d’abord un Casque Intégral Moto (8 500 FCFA).');
      return;
    }
    setWearingHelmet((prev) => {
      const next = !prev;
      soundEngine.playChime();
      showToast(next ? 'Casque intégral mis sur la tête !' : 'Casque retiré.');
      return next;
    });
  };

  const handlePayRepairBill = async () => {
    const char = characterRef.current;
    const bill = repairBillRef.current;
    if (!char || !bill) return;
    try {
      setOverlayBusy(true);
      const res = await payChargeInFirestore(
        char,
        bill.amountFcfa,
        `Réparation mécanicien (${bill.vehicleName})`,
      );
      setCharacter(res.character);
      characterRef.current = res.character;
      setRepairBill(null);
      soundEngine.playPayment();
      showToast(`${res.feedback} Vous pouvez ressortir de l’atelier.`);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setOverlayBusy(false);
    }
  };

  const handleWorkOffRepairBill = async () => {
    const char = characterRef.current;
    const bill = repairBillRef.current;
    if (!char || !bill) return;
    try {
      setOverlayBusy(true);
      const res = await mechanicHelperShiftInFirestore(char, bill.amountFcfa);
      setCharacter(res.character);
      characterRef.current = res.character;
      setRepairBill(null);
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setOverlayBusy(false);
    }
  };

  const handlePayPoliceFine = async () => {
    const char = characterRef.current;
    const fine = policeFineRef.current;
    if (!char || !fine) return;
    try {
      setOverlayBusy(true);
      const res = await payChargeInFirestore(char, fine.amountFcfa, `Amende Police : ${fine.title}`);
      setCharacter(res.character);
      characterRef.current = res.character;
      setPoliceFine(null);
      soundEngine.playPayment();
      showToast(`${res.feedback} Respectez le code de la route !`);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setOverlayBusy(false);
    }
  };

  const handleCommunityServiceFine = async () => {
    const char = characterRef.current;
    const fine = policeFineRef.current;
    if (!char || !fine) return;
    try {
      setOverlayBusy(true);
      const res = await mechanicHelperShiftInFirestore(char, fine.amountFcfa);
      setCharacter(res.character);
      characterRef.current = res.character;
      setPoliceFine(null);
      soundEngine.playChime();
      showToast(`Travail d’intérêt général accompli pour solder l’amende (${fine.title}).`);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setOverlayBusy(false);
    }
  };

  const handleBuyAndEquipHelmetFromFine = async () => {
    const char = characterRef.current;
    if (!char) return;
    try {
      setOverlayBusy(true);
      const res = await buyItemInFirestore(char, 'casque_moto');
      setCharacter(res.character);
      characterRef.current = res.character;
      setWearingHelmet(true);
      soundEngine.playPayment();
      showToast('Casque Moto acheté et mis !');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setOverlayBusy(false);
    }
  };

  const handleBankAction = async (
    mode: 'deposit' | 'withdraw' | 'invest' | 'harvest_investments',
    amount?: number,
  ) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      const res = await bankActionInFirestore(char, mode, amount);
      setCharacter(res.character);
      characterRef.current = res.character;
      soundEngine.playCoin();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleBusinessAction = async (
    mode: 'create' | 'collect' | 'upgrade',
    businessName?: string,
  ) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      const res = await businessActionInFirestore(char, mode, businessName);
      setCharacter(res.character);
      characterRef.current = res.character;
      soundEngine.playCoin();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleToggleDrive = async (vehicleId: string | null) => {
    const char = characterRef.current;
    if (!char) return;
    if (repairBillRef.current) {
      showToast('Réglez d’abord la facture de réparation chez le mécanicien.');
      return;
    }
    if (vehicleId && activeInteriorZoneRef.current) {
      setActiveInteriorZone(null);
    }
    const updated = { ...char, drivingVehicleId: vehicleId };
    setCharacter(updated);
    characterRef.current = updated;
    await saveProgress(true);
    void updatePresenceMovement(
      char.userId,
      {
        x: updated.x,
        y: updated.y,
        z: updated.z,
        yaw: updated.yaw,
        speed: 0,
        isJumping: false,
        drivingVehicleId: vehicleId,
      },
      updated,
    ).catch(handleBgFirestoreError);
    soundEngine.playChime();
    if (vehicleId && isMotorcycleVehicle(vehicleId) && !wearingHelmet) {
      showToast('Attention : mettez votre Casque Moto pour éviter la police !');
    } else {
      showToast(vehicleId ? 'Vous êtes au volant ! Respectez les feux tricolores.' : 'Vous marchez à pied.');
    }
  };

  const handleChangeAgingSpeed = async (speed: AgingSpeed) => {
    const char = characterRef.current;
    if (!char) return;
    const updated = { ...char, agingSpeed: speed };
    setCharacter(updated);
    characterRef.current = updated;
    await saveProgress(true);
    showToast(`Vieillissement : ${AGING_SPEED_MULTIPLIERS[speed].label}`);
  };

  const handleToggleLifeMode = async (mode: LifeMode) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      const res = await toggleLifeModeInFirestore(char, mode);
      setCharacter(res.character);
      characterRef.current = res.character;
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleCelebrateEvent = async (eventId: CulturalEventId) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      const res = await celebrateEventInFirestore(char, eventId);
      setCharacter(res.character);
      characterRef.current = res.character;
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleInherit = async (heirChild: ChildRecord | null) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      setOverlayBusy(true);
      const res = await inheritCharacterInFirestore({
        char,
        heirChild,
        newNameIfNoChild: successorName,
      });
      lastSavedAgeRef.current = res.character.ageYears;
      setCharacter(res.character);
      characterRef.current = res.character;
      setSuccessorName('');
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setOverlayBusy(false);
    }
  };

  const handleSocialInteract = async (
    targetUserId: string,
    kind: 'friend' | 'romance' | 'marry' | 'restaurant',
  ) => {
    const char = characterRef.current;
    if (!char) return;
    const targetPlayer = remotePlayersRef.current.find((p) => p.userId === targetUserId);
    if (!targetPlayer) {
      showToast('Ce joueur n’est plus connecté.');
      return;
    }
    try {
      const feedback = await sendSocialInviteInFirestore({
        fromChar: char,
        targetPlayer,
        kind,
      });
      soundEngine.playChime();
      showToast(feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleSocialRespond = async (notif: SocialNotification, accept: boolean) => {
    const uid = firebaseUserRef.current?.uid;
    const char = characterRef.current;
    if (!uid || !char) return;
    setSocialNotifs((prev) => prev.filter((n) => n.id !== notif.id));
    const sender = remotePlayersRef.current.find((p) => p.userId === notif.fromUserId);
    try {
      const msg = await respondSocialInviteInFirestore({
        myUid: uid,
        inviteId: notif.id,
        fromUid: notif.fromUserId,
        fromName: notif.fromName,
        kind: notif.kind,
        accept,
        myAgeYears: char.ageYears,
        myGender: char.gender,
        fromGender: sender?.gender,
      });
      if (accept && notif.kind === 'restaurant') {
        const restoZone = BUILDING_ZONES.find((z) => z.category === 'restaurant');
        if (restoZone) {
          setDiningPartnerName(notif.fromName);
          setActiveInteriorZone(restoZone);
          setDrawerTab(null);
          setShowMap(false);
        }
      }
      if (msg) {
        soundEngine.playChime();
        showToast(msg);
      }
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleHaveChild = async (childName: string) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      const res = await haveChildInFirestore(char, childName);
      setCharacter(res.character);
      characterRef.current = res.character;
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleSendChat = (msg: string) => {
    const char = characterRef.current;
    if (!char) return;
    soundEngine.playVoiceChirp(char.ageYears);
    triggerLocalSpeechBubble(msg);
    void sendGlobalChatMessage(char, msg).catch(handleBgFirestoreError);
  };

  const handleSendPrivateMessage = async (toUid: string, message: string) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      await sendPrivateMessage({ fromChar: char, toUid, message });
      soundEngine.playVoiceChirp(char.ageYears);
      triggerLocalSpeechBubble(message);
      showToast('Message privé envoyé !');
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleFastTravel = async (zone: BuildingZone) => {
    const char = characterRef.current;
    if (!char) return;
    if (repairBillRef.current) {
      showToast('Réglez d’abord la facture du mécanicien avant de partir.');
      return;
    }
    setActiveInteriorZone(null);
    const nextChar: CharacterData = {
      ...char,
      x: zone.interactX,
      y: 0,
      z: zone.interactZ,
    };
    setCharacter(nextChar);
    characterRef.current = nextChar;
    window.dispatchEvent(
      new CustomEvent('uvsf:teleport', {
        detail: { x: zone.interactX, z: zone.interactZ },
      }),
    );
    try {
      await syncCharacterProgressToFirestore(nextChar, lastSavedAgeRef.current);
      lastSavedAgeRef.current = nextChar.ageYears;
    } catch (err) {
      handleBgFirestoreError(err);
    }
    void updatePresenceMovement(
      char.userId,
      {
        x: zone.interactX,
        y: 0,
        z: zone.interactZ,
        yaw: 0,
        speed: 0,
        isJumping: false,
      },
      nextChar,
    ).catch(handleBgFirestoreError);
    setShowMap(false);
    setDrawerTab(null);
    if (zone.category !== 'park' && !nextChar.drivingVehicleId) {
      setActiveInteriorZone(zone);
      showToast(`Entré dans : ${zone.name}`);
    } else if (zone.category === 'park') {
      setActiveBuilding(zone);
      setDrawerTab('building');
      showToast(`Arrivé à : ${zone.name}`);
    } else {
      showToast(`Arrivé devant : ${zone.name} — Appuyez sur [E] pour entrer`);
    }
  };

  const handleLogout = async () => {
    const uid = firebaseUserRef.current?.uid;
    await saveProgress(true);
    if (uid) {
      await setOfflinePresence(uid);
    }
    setIsPlaying(false);
    setDrawerTab(null);
    setShowMap(false);
    setActiveInteriorZone(null);
    setInspectedItem(null);
    setCharacter(null);
    await signOutUser();
  };

  const stageKey = character ? getLifeStage(character.ageYears, character.lifeMode) : 'baby';
  const stageInfo = LIFE_STAGES[stageKey];
  const isDrivingNow = Boolean(character?.drivingVehicleId && stageInfo.canDrive && !activeInteriorZone);
  const isRidingMoto = Boolean(isDrivingNow && isMotorcycleVehicle(character?.drivingVehicleId));
  const ownsHelmet = Boolean(
    character?.inventory.some((i) => i.id === 'casque_moto' && i.quantity > 0),
  );
  const activeIllness = character ? getIllnessDetails(character.illness) : null;

  const hourFloor = Math.floor(worldTime.hourOfDay);
  const minFloor = Math.floor((worldTime.hourOfDay - hourFloor) * 60);
  const timeFormatted = `${String(hourFloor).padStart(2, '0')}:${String(minFloor).padStart(2, '0')}`;

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Isolated 3D WebGL Canvas */}
      <GameCanvas
        isPlaying={isPlaying}
        character={character}
        remotePlayers={remotePlayers}
        childrenList={childrenList}
        wearingHelmet={wearingHelmet}
        activeInteriorZone={activeInteriorZone}
        policePursuit={policePursuit}
        worldTime={worldTime}
        activeWorkCheckpoint={
          activeWorkMission ? activeWorkMission.checkpoints[activeWorkMission.stepIndex] : null
        }
        ridingBusIndex={ridingBusIndex}
        diningPartnerName={diningPartnerName}
        localSpeechText={localSpeechText}
        touchInputRef={touchInputRef}
        onHudTick={handleHudTick}
        onEmitMove={handleEmitMove}
        onNearbyChange={setNearby}
        onInteract={handleInteract}
        onExitInterior={() => {
          soundEngine.playChime();
          setActiveInteriorZone(null);
          setDiningPartnerName(null);
        }}
        onInteractStation={handleInteractStation}
        onTrafficLightChange={setTrafficLightPhase}
        onPlayerCrash={handlePlayerCrash}
        onPoliceViolation={handlePoliceViolation}
        onPoliceCaught={handlePoliceCaught}
        onContractIllness={handleContractIllness}
        onCharacterDeceased={handleCharacterDeceased}
        onUpdatePose={handleUpdatePose}
        onNearBusStopChange={setNearestBusStop}
        onBoardingBusChange={setBoardingBus}
        onNearWorkCheckpoint={setNearWorkCheckpoint}
        onNpcDialogue={handleNpcDialogue}
      />

      {/* Title Screen / Google Auth / Baby Creation */}
      {!isPlaying && (
        <TitleAuthScreen
          authReady={authReady}
          existingUser={
            firebaseUser
              ? {
                  uid: firebaseUser.uid,
                  label:
                    firebaseUser.displayName ||
                    firebaseUser.email ||
                    `Citoyen ${firebaseUser.uid.slice(0, 6)}`,
                  email: firebaseUser.email,
                  photoURL: firebaseUser.photoURL,
                }
              : null
          }
          hasCharacter={Boolean(character)}
          onGoogleSignIn={async () => {
            await signInWithGoogle();
          }}
          onCreateCharacter={handleCreateCharacter}
          onStartPlaying={() => {
            if (character) setIsPlaying(true);
          }}
          onLogout={handleLogout}
        />
      )}

      {/* Active Gameplay Minimal Low-Occlusion HUD */}
      {isPlaying && character && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
          {/* Top Bar */}
          <div className="flex items-start justify-between gap-2">
            {/* Top-Left Portrait & Citizen Status */}
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-slate-950/88 border border-sky-400/40 px-3.5 py-2.5 shadow-xl">
              <img
                src={character.photoUrl || getCharacterPortraitUrl(character.ageYears, character.gender)}
                alt={character.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover object-top border-2 border-sky-300 shrink-0 bg-sky-950"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white text-sm">
                    {character.name} {character.familyName}
                  </span>
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded-md text-slate-950"
                    style={{ backgroundColor: stageInfo.badgeColor }}
                  >
                    {stageInfo.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 tabular-nums">
                    <img
                      src={GAME_LOGO_URL}
                      alt="Vie Sans Fin"
                      referrerPolicy="no-referrer"
                      className="h-3.5 w-6 object-contain rounded-sm"
                    />
                    {formatAge(character.ageYears)}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs tabular-nums flex-wrap">
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <Coins className="w-3.5 h-3.5" />
                    {formatFcfa(character.money)}
                  </span>
                  <span className="flex items-center gap-1 text-rose-400 font-semibold">
                    <Heart className="w-3.5 h-3.5" />
                    {Math.round(character.needs.health)}%
                  </span>
                  {activeIllness && (
                    <button
                      onClick={() => {
                        const clinic = BUILDING_ZONES.find((z) => z.category === 'clinic');
                        if (clinic) {
                          setActiveBuilding(clinic);
                          setDrawerTab('building');
                        }
                      }}
                      className="flex items-center gap-1 rounded-md bg-rose-600/90 hover:bg-rose-500 text-white font-bold px-2 py-0.5 text-[11px] cursor-pointer"
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {activeIllness.name}
                    </button>
                  )}
                  <select
                    aria-label="Vitesse du vieillissement"
                    value={character.agingSpeed}
                    onChange={(e) => handleChangeAgingSpeed(e.target.value as AgingSpeed)}
                    className="rounded-md bg-slate-900 border border-slate-700 px-1.5 py-0.5 text-[11px] text-slate-200 cursor-pointer"
                  >
                    {(Object.keys(AGING_SPEED_MULTIPLIERS) as AgingSpeed[]).map((spd) => (
                      <option key={spd} value={spd}>
                        Âge: {AGING_SPEED_MULTIPLIERS[spd].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Top-Right Calendar, Minimap Radar & Pause */}
            <div className="pointer-events-auto flex items-start gap-2.5">
              <div className="flex items-center gap-2 rounded-xl bg-slate-950/88 border border-slate-700/80 px-3 py-2 shadow-lg text-xs">
                <span className="hidden sm:inline text-slate-300 tabular-nums">
                  An {worldTime.year} · J{worldTime.dayOfYear}
                </span>
                <span className="font-bold text-white tabular-nums">{timeFormatted}</span>
                <span className="text-sky-300" title={`Météo : ${WEATHER_LABELS[worldTime.weather].label}`}>
                  {worldTime.weather === 'rain' ? (
                    <CloudRain className="w-4 h-4" />
                  ) : worldTime.weather === 'snow' ? (
                    <CloudSnow className="w-4 h-4 text-slate-100" />
                  ) : worldTime.weather === 'fog' ? (
                    <CloudFog className="w-4 h-4 text-slate-300" />
                  ) : worldTime.weather === 'harmattan' ? (
                    <Wind className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-300" />
                  )}
                </span>
                <span className="flex items-center gap-1 text-violet-300 font-semibold tabular-nums border-l border-slate-700 pl-2">
                  <Users className="w-3.5 h-3.5" />
                  {remotePlayers.length + 1}
                </span>
                <button
                  onClick={() => {
                    const next = !muted;
                    setMuted(next);
                    soundEngine.setMuted(next);
                  }}
                  aria-label="Audio"
                  className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200 cursor-pointer"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => setIsPlaying(false)}
                  aria-label="Menu"
                  className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="hidden sm:block">
                <MinimapRadar
                  playerX={character.x}
                  playerZ={character.z}
                  playerYaw={character.yaw}
                  remotePlayers={remotePlayers}
                  onClick={() => setShowMap(true)}
                />
              </div>
            </div>
          </div>

          {/* Center-Top Notifications, Interior Room Strip, Road Status & Police Pursuit */}
          <div className="flex flex-col items-center gap-2 pointer-events-none">
            {activeInteriorZone && (
              <InteriorRoomHud
                zone={activeInteriorZone}
                character={character}
                onExit={() => {
                  if (repairBill) {
                    showToast('Réglez d’abord la facture du mécanicien avant de sortir !');
                    return;
                  }
                  setActiveInteriorZone(null);
                }}
                onInspectProduct={(item) => setInspectedItem(item)}
                onOpenZoneServices={() => {
                  setActiveBuilding(activeInteriorZone);
                  setDrawerTab('building');
                }}
              />
            )}

            {isDrivingNow && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl bg-slate-950/92 border border-slate-700 px-3 py-1.5 text-xs shadow-xl">
                <span className="flex items-center gap-1.5 font-bold text-slate-200">
                  <TrafficCone className="w-3.5 h-3.5 text-amber-400" />
                  Feux :
                  <span
                    className={`font-extrabold px-1.5 py-0.5 rounded ${
                      trafficLightPhase === 'ns_green'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : trafficLightPhase === 'ew_green'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {trafficLightPhase === 'ns_green'
                      ? 'Vert Nord-Sud / Rouge Est-Ouest'
                      : trafficLightPhase === 'ns_yellow'
                      ? 'Orange Nord-Sud'
                      : trafficLightPhase === 'ew_green'
                      ? 'Vert Est-Ouest / Rouge Nord-Sud'
                      : 'Orange Est-Ouest'}
                  </span>
                </span>

                {isRidingMoto && (
                  <button
                    onClick={handleToggleHelmet}
                    className={`flex items-center gap-1.5 rounded-lg font-extrabold px-2.5 py-1 text-xs cursor-pointer ${
                      wearingHelmet
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-rose-600 hover:bg-rose-500 text-white'
                    }`}
                  >
                    <HardHat className="w-3.5 h-3.5" />
                    <span>
                      {wearingHelmet
                        ? 'Casque : Mis'
                        : ownsHelmet
                        ? 'Mettre le Casque !'
                        : 'Sans Casque (Acheter 8 500 FCFA)'}
                    </span>
                  </button>
                )}

                <button
                  onClick={() => void handleToggleDrive(null)}
                  className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-semibold px-2.5 py-1 text-xs cursor-pointer"
                >
                  {isPlaneVehicle(character.drivingVehicleId)
                    ? 'Garer l’avion'
                    : isBusVehicle(character.drivingVehicleId)
                    ? 'Garer le bus'
                    : isBicycleVehicle(character.drivingVehicleId)
                    ? 'Poser le vélo'
                    : isCarVehicle(character.drivingVehicleId)
                    ? 'Garer voiture'
                    : 'Descendre'}
                </button>
              </div>
            )}

            {/* Physical Animated Work Mission HUD Strip */}
            {activeWorkMission && !activeInteriorZone && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-xl bg-slate-950/92 border border-amber-400/70 px-4 py-2 text-xs text-white shadow-xl">
                <Briefcase className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <strong>
                    {activeWorkMission.jobTitle} ({activeWorkMission.stepIndex + 1}/
                    {activeWorkMission.checkpoints.length})
                  </strong>{' '}
                  · {activeWorkMission.checkpoints[activeWorkMission.stepIndex].label}
                  {character && (
                    <span className="text-sky-300 ml-1.5 tabular-nums">
                      (
                      {Math.round(
                        Math.hypot(
                          activeWorkMission.checkpoints[activeWorkMission.stepIndex].x - character.x,
                          activeWorkMission.checkpoints[activeWorkMission.stepIndex].z - character.z,
                        ),
                      )}
                      m)
                    </span>
                  )}
                </div>
                {activeWorkMission.isAnimatingWork ? (
                  <span className="rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold px-2.5 py-1">
                    Action physique en cours...
                  </span>
                ) : nearWorkCheckpoint ? (
                  <button
                    onClick={handlePerformWorkCheckpoint}
                    className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-3 py-1 cursor-pointer"
                  >
                    {activeWorkMission.checkpoints[activeWorkMission.stepIndex].actionVerb} [E]
                  </button>
                ) : (
                  <span className="text-[11px] text-amber-300">
                    Rejoignez le halo doré
                  </span>
                )}
              </div>
            )}

            {/* SOTRACO Bus Stop & Passenger Strip */}
            {!activeInteriorZone && (ridingBusIndex !== null || boardingBus || nearestBusStop) && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-xl bg-emerald-950/92 border border-emerald-400/70 px-3.5 py-1.5 text-xs text-white shadow-xl">
                <Bus className="w-4 h-4 text-emerald-300 shrink-0" />
                {ridingBusIndex !== null ? (
                  <>
                    <span>
                      À bord du <strong>Bus SOTRACO #{ridingBusIndex + 1}</strong>
                    </span>
                    <button
                      onClick={handleBoardOrExitBus}
                      className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-2.5 py-1 cursor-pointer"
                    >
                      Descendre au prochain arrêt
                    </button>
                  </>
                ) : boardingBus ? (
                  <>
                    <span>
                      Bus SOTRACO à quai ({boardingBus.stopName || 'En ligne'})
                    </span>
                    <button
                      onClick={handleBoardOrExitBus}
                      className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-2.5 py-1 cursor-pointer"
                    >
                      Monter dans le bus SOTRACO
                    </button>
                  </>
                ) : nearestBusStop ? (
                  <span>
                    <strong>{nearestBusStop.name}</strong> · Attendez le bus SOTRACO en vert et or...
                  </span>
                ) : null}
              </div>
            )}

            {isPlaneVehicle(character.drivingVehicleId) && !activeInteriorZone && (
              <div className="rounded-lg bg-sky-950/90 border border-sky-400/60 px-3 py-1 text-[11px] text-sky-200 flex items-center gap-1.5">
                <Plane className="w-3.5 h-3.5" />
                <span>
                  Altitude : {Math.round(character.y)} m · Maintenez <strong>Espace</strong> pour monter,{' '}
                  <strong>C</strong> pour atterrir
                </span>
              </div>
            )}

            {policePursuit && !activeInteriorZone && (
              <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-rose-950/95 border-2 border-rose-500 px-4 py-2 text-xs text-white shadow-2xl">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  <strong>POURSUITE POLICE : {policePursuit.title}</strong> — Amende encourue :{' '}
                  <strong className="text-amber-300 tabular-nums">
                    {formatFcfa(policePursuit.fineFcfa)}
                  </strong>
                </span>
              </div>
            )}

            {toast && (
              <div className="rounded-xl bg-slate-950/92 border border-sky-500/60 px-4 py-2 text-xs font-semibold text-white shadow-xl">
                {toast}
              </div>
            )}
            {socialNotifs.map((n) => (
              <div
                key={n.id}
                className="pointer-events-auto flex items-center gap-3 rounded-xl bg-slate-950/95 border border-amber-400/70 px-4 py-2.5 text-xs text-white shadow-xl"
              >
                <span>
                  <strong>{n.fromName}</strong> vous propose :{' '}
                  <strong>
                    {n.kind === 'marry'
                      ? 'Mariage'
                      : n.kind === 'romance'
                      ? 'Relation amoureuse'
                      : n.kind === 'restaurant'
                      ? 'Dîner au Restaurant Le Prestige'
                      : 'Amitié'}
                  </strong>
                </span>
                <button
                  onClick={() => handleSocialRespond(n, true)}
                  className="rounded-lg bg-emerald-500 text-slate-950 font-bold px-2.5 py-1 cursor-pointer"
                >
                  Accepter
                </button>
                <button
                  onClick={() => handleSocialRespond(n, false)}
                  className="rounded-lg bg-slate-800 text-slate-300 font-bold px-2.5 py-1 cursor-pointer"
                >
                  Refuser
                </button>
              </div>
            ))}
          </div>

          {/* Bottom-Center Collapsible Unified Dock */}
          <div className="flex flex-col items-center gap-2">
            {/* Proximity Player Photo + Direct Talk Card */}
            {nearby?.type === 'player' && nearby.player && (
              <div className="pointer-events-auto w-full max-w-lg rounded-2xl bg-slate-950/94 border border-sky-400/70 p-3 shadow-2xl space-y-2">
                <div className="flex items-center justify-between gap-2.5 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={
                        nearby.player.photoUrl ||
                        getCharacterPortraitUrl(nearby.player.ageYears, nearby.player.gender)
                      }
                      alt={nearby.player.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover object-top border-2 border-emerald-400 shrink-0"
                    />
                    <div>
                      <div className="text-xs font-extrabold text-white">
                        {nearby.player.name}{' '}
                        <span className="font-normal text-slate-400">
                          ({formatAge(nearby.player.ageYears)})
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-300">
                        À proximité — parlez directement ou invitez-le !
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => void handleSocialInteract(nearby.player!.userId, 'restaurant')}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold px-2.5 py-1 text-[11px] cursor-pointer"
                    >
                      <Utensils className="w-3 h-3" />
                      <span>Resto</span>
                    </button>
                    <button
                      onClick={() => void handleSocialInteract(nearby.player!.userId, 'friend')}
                      className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-2.5 py-1 text-[11px] cursor-pointer"
                    >
                      Ami
                    </button>
                    <button
                      disabled={
                        character.ageYears < 18 ||
                        nearby.player.ageYears < 18 ||
                        (character.gender === 'masculine' && nearby.player.gender === 'masculine')
                      }
                      onClick={() => void handleSocialInteract(nearby.player!.userId, 'marry')}
                      className="rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 font-bold px-2.5 py-1 text-[11px] cursor-pointer"
                    >
                      Mariage
                    </button>
                  </div>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!proximityTalkDraft.trim() || !nearby.player) return;
                    const txt = proximityTalkDraft.trim();
                    setProximityTalkDraft('');
                    await handleSendPrivateMessage(nearby.player.userId, txt);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    maxLength={180}
                    value={proximityTalkDraft}
                    onChange={(e) => setProximityTalkDraft(e.target.value)}
                    placeholder={`Causer directement avec ${nearby.player.name}...`}
                    className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-3 py-1.5 text-xs cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Parler</span>
                  </button>
                </form>
              </div>
            )}

            {/* Contextual Interaction Banner */}
            {nearby && nearby.type === 'npc' && nearby.npc && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-950/92 border border-amber-400/50 px-3.5 py-2 shadow-xl">
                <div>
                  <div className="text-xs font-extrabold text-white">{nearby.npc.name}</div>
                  <div className="text-[11px] text-amber-300">{nearby.npc.role} à proximité</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleNpcAction(nearby.npc!, 'greet')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-3 py-1.5 text-xs cursor-pointer"
                  >
                    <Hand className="w-3.5 h-3.5" />
                    <span>Saluer [E]</span>
                  </button>
                  <button
                    onClick={() => handleNpcAction(nearby.npc!, 'ask_time')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold px-3 py-1.5 text-xs cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Demander l'heure [T]</span>
                  </button>
                </div>
              </div>
            )}

            {nearby && nearby.type !== 'player' && nearby.type !== 'npc' && (
              <button
                onClick={() => handleInteract(nearby)}
                className="pointer-events-auto rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-4 py-2 text-xs shadow-lg cursor-pointer"
              >
                {nearby.type === 'station' && nearby.station
                  ? `[E] ${nearby.station.label} (${nearby.station.subtitle})`
                  : nearby.type === 'child' && nearby.child
                  ? `[E] S'occuper de ${nearby.child.name}`
                  : `[E] Entrer : ${nearby.building?.name}`}
              </button>
            )}

            {/* Collapse / Expand Toggle */}
            <button
              onClick={() => setDockCollapsed((v) => !v)}
              className="pointer-events-auto flex items-center gap-1 rounded-t-xl bg-slate-950/88 border border-b-0 border-slate-700/80 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Afficher HUD (H)
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Masquer HUD (H)
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="pointer-events-auto w-full max-w-[900px] rounded-2xl bg-slate-950/90 border border-slate-700/80 px-4 py-2.5 shadow-2xl space-y-2.5">
                {/* 7 Needs Bars */}
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  <NeedMeter label="Faim" value={character.needs.hunger} color="#f59e0b" />
                  <NeedMeter label="Soif" value={character.needs.thirst} color="#38bdf8" />
                  <NeedMeter label="Sommeil" value={character.needs.sleep} color="#818cf8" />
                  <NeedMeter label="Hygiène" value={character.needs.hygiene} color="#22d3ee" />
                  <NeedMeter label="Bonheur" value={character.needs.happiness} color="#f472b6" />
                  <NeedMeter label="Santé" value={character.needs.health} color="#10b981" />
                  <NeedMeter label="Énergie" value={character.needs.energy} color="#facc15" />
                </div>

                {/* Action Dock Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                  <DockButton
                    icon={<Package className="w-3.5 h-3.5" />}
                    label="Inventaire"
                    onClick={() => setDrawerTab('inventory')}
                  />
                  <DockButton
                    icon={<Briefcase className="w-3.5 h-3.5" />}
                    label="Portefeuille"
                    onClick={() => setDrawerTab('wallet')}
                  />
                  <DockButton
                    icon={<MapIcon className="w-3.5 h-3.5" />}
                    label="Carte"
                    onClick={() => setShowMap(true)}
                  />
                  <DockButton
                    icon={<Users className="w-3.5 h-3.5" />}
                    label={`Social & Famille${childrenList.length > 0 ? ` (${childrenList.length})` : ''}`}
                    onClick={() => setDrawerTab('social')}
                  />
                  <DockButton
                    icon={<MessageCircle className="w-3.5 h-3.5" />}
                    label="Chat"
                    onClick={() => setDrawerTab('chat')}
                  />
                  <DockButton
                    icon={<Settings className="w-3.5 h-3.5" />}
                    label="Profil"
                    onClick={() => setDrawerTab('profile')}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Touch Controls */}
      {isPlaying &&
        character &&
        touchEnabled &&
        !drawerTab &&
        !showMap &&
        !inspectedItem &&
        !repairBill &&
        !policeFine && (
          <TouchControls
            touchInputRef={touchInputRef}
            canJump={stageInfo.canJump}
            canRun={stageInfo.canRun || Boolean(character.drivingVehicleId)}
            hasNearby={Boolean(nearby)}
            onInteractClick={() => nearby && handleInteract(nearby)}
          />
        )}

      {/* Interactive City Map */}
      {isPlaying && character && showMap && (
        <CityMapModal
          playerX={character.x}
          playerZ={character.z}
          remotePlayers={remotePlayers}
          onFastTravel={handleFastTravel}
          onClose={() => setShowMap(false)}
        />
      )}

      {/* Product Visual Inspector Modal */}
      {isPlaying && character && inspectedItem && (
        <ProductInspectModal
          item={inspectedItem}
          character={character}
          busy={overlayBusy}
          onBuy={(item, equipAfter) => handleBuyItem(item.id, equipAfter)}
          onClose={() => setInspectedItem(null)}
        />
      )}

      {/* Mechanic Towing & Billing Modal */}
      {isPlaying && character && repairBill && (
        <MechanicRepairModal
          bill={repairBill}
          character={character}
          busy={overlayBusy}
          onPayBill={handlePayRepairBill}
          onWorkOffBill={handleWorkOffRepairBill}
        />
      )}

      {/* Police Fine Modal */}
      {isPlaying && character && policeFine && (
        <PoliceFineModal
          fine={policeFine}
          character={character}
          ownsHelmet={ownsHelmet}
          busy={overlayBusy}
          onPayFine={handlePayPoliceFine}
          onCommunityService={handleCommunityServiceFine}
          onBuyAndEquipHelmet={handleBuyAndEquipHelmetFromFine}
        />
      )}

      {/* Mortal Mode Death & Family Inheritance Modal */}
      {isPlaying && character && character.isDeceased && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-500/60 p-6 shadow-2xl space-y-4">
            <h2 className="text-xl font-extrabold text-white">
              Fin d’une vie — Génération {character.generation}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>{character.name} {character.familyName}</strong> s’est éteint à{' '}
              <strong>{formatAge(character.ageYears)}</strong> ({character.deathReason || 'Fin de cycle'}).
            </p>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-emerald-400 font-bold tabular-nums">
              Patrimoine transmis : {formatFcfa(character.money + character.bankSavings + character.investments)}
            </div>

            {childrenList.length > 0 ? (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-200">
                  Choisissez l’enfant qui hérite et poursuit la lignée :
                </div>
                {childrenList.map((ch) => (
                  <button
                    key={ch.id}
                    disabled={overlayBusy}
                    onClick={() => void handleInherit(ch)}
                    className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 px-4 text-xs cursor-pointer flex items-center justify-between"
                  >
                    <span>Incarner {ch.name} {character.familyName}</span>
                    <span>{formatAge(ch.ageYears)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  type="text"
                  value={successorName}
                  onChange={(e) => setSuccessorName(e.target.value)}
                  placeholder={`Prénom de l'héritier ${character.familyName}...`}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
                />
                <button
                  disabled={overlayBusy}
                  onClick={() => void handleInherit(null)}
                  className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-2.5 text-xs cursor-pointer"
                >
                  Transmettre l’héritage et continuer
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* School Validation Quiz Modal */}
      {isPlaying && character && activeQuizTrack && (
        <SchoolQuizModal
          track={activeQuizTrack}
          currentLevel={character.educationLevel}
          busy={overlayBusy}
          onComplete={handleCompleteSchoolQuiz}
          onClose={() => setActiveQuizTrack(null)}
        />
      )}

      {/* Action / Building / Economy / Social / Profile Drawer */}
      {isPlaying && character && drawerTab && (
        <ActionDrawer
          tab={drawerTab}
          activeBuilding={activeBuilding}
          character={character}
          wearingHelmet={wearingHelmet}
          transactions={transactions}
          relationships={relationships}
          childrenList={childrenList}
          remotePlayers={remotePlayers}
          chatMessages={chatMessages}
          privateMessages={privateMessages}
          touchEnabled={touchEnabled}
          muted={muted}
          onToggleTouch={() => setTouchEnabled((v) => !v)}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            soundEngine.setMuted(next);
          }}
          onToggleHelmet={handleToggleHelmet}
          onClose={() => setDrawerTab(null)}
          onActivity={handleActivity}
          onApplyJob={handleApplyJob}
          onWorkShift={handleWorkShift}
          onBuyItem={(id) => handleBuyItem(id, false)}
          onInspectProduct={(item) => setInspectedItem(item)}
          onFastTravel={handleFastTravel}
          onBankAction={handleBankAction}
          onBusinessAction={handleBusinessAction}
          onToggleDrive={handleToggleDrive}
          onChangeAgingSpeed={handleChangeAgingSpeed}
          onToggleLifeMode={handleToggleLifeMode}
          onCelebrateEvent={handleCelebrateEvent}
          onSocialInteract={handleSocialInteract}
          onSendPrivateMessage={handleSendPrivateMessage}
          onHaveChild={handleHaveChild}
          onNurtureChild={handleNurtureChild}
          onSendChat={handleSendChat}
          onManualSave={() => saveProgress(false)}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}

const NeedMeter: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-300 tabular-nums">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};

const DockButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}> = ({ icon, label, onClick }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 transition cursor-pointer"
  >
    {icon}
    <span>{label}</span>
  </button>
);
