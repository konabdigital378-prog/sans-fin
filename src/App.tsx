import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  Coins,
  Heart,
  Map as MapIcon,
  MessageCircle,
  Package,
  Pause,
  Settings,
  Sun,
  CloudRain,
  CloudSnow,
  CloudFog,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ActionDrawer, DrawerTab } from './components/ActionDrawer.tsx';
import { CityMapModal } from './components/CityMapModal.tsx';
import { MinimapRadar } from './components/MinimapRadar.tsx';
import { TitleAuthScreen } from './components/TitleAuthScreen.tsx';
import { TouchControls } from './components/TouchControls.tsx';
import { GAME_LOGO_URL, getCharacterPortraitUrl } from './components/locationMedia.ts';
import {
  applyJobInFirestore,
  bankActionInFirestore,
  businessActionInFirestore,
  buyItemInFirestore,
  completeAcceptedSocialInviteInFirestore,
  createCharacterInFirestore,
  fetchCharacterOnce,
  getSynchronizedWorldTime,
  haveChildInFirestore,
  nurtureChildInFirestore,
  performActivityInFirestore,
  respondSocialInviteInFirestore,
  sendGlobalChatMessage,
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
  subscribeRelationships,
  subscribeSocialInvites,
  subscribeTransactions,
  syncCharacterProgressToFirestore,
  updatePresenceMovement,
  workShiftInFirestore,
} from './lib/firestoreGameService.ts';
import { soundEngine } from './game/audio.ts';
import {
  GameCanvas,
  NearbyInteractionTarget,
  TouchInputState,
} from './game/GameCanvas.tsx';
import {
  AGING_SPEED_MULTIPLIERS,
  formatAge,
  getLifeStage,
  LIFE_STAGES,
} from './shared/gameData.ts';
import type {
  AgingSpeed,
  BuildingZone,
  CharacterData,
  ChatMessage,
  ChildRecord,
  Gender,
  HairStyle,
  OutfitStyle,
  RelationshipRecord,
  RemotePlayerState,
  SocialNotification,
  TransactionRecord,
  WorldTimeState,
} from './shared/types.ts';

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
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [relationships, setRelationships] = useState<RelationshipRecord[]>([]);
  const [childrenList, setChildrenList] = useState<ChildRecord[]>([]);
  const [socialNotifs, setSocialNotifs] = useState<SocialNotification[]>([]);

  const [nearby, setNearby] = useState<NearbyInteractionTarget | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab | null>(null);
  const [activeBuilding, setActiveBuilding] = useState<BuildingZone | null>(null);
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

  const touchInputRef = useRef<TouchInputState>({
    moveX: 0,
    moveY: 0,
    run: false,
    jumpRequested: false,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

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
          jobId: remoteChar.jobId,
          businessName: remoteChar.businessName,
          businessLevel: remoteChar.businessLevel,
          investments: remoteChar.investments,
          inventory: remoteChar.inventory,
          properties: remoteChar.properties,
          vehicles: remoteChar.vehicles,
          drivingVehicleId: remoteChar.drivingVehicleId,
          outfitColor: remoteChar.outfitColor,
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
    void setOnlinePresence(characterRef.current);

    const unsubTx = subscribeTransactions(uid, setTransactions);
    const unsubRel = subscribeRelationships(uid, setRelationships);
    const unsubChildren = subscribeChildren(uid, setChildrenList);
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
          }).then((msg) => {
            soundEngine.playChime();
            showToast(msg);
          });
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
      unsubPresence();
      unsubChat();
      unsubInvites();
      void setOfflinePresence(uid);
    };
  }, [isPlaying, firebaseUser?.uid, character?.userId, showToast]);

  // Keyboard shortcuts for HUD dock (`H`) & Escape to close drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (!isPlaying) return;
      if (e.code === 'KeyH') {
        setDockCollapsed((v) => !v);
      } else if (e.code === 'Escape') {
        if (drawerTab) setDrawerTab(null);
        else if (showMap) setShowMap(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPlaying, drawerTab, showMap]);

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
        );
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
    [],
  );

  const handleInteract = useCallback((target: NearbyInteractionTarget) => {
    soundEngine.playChime();
    if (target.type === 'building' && target.building) {
      setActiveBuilding(target.building);
      setDrawerTab('building');
    } else if (target.type === 'player') {
      setDrawerTab('social');
    }
  }, []);

  const handleCreateCharacter = async (payload: {
    name: string;
    gender: Gender;
    faceStyle: number;
    hairStyle: HairStyle;
    outfitStyle: OutfitStyle;
    skinColor: string;
    hairColor: string;
    outfitColor: string;
    eyeColor: string;
  }): Promise<CharacterData> => {
    const user = firebaseUserRef.current;
    if (!user) throw new Error('Connectez-vous avec Google avant de créer votre personnage.');
    const created = await createCharacterInFirestore({ user, ...payload });
    lastSavedAgeRef.current = created.ageYears;
    setCharacter(created);
    setIsPlaying(true);
    return created;
  };

  const handleActivity = async (action: string, itemId?: string) => {
    const char = characterRef.current;
    if (!char) return;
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
        );
      }
      soundEngine.playChime();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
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
    if (!char) return;
    try {
      const res = await workShiftInFirestore(char);
      setCharacter(res.character);
      characterRef.current = res.character;
      soundEngine.playCoin();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleBuyItem = async (itemId: string) => {
    const char = characterRef.current;
    if (!char) return;
    try {
      const res = await buyItemInFirestore(char, itemId);
      setCharacter(res.character);
      characterRef.current = res.character;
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
      );
      soundEngine.playCoin();
      showToast(res.feedback);
    } catch (err) {
      showToast((err as Error).message);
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
    );
    soundEngine.playChime();
    showToast(vehicleId ? 'Vous êtes au volant !' : 'Vous marchez à pied.');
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

  const handleSocialInteract = async (targetUserId: string, kind: 'friend' | 'romance' | 'marry') => {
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
    if (!uid) return;
    setSocialNotifs((prev) => prev.filter((n) => n.id !== notif.id));
    try {
      const msg = await respondSocialInviteInFirestore({
        myUid: uid,
        inviteId: notif.id,
        fromUid: notif.fromUserId,
        fromName: notif.fromName,
        kind: notif.kind,
        accept,
      });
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

  const handleNurtureChild = async () => {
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
  };

  const handleSendChat = (msg: string) => {
    const char = characterRef.current;
    if (!char) return;
    soundEngine.playVoiceChirp(char.ageYears);
    void sendGlobalChatMessage(char, msg);
  };

  const handleFastTravel = async (zone: BuildingZone) => {
    const char = characterRef.current;
    if (!char) return;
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
    await syncCharacterProgressToFirestore(nextChar, lastSavedAgeRef.current);
    lastSavedAgeRef.current = nextChar.ageYears;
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
    );
    setShowMap(false);
    setActiveBuilding(zone);
    setDrawerTab('building');
    showToast(`Arrivé à : ${zone.name}`);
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
    setCharacter(null);
    await signOutUser();
  };

  const stageKey = character ? getLifeStage(character.ageYears) : 'baby';
  const stageInfo = LIFE_STAGES[stageKey];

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
        worldTime={worldTime}
        touchInputRef={touchInputRef}
        onHudTick={handleHudTick}
        onEmitMove={handleEmitMove}
        onNearbyChange={setNearby}
        onInteract={handleInteract}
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

      {/* Active Gameplay Minimal Low-Occlusion HUD (no backdrop-blur over WebGL, no pulsating dots) */}
      {isPlaying && character && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
          {/* Top Bar */}
          <div className="flex items-start justify-between gap-2">
            {/* Top-Left Portrait & Citizen Status */}
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-slate-950/88 border border-sky-400/40 px-3.5 py-2.5 shadow-xl">
              <img
                src={getCharacterPortraitUrl(character.ageYears, character.gender)}
                alt={character.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover object-top border-2 border-sky-300 shrink-0 bg-sky-950"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white text-sm">{character.name}</span>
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
                    {Math.round(character.money)} €
                  </span>
                  <span className="flex items-center gap-1 text-rose-400 font-semibold">
                    <Heart className="w-3.5 h-3.5" />
                    {Math.round(character.needs.health)}%
                  </span>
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
                <span className="text-sky-300" title={`Météo : ${worldTime.weather}`}>
                  {worldTime.weather === 'rain' ? (
                    <CloudRain className="w-4 h-4" />
                  ) : worldTime.weather === 'snow' ? (
                    <CloudSnow className="w-4 h-4" />
                  ) : worldTime.weather === 'fog' ? (
                    <CloudFog className="w-4 h-4" />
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

          {/* Center-Top Notifications (Social Invitations & Toast) */}
          <div className="flex flex-col items-center gap-2 pointer-events-none">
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
            {/* Contextual Interaction Banner */}
            {nearby && (
              <button
                onClick={() => handleInteract(nearby)}
                className="pointer-events-auto rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-4 py-2 text-xs shadow-lg cursor-pointer"
              >
                {nearby.type === 'building' && nearby.building
                  ? `[E] Entrer : ${nearby.building.name}`
                  : `[E] Interagir avec ${nearby.player?.name}`}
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
                    label="Social & Famille"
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
      {isPlaying && character && touchEnabled && !drawerTab && !showMap && (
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

      {/* Action / Building / Economy / Social / Profile Drawer */}
      {isPlaying && character && drawerTab && (
        <ActionDrawer
          tab={drawerTab}
          activeBuilding={activeBuilding}
          character={character}
          transactions={transactions}
          relationships={relationships}
          childrenList={childrenList}
          remotePlayers={remotePlayers}
          chatMessages={chatMessages}
          touchEnabled={touchEnabled}
          muted={muted}
          onToggleTouch={() => setTouchEnabled((v) => !v)}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            soundEngine.setMuted(next);
          }}
          onClose={() => setDrawerTab(null)}
          onActivity={handleActivity}
          onApplyJob={handleApplyJob}
          onWorkShift={handleWorkShift}
          onBuyItem={handleBuyItem}
          onBankAction={handleBankAction}
          onBusinessAction={handleBusinessAction}
          onToggleDrive={handleToggleDrive}
          onChangeAgingSpeed={handleChangeAgingSpeed}
          onSocialInteract={handleSocialInteract}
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
