import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AGING_SPEED_MULTIPLIERS,
  ALL_ILLNESS_PROFILES,
  BUILDING_ZONES,
  canOperateVehicle,
  getLifeStage,
  getPlayerHomeZone,
  ILLNESS_DEFINITIONS,
  isBicycleVehicle,
  isBusVehicle,
  isCarVehicle,
  isMotorcycleVehicle,
  isPlaneVehicle,
  LIFE_STAGES,
  WORLD_BOUNDARY,
} from '../shared/gameData.ts';
import type {
  BuildingZone,
  BusBoardingState,
  BusStopDefinition,
  CharacterData,
  ChildRecord,
  IllnessState,
  InteriorStation,
  NpcCitizenInfo,
  NpcDialogueResult,
  NpcInteractionAction,
  PolicePursuitState,
  PoseAction,
  RemotePlayerState,
  TrafficLightPhase,
  WorkTaskCheckpoint,
  WorldTimeState,
} from '../shared/types.ts';
import { soundEngine } from './audio.ts';
import {
  animateCharacterRig,
  applyCharacterAppearance,
  CharacterRig,
  createCharacterRig,
} from './characterMesh.ts';
import { buildCityWorld, type BuildingCollider } from './cityWorld.ts';
import { buildInteriorWorld, type InteriorWorldController } from './interiorWorld.ts';
import { createCityTextures } from './textures.ts';

export interface TouchInputState {
  moveX: number; // -1..1
  moveY: number; // -1..1
  run: boolean;
  jumpRequested: boolean;
}

export interface NearbyInteractionTarget {
  type: 'building' | 'player' | 'station' | 'child' | 'npc';
  building?: BuildingZone;
  player?: RemotePlayerState;
  station?: InteriorStation;
  child?: ChildRecord;
  npc?: NpcCitizenInfo;
}

interface GameCanvasProps {
  isPlaying: boolean;
  character: CharacterData | null;
  remotePlayers: RemotePlayerState[];
  childrenList: ChildRecord[];
  wearingHelmet: boolean;
  activeInteriorZone: BuildingZone | null;
  policePursuit: PolicePursuitState | null;
  worldTime: WorldTimeState;
  activeWorkCheckpoint?: WorkTaskCheckpoint | null;
  ridingBusIndex?: number | null;
  diningPartnerName?: string | null;
  localSpeechText?: string | null;
  touchInputRef: React.MutableRefObject<TouchInputState>;
  onHudTick: (patch: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    ageYears: number;
    needs: CharacterData['needs'];
  }) => void;
  onEmitMove: (state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    isJumping: boolean;
  }) => void;
  onNearbyChange: (target: NearbyInteractionTarget | null) => void;
  onInteract: (target: NearbyInteractionTarget) => void;
  onExitInterior?: () => void;
  onInteractStation?: (station: InteriorStation) => void;
  onTrafficLightChange?: (phase: TrafficLightPhase) => void;
  onPlayerCrash?: (info: { vehicleKind: 'car' | 'moto'; speed: number }) => void;
  onPoliceViolation?: (reason: 'red_light' | 'no_helmet') => void;
  onPoliceCaught?: () => void;
  onContractIllness?: (illness: IllnessState) => void;
  onCharacterDeceased?: (reason: string) => void;
  onUpdatePose?: (pose: PoseAction) => void;
  onNearBusStopChange?: (stop: BusStopDefinition | null) => void;
  onBoardingBusChange?: (bus: BusBoardingState | null) => void;
  onNearWorkCheckpoint?: (isNear: boolean) => void;
  onNpcDialogue?: (payload: NpcDialogueResult) => void;
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _playerPos = new THREE.Vector3();

function resolveCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: BuildingCollider[],
  boundX: number,
  boundZ: number,
): { x: number; z: number } {
  let nx = THREE.MathUtils.clamp(x, -boundX, boundX);
  let nz = THREE.MathUtils.clamp(z, -boundZ, boundZ);

  for (let pass = 0; pass < 3; pass++) {
    for (const box of colliders) {
      const closestX = THREE.MathUtils.clamp(nx, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(nz, box.minZ, box.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          // Inside AABB: push out along nearest face instead of teleporting blindly
          const penLeft = Math.abs(nx - box.minX);
          const penRight = Math.abs(box.maxX - nx);
          const penTop = Math.abs(nz - box.minZ);
          const penBottom = Math.abs(box.maxZ - nz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) nx = box.minX - radius;
          else if (minPen === penRight) nx = box.maxX + radius;
          else if (minPen === penTop) nz = box.minZ - radius;
          else nz = box.maxZ + radius;
        }
      }
    }
    nx = THREE.MathUtils.clamp(nx, -boundX, boundX);
    nz = THREE.MathUtils.clamp(nz, -boundZ, boundZ);
  }
  return { x: nx, z: nz };
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  isPlaying,
  character,
  remotePlayers,
  childrenList,
  wearingHelmet,
  activeInteriorZone,
  policePursuit,
  worldTime,
  activeWorkCheckpoint = null,
  ridingBusIndex = null,
  diningPartnerName = null,
  localSpeechText = null,
  touchInputRef,
  onHudTick,
  onEmitMove,
  onNearbyChange,
  onInteract,
  onExitInterior,
  onInteractStation,
  onTrafficLightChange,
  onPlayerCrash,
  onPoliceViolation,
  onPoliceCaught,
  onContractIllness,
  onCharacterDeceased,
  onUpdatePose,
  onNearBusStopChange,
  onBoardingBusChange,
  onNearWorkCheckpoint,
  onNpcDialogue,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const characterRef = useRef(character);
  characterRef.current = character;

  const remotePlayersRef = useRef(remotePlayers);
  remotePlayersRef.current = remotePlayers;

  const childrenListRef = useRef(childrenList);
  childrenListRef.current = childrenList;

  const wearingHelmetRef = useRef(wearingHelmet);
  wearingHelmetRef.current = wearingHelmet;

  const activeInteriorZoneRef = useRef(activeInteriorZone);
  activeInteriorZoneRef.current = activeInteriorZone;

  const policePursuitRef = useRef(policePursuit);
  policePursuitRef.current = policePursuit;

  const worldTimeRef = useRef(worldTime);
  worldTimeRef.current = worldTime;

  const activeWorkCheckpointRef = useRef(activeWorkCheckpoint);
  activeWorkCheckpointRef.current = activeWorkCheckpoint;

  const ridingBusIndexRef = useRef(ridingBusIndex);
  ridingBusIndexRef.current = ridingBusIndex;

  const diningPartnerNameRef = useRef(diningPartnerName);
  diningPartnerNameRef.current = diningPartnerName;

  const localSpeechTextRef = useRef(localSpeechText);
  localSpeechTextRef.current = localSpeechText;

  const callbacksRef = useRef({
    onHudTick,
    onEmitMove,
    onNearbyChange,
    onInteract,
    onExitInterior,
    onInteractStation,
    onTrafficLightChange,
    onPlayerCrash,
    onPoliceViolation,
    onPoliceCaught,
    onContractIllness,
    onCharacterDeceased,
    onUpdatePose,
    onNearBusStopChange,
    onBoardingBusChange,
    onNearWorkCheckpoint,
    onNpcDialogue,
  });
  callbacksRef.current = {
    onHudTick,
    onEmitMove,
    onNearbyChange,
    onInteract,
    onExitInterior,
    onInteractStation,
    onTrafficLightChange,
    onPlayerCrash,
    onPoliceViolation,
    onPoliceCaught,
    onContractIllness,
    onCharacterDeceased,
    onUpdatePose,
    onNearBusStopChange,
    onBoardingBusChange,
    onNearWorkCheckpoint,
    onNpcDialogue,
  };

  const simStateRef = useRef({
    x: 0,
    y: 0,
    z: 12,
    vy: 0,
    yaw: 0,
    outdoorX: 0,
    outdoorZ: 12,
    outdoorYaw: 0,
    ageYears: 0.25,
    needs: {
      hunger: 88,
      thirst: 88,
      sleep: 92,
      hygiene: 95,
      happiness: 85,
      health: 100,
      energy: 95,
    },
    syncedUserId: '',
    deathTriggered: false,
    lastIllnessCheckAt: 0,
    noHelmetTimer: 0,
    exitGraceTimer: 0,
  });

  useEffect(() => {
    if (!character) {
      simStateRef.current.syncedUserId = '';
      simStateRef.current.deathTriggered = false;
      return;
    }
    const sim = simStateRef.current;
    if (sim.syncedUserId !== character.userId) {
      sim.syncedUserId = character.userId;
      sim.x = character.x;
      sim.y = character.y;
      sim.z = character.z;
      sim.outdoorX = character.x;
      sim.outdoorZ = character.z;
      sim.outdoorYaw = character.yaw;
      sim.yaw = character.yaw;
      sim.ageYears = character.ageYears;
      sim.deathTriggered = character.isDeceased;
    } else {
      if (Math.abs(character.ageYears - sim.ageYears) > 0.5) {
        sim.ageYears = character.ageYears;
      }
      if (!character.isDeceased) {
        sim.deathTriggered = false;
      }
    }
    const minHealth = character.lifeMode === 'mortal' ? 0 : 5;
    sim.needs = {
      ...character.needs,
      health: Math.max(minHealth, character.needs.health),
    };
  }, [character]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#7dd3fc');
    scene.fog = new THREE.FogExp2('#7dd3fc', 0.0024);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      58,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.15,
      650,
    );
    camera.position.set(0, 12, 28);

    const hemiLight = new THREE.HemisphereLight('#bae6fd', '#854d0e', 0.78);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fffbeb', 1.65);
    sunLight.position.set(45, 70, 40);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 220;
    const d = 68;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const textures = createCityTextures(renderer.capabilities.getMaxAnisotropy());
    const cityWorld = buildCityWorld(scene, textures, sunLight, hemiLight, isSoftwareGl);

    let interiorWorld: InteriorWorldController | null = null;
    let currentInteriorId = '';
    let builtChildrenSignature = '';

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let localRig: CharacterRig | null = null;
    let localRigUserId = '';

    const remoteRigs = new Map<
      string,
      {
        rig: CharacterRig;
        targetX: number;
        targetY: number;
        targetZ: number;
        targetYaw: number;
        speed: number;
        isJumping: boolean;
      }
    >();

    const childRigs = new Map<
      string,
      {
        rig: CharacterRig;
        ageYears: number;
        x: number;
        z: number;
      }
    >();
    let outdoorSpouseRig: { rig: CharacterRig; name: string } | null = null;

    const heldKeys = new Set<string>();
    let jumpQueued = false;
    let interactQueued = false;

    let camYaw = 0;
    let camPitch = 0.38;
    let camDist = 6.8;
    let isPointerDragging = false;
    let activeTouchLookId: number | null = null;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      heldKeys.add(e.code);
      if (e.code === 'Space' && !e.repeat) jumpQueued = true;
      if (e.code === 'KeyE' && !e.repeat) interactQueued = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeys.delete(e.code);
    };

    const onWindowBlur = () => {
      heldKeys.clear();
      isPointerDragging = false;
      activeTouchLookId = null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!isPlayingRef.current) return;
      if (e.pointerType === 'touch') {
        if (e.clientX > window.innerWidth * 0.4 && activeTouchLookId === null) {
          activeTouchLookId = e.pointerId;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
        }
        return;
      }
      isPointerDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isPlayingRef.current) return;
      if (e.pointerType === 'touch') {
        if (e.pointerId !== activeTouchLookId) return;
      } else if (!isPointerDragging) {
        return;
      }
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      camYaw -= dx * 0.0055;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0045, 0.08, 1.15);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === activeTouchLookId) activeTouchLookId = null;
      isPointerDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (!isPlayingRef.current) return;
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.004, 3.2, 15);
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const onTeleport = (ev: Event) => {
      const detail = (ev as CustomEvent<{ x: number; z: number }>).detail;
      if (!detail) return;
      const safe = resolveCollisions(
        detail.x,
        detail.z,
        0.7,
        cityWorld.colliders,
        WORLD_BOUNDARY,
        WORLD_BOUNDARY,
      );
      simStateRef.current.x = safe.x;
      simStateRef.current.y = 0;
      simStateRef.current.z = safe.z;
      simStateRef.current.outdoorX = safe.x;
      simStateRef.current.outdoorZ = safe.z;
      simStateRef.current.vy = 0;
    };

    const onNpcInteract = (ev: Event) => {
      const detail = (ev as CustomEvent<{ npcId: string; action: NpcInteractionAction }>).detail;
      if (!detail || activeInteriorZoneRef.current) return;
      const res = cityWorld.interactWithNpc(
        detail.npcId,
        detail.action,
        worldTimeRef.current,
        characterRef.current?.name || 'Citoyen',
        simStateRef.current.x,
        simStateRef.current.z,
      );
      if (res) {
        callbacksRef.current.onNpcDialogue?.(res);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('resize', onResize);
    window.addEventListener('uvsf:teleport', onTeleport);
    window.addEventListener('uvsf:npc-interact', onNpcInteract);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastHudSyncAt = 0;
    let lastNetMoveAt = 0;
    let lastNearbyKey = '';
    let currentNearby: NearbyInteractionTarget | null = null;
    let lastLightPhase: TrafficLightPhase | '' = '';
    let lastBusStopId = '';
    let lastBoardingBusKey = '';
    let lastNearWorkCp = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const char = characterRef.current;
      const sim = simStateRef.current;
      const wt = worldTimeRef.current;
      const targetInterior = activeInteriorZoneRef.current;
      const childrenNow = childrenListRef.current;
      const childrenSig = `${childrenNow.map((c) => c.id).join(',')}|${char?.spouseName ?? ''}|${diningPartnerNameRef.current ?? ''}`;

      // 0. Interior / Exterior Scene Switch Lifecycle
      if (targetInterior && char) {
        if (
          currentInteriorId !== targetInterior.id ||
          ((targetInterior.category === 'home' ||
            targetInterior.category === 'home_dur' ||
            targetInterior.category === 'restaurant') &&
            builtChildrenSignature !== childrenSig)
        ) {
          const isFreshEnter = currentInteriorId !== targetInterior.id;
          if (currentInteriorId === '') {
            sim.outdoorX = sim.x;
            sim.outdoorZ = sim.z;
            sim.outdoorYaw = sim.yaw;
          }
          if (interiorWorld) {
            interiorWorld.dispose();
            interiorWorld = null;
          }
          cityWorld.setVisible(false);
          interiorWorld = buildInteriorWorld(
            scene,
            textures,
            targetInterior,
            char,
            childrenNow,
            diningPartnerNameRef.current,
          );
          currentInteriorId = targetInterior.id;
          builtChildrenSignature = childrenSig;
          if (isFreshEnter) {
            sim.x = interiorWorld.spawnX;
            sim.y = 0;
            sim.z = interiorWorld.spawnZ;
            sim.yaw = interiorWorld.spawnYaw;
            sim.vy = 0;
            sim.exitGraceTimer = 0.85;
            camYaw = 0;
          }
        }
      } else if (!targetInterior && currentInteriorId !== '') {
        if (interiorWorld) {
          interiorWorld.dispose();
          interiorWorld = null;
        }
        cityWorld.setVisible(true);
        const safeOut = resolveCollisions(
          sim.outdoorX,
          sim.outdoorZ,
          0.7,
          cityWorld.colliders,
          WORLD_BOUNDARY,
          WORLD_BOUNDARY,
        );
        sim.x = safeOut.x;
        sim.y = 0;
        sim.z = safeOut.z;
        sim.yaw = sim.outdoorYaw;
        sim.vy = 0;
        currentInteriorId = '';
        builtChildrenSignature = '';
      }

      const interiorActive = Boolean(interiorWorld && currentInteriorId !== '');
      if (sim.exitGraceTimer > 0) {
        sim.exitGraceTimer = Math.max(0, sim.exitGraceTimer - dt);
      }

      const activeCp = !interiorActive ? activeWorkCheckpointRef.current : null;
      cityWorld.setWorkCheckpointTarget(activeCp ? { x: activeCp.x, z: activeCp.z } : null);

      // Sync or create local rig
      if (char && (!localRig || localRigUserId !== char.userId)) {
        if (localRig) {
          scene.remove(localRig.root);
          localRig.dispose();
        }
        localRig = createCharacterRig(textures.contactShadow, {
          name: char.name,
          ageYears: sim.ageYears,
          gender: char.gender,
          faceStyle: char.faceStyle,
          hairStyle: char.hairStyle,
          outfitStyle: char.outfitStyle,
          shoeStyle: char.shoeStyle,
          shoeColor: char.shoeColor,
          photoUrl: char.photoUrl,
          showPhoto: false,
          skinColor: char.skinColor,
          hairColor: char.hairColor,
          outfitColor: char.outfitColor,
          eyeColor: char.eyeColor,
          drivingVehicleId: interiorActive ? null : char.drivingVehicleId,
          wearingHelmet: wearingHelmetRef.current,
          poseAction: char.poseAction,
          speechText: localSpeechTextRef.current || undefined,
        });
        localRigUserId = char.userId;
        scene.add(localRig.root);
      } else if (!char && localRig) {
        scene.remove(localRig.root);
        localRig.dispose();
        localRig = null;
        localRigUserId = '';
      }

      // Remote Players (hidden while inside a local building interior)
      const activeRemoteIds = new Set<string>();
      for (const rp of remotePlayersRef.current) {
        activeRemoteIds.add(rp.userId);
        const distToPlayer = Math.hypot(rp.x - sim.x, rp.z - sim.z);
        const showRemotePhoto = Boolean(rp.photoUrl && distToPlayer < 14);
        let entry = remoteRigs.get(rp.userId);
        if (!entry) {
          const rig = createCharacterRig(textures.contactShadow, {
            name: rp.name,
            ageYears: rp.ageYears,
            gender: rp.gender,
            faceStyle: rp.faceStyle,
            hairStyle: rp.hairStyle,
            outfitStyle: rp.outfitStyle,
            shoeStyle: rp.shoeStyle,
            shoeColor: rp.shoeColor,
            photoUrl: rp.photoUrl,
            showPhoto: showRemotePhoto,
            skinColor: rp.skinColor,
            hairColor: rp.hairColor,
            outfitColor: rp.outfitColor,
            eyeColor: rp.eyeColor,
            drivingVehicleId: rp.drivingVehicleId,
            poseAction: rp.poseAction,
          });
          rig.root.position.set(rp.x, rp.y, rp.z);
          rig.root.rotation.y = rp.yaw;
          scene.add(rig.root);
          entry = {
            rig,
            targetX: rp.x,
            targetY: rp.y,
            targetZ: rp.z,
            targetYaw: rp.yaw,
            speed: rp.speed,
            isJumping: rp.isJumping,
          };
          remoteRigs.set(rp.userId, entry);
        } else {
          entry.targetX = rp.x;
          entry.targetY = rp.y;
          entry.targetZ = rp.z;
          entry.targetYaw = rp.yaw;
          entry.speed = rp.speed;
          entry.isJumping = rp.isJumping;

          const activeSpeech =
            rp.lastMessage && rp.lastMessageAt && Date.now() - rp.lastMessageAt < 6500
              ? rp.lastMessage
              : undefined;

          applyCharacterAppearance(entry.rig, {
            name: rp.name,
            ageYears: rp.ageYears,
            gender: rp.gender,
            faceStyle: rp.faceStyle,
            hairStyle: rp.hairStyle,
            outfitStyle: rp.outfitStyle,
            shoeStyle: rp.shoeStyle,
            shoeColor: rp.shoeColor,
            photoUrl: rp.photoUrl,
            showPhoto: showRemotePhoto,
            skinColor: rp.skinColor,
            hairColor: rp.hairColor,
            outfitColor: rp.outfitColor,
            eyeColor: rp.eyeColor,
            drivingVehicleId: rp.drivingVehicleId,
            speechText: activeSpeech,
          });
        }

        entry.rig.root.visible = !interiorActive;
        entry.rig.root.position.x = THREE.MathUtils.damp(entry.rig.root.position.x, entry.targetX, 12, dt);
        entry.rig.root.position.y = THREE.MathUtils.damp(entry.rig.root.position.y, entry.targetY, 12, dt);
        entry.rig.root.position.z = THREE.MathUtils.damp(entry.rig.root.position.z, entry.targetZ, 12, dt);

        let diff = entry.targetYaw - entry.rig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entry.rig.root.rotation.y += diff * Math.min(1, dt * 12);

        animateCharacterRig(
          entry.rig,
          dt,
          entry.speed,
          entry.isJumping,
          rp.ageYears,
          elapsed,
          rp.poseAction || 'auto',
        );
      }

      for (const [id, entry] of remoteRigs.entries()) {
        if (!activeRemoteIds.has(id)) {
          scene.remove(entry.rig.root);
          entry.rig.dispose();
          remoteRigs.delete(id);
        }
      }

      // Live 3D Children & Family Outdoors (around Home courtyard or walking near parent)
      const homeZone = char ? getPlayerHomeZone(char) : null;
      const activeChildIds = new Set<string>();
      if (isPlayingRef.current && char && !char.isDeceased) {
        const isDrivingOutdoors = Boolean(char.drivingVehicleId && !interiorActive);
        const distFromHome = homeZone
          ? Math.hypot(sim.x - homeZone.interactX, sim.z - homeZone.interactZ)
          : 999;
        const childrenFollowParent = !interiorActive && !isDrivingOutdoors && distFromHome < 28;

        childrenNow.forEach((child, idx) => {
          activeChildIds.add(child.id);
          let entry = childRigs.get(child.id);
          if (!entry) {
            const rig = createCharacterRig(textures.contactShadow, {
              name: child.name,
              ageYears: child.ageYears,
              gender: idx % 2 === 0 ? 'feminine' : 'masculine',
              hairStyle: 'curly',
              outfitStyle: 'pagne',
              skinColor: child.skinColor,
              hairColor: child.hairColor,
              outfitColor: child.outfitColor,
              eyeColor: '#1c1917',
            });
            const startX = homeZone ? homeZone.interactX - 2 + idx * 1.6 : sim.x + 1.5;
            const startZ = homeZone ? homeZone.interactZ + 1.8 : sim.z + 1.5;
            rig.root.position.set(startX, 0, startZ);
            scene.add(rig.root);
            entry = { rig, ageYears: child.ageYears, x: startX, z: startZ };
            childRigs.set(child.id, entry);
          }

          entry.ageYears = child.ageYears;
          entry.rig.root.visible = !interiorActive;

          if (!interiorActive) {
            const angle = idx * 1.9 + elapsed * 0.45;
            const anchorX = childrenFollowParent
              ? sim.x + Math.cos(angle) * (1.8 + idx * 0.5)
              : (homeZone?.interactX ?? 0) - 2.4 + (idx % 3) * 2.1 + Math.sin(elapsed * 0.8 + idx) * 0.9;
            const anchorZ = childrenFollowParent
              ? sim.z + Math.sin(angle) * (1.8 + idx * 0.5)
              : (homeZone?.interactZ ?? 12) + 2.2 + Math.floor(idx / 3) * 1.8 + Math.cos(elapsed * 0.7 + idx) * 0.8;

            const safeTarget = resolveCollisions(
              anchorX,
              anchorZ,
              0.5,
              cityWorld.colliders,
              WORLD_BOUNDARY,
              WORLD_BOUNDARY,
            );
            const dx = safeTarget.x - entry.x;
            const dz = safeTarget.z - entry.z;
            const stepDist = Math.hypot(dx, dz);
            const followSpd = stepDist > 0.25 ? Math.min(4.6, stepDist * 2.2) : 0;
            if (stepDist > 0.05) {
              const move = Math.min(stepDist, followSpd * dt);
              entry.x += (dx / stepDist) * move;
              entry.z += (dz / stepDist) * move;
              entry.rig.root.rotation.y = Math.atan2(dx, dz);
            }
            entry.rig.root.position.set(entry.x, 0, entry.z);
            applyCharacterAppearance(entry.rig, {
              name: child.name,
              ageYears: child.ageYears,
              gender: idx % 2 === 0 ? 'feminine' : 'masculine',
              hairStyle: 'curly',
              outfitStyle: 'pagne',
              skinColor: child.skinColor,
              hairColor: child.hairColor,
              outfitColor: child.outfitColor,
              eyeColor: '#1c1917',
            });
            animateCharacterRig(entry.rig, dt, followSpd, false, child.ageYears, elapsed, 'auto');
          }
        });

        // Outdoor spouse at home courtyard
        if (char.spouseName && homeZone) {
          if (!outdoorSpouseRig || outdoorSpouseRig.name !== char.spouseName) {
            if (outdoorSpouseRig) {
              scene.remove(outdoorSpouseRig.rig.root);
              outdoorSpouseRig.rig.dispose();
            }
            const sRig = createCharacterRig(textures.contactShadow, {
              name: char.spouseName,
              ageYears: Math.max(18, char.ageYears),
              gender: char.gender === 'masculine' ? 'feminine' : 'masculine',
              hairStyle: 'wavy',
              outfitStyle: 'wax',
              skinColor: char.skinColor,
              hairColor: '#12100e',
              outfitColor: '#059669',
              eyeColor: '#1c1917',
            });
            sRig.root.position.set(homeZone.interactX + 2.6, 0, homeZone.interactZ + 1.4);
            scene.add(sRig.root);
            outdoorSpouseRig = { rig: sRig, name: char.spouseName };
          }
          outdoorSpouseRig.rig.root.visible = !interiorActive;
          animateCharacterRig(outdoorSpouseRig.rig, dt, 0, false, Math.max(18, char.ageYears), elapsed, 'auto');
        } else if (outdoorSpouseRig) {
          scene.remove(outdoorSpouseRig.rig.root);
          outdoorSpouseRig.rig.dispose();
          outdoorSpouseRig = null;
        }
      }

      for (const [cid, entry] of childRigs.entries()) {
        if (!activeChildIds.has(cid)) {
          scene.remove(entry.rig.root);
          entry.rig.dispose();
          childRigs.delete(cid);
        }
      }

      // Active Player Simulation
      let currentSpeed = 0;
      let isJumping = false;
      let simDriving = false;
      let simIsCar = false;
      let simIsPlane = false;
      const ridingBusIdx = ridingBusIndexRef.current;
      const isRidingBus = typeof ridingBusIdx === 'number' && ridingBusIdx >= 0 && !interiorActive;

      if (isPlayingRef.current && char && localRig && !char.isDeceased) {
        const isMortal = char.lifeMode === 'mortal';

        // 1. Aging Progression
        const agingCfg = AGING_SPEED_MULTIPLIERS[char.agingSpeed] || AGING_SPEED_MULTIPLIERS.normal;
        sim.ageYears += (agingCfg.yearsPerMinute / 60) * dt;

        // 2. Needs & Illness Evolution
        const n = sim.needs;
        const thirstRate = wt.weather === 'dry' ? 0.2 : wt.weather === 'harmattan' ? 0.22 : 0.14;
        n.hunger = Math.max(0, n.hunger - 0.12 * dt);
        n.thirst = Math.max(0, n.thirst - thirstRate * dt);
        n.sleep = Math.max(0, n.sleep - 0.09 * dt);
        n.hygiene = Math.max(0, n.hygiene - (wt.weather === 'harmattan' ? 0.1 : 0.07) * dt);
        n.happiness = Math.max(0, n.happiness - (char.poseAction === 'dance' ? -0.15 : 0.05) * dt);
        n.happiness = Math.min(100, n.happiness);

        const minHealth = isMortal ? 0 : 5;
        let healthDelta = 0;
        if (n.hunger < 15 || n.thirst < 15 || n.sleep < 15 || n.hygiene < 12) {
          healthDelta -= isMortal ? 0.35 : 0.15;
        } else if (!char.illness) {
          healthDelta += 0.08;
        }

        if (char.illness) {
          const def = ILLNESS_DEFINITIONS[char.illness.id];
          healthDelta -= def ? def.healthDrainPerSec : 0.25;
        }

        n.health = THREE.MathUtils.clamp(n.health + healthDelta * dt, minHealth, 100);

        // Realistic Illness Check based on Hygiene, Weather, Food & Fatigue (every 18s)
        const nowMs = performance.now();
        if (!char.illness && nowMs - sim.lastIllnessCheckAt > 18000) {
          sim.lastIllnessCheckAt = nowMs;
          let pickedKey: string | null = null;
          if (n.hygiene < 30 && Math.random() < 0.45) {
            pickedKey = n.hunger < 45 ? 'typhoid' : 'skin_infection';
          } else if (n.hunger < 32 && n.hygiene < 48 && Math.random() < 0.36) {
            pickedKey = 'food_poisoning';
          } else if (wt.weather === 'rain' && n.hygiene < 70 && Math.random() < 0.36) {
            pickedKey = 'malaria';
          } else if (wt.weather === 'harmattan' && n.health < 82 && Math.random() < 0.32) {
            pickedKey = 'harmattan_flu';
          } else if (n.sleep < 20 && n.energy < 22 && Math.random() < 0.38) {
            pickedKey = 'exhaustion_fever';
          }

          if (pickedKey && callbacksRef.current.onContractIllness) {
            const prof = ALL_ILLNESS_PROFILES.find((p) => p.key === pickedKey);
            if (prof) {
              callbacksRef.current.onContractIllness({
                id: prof.id,
                name: prof.name,
                severity: 1,
                diagnosedAt: Date.now(),
              });
            }
          }
        }

        // Mortal Mode Death Check
        if (isMortal && !sim.deathTriggered) {
          let deathReason = '';
          if (n.health <= 0.1) {
            deathReason = char.illness
              ? `Complications de ${char.illness.name} non soignées`
              : 'Épuisement vital critique';
          } else if (sim.ageYears >= 108 || (sim.ageYears >= 95 && n.health < 20)) {
            deathReason = `Grand âge paisible à ${Math.floor(sim.ageYears)} ans`;
          }
          if (deathReason) {
            sim.deathTriggered = true;
            callbacksRef.current.onCharacterDeceased?.(deathReason);
          }
        }

        const stageKey = getLifeStage(sim.ageYears, char.lifeMode);
        const stage = LIFE_STAGES[stageKey];
        const canUseVehicle = Boolean(
          !interiorActive &&
            !isRidingBus &&
            char.drivingVehicleId &&
            canOperateVehicle(sim.ageYears, char.drivingVehicleId),
        );
        simDriving = canUseVehicle;
        simIsCar = isCarVehicle(char.drivingVehicleId);
        const simIsBike = isBicycleVehicle(char.drivingVehicleId);
        const simIsBus = isBusVehicle(char.drivingVehicleId);
        simIsPlane = simDriving && isPlaneVehicle(char.drivingVehicleId);

        if (isRidingBus && ridingBusIdx !== null) {
          const busT = cityWorld.getBusTransform(ridingBusIdx);
          if (busT) {
            sim.x = busT.x;
            sim.y = 0.85;
            sim.z = busT.z;
            sim.yaw = busT.yaw;
            sim.vy = 0;
          }
          currentSpeed = 0;
          isJumping = false;
          jumpQueued = false;
          touchInputRef.current.jumpRequested = false;

          localRig.root.position.set(sim.x, sim.y, sim.z);
          localRig.root.rotation.y = sim.yaw;
          applyCharacterAppearance(localRig, {
            name: char.name,
            ageYears: sim.ageYears,
            gender: char.gender,
            faceStyle: char.faceStyle,
            hairStyle: char.hairStyle,
            outfitStyle: char.outfitStyle,
            shoeStyle: char.shoeStyle,
            shoeColor: char.shoeColor,
            photoUrl: char.photoUrl,
            showPhoto: false,
            skinColor: char.skinColor,
            hairColor: char.hairColor,
            outfitColor: char.outfitColor,
            eyeColor: char.eyeColor,
            drivingVehicleId: null,
            wearingHelmet: false,
            speechText: localSpeechTextRef.current || undefined,
          });
          animateCharacterRig(localRig, dt, 0, false, sim.ageYears, elapsed, 'sit');
        } else {
          // 3. Movement Input + Sub-Stepped Solid Collision Resolution
          let inForward = 0;
          let inRight = 0;
          if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) inForward += 1;
          if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) inForward -= 1;
          if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) inRight += 1;
          if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) inRight -= 1;

          const touch = touchInputRef.current;
          if (Math.abs(touch.moveX) > 0.1 || Math.abs(touch.moveY) > 0.1) {
            inRight += touch.moveX;
            inForward += touch.moveY;
          }

          const wantRun = heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight') || touch.run;
          const canSprint = (stage.canRun || simDriving) && n.energy > 4;

          let maxSpeed = stage.walkSpeed;
          if (simDriving) {
            const isTricycle = char.drivingVehicleId === 'tricycle_cargo';
            if (simIsPlane) {
              maxSpeed = wantRun ? 34.0 : 24.0;
            } else if (simIsBus) {
              maxSpeed = wantRun ? 17.0 : 12.0;
            } else if (simIsBike) {
              maxSpeed = wantRun ? 15.0 : 10.5;
            } else if (simIsCar) {
              maxSpeed = wantRun ? 19.0 : 13.0;
            } else {
              maxSpeed = wantRun ? (isTricycle ? 13.5 : 16.5) : isTricycle ? 9.5 : 11.5;
            }
          } else if (interiorActive) {
            maxSpeed = wantRun && canSprint ? Math.min(stage.runSpeed, 6.2) : Math.min(stage.walkSpeed, 4.4);
          } else if (wantRun && canSprint) {
            maxSpeed = stage.runSpeed;
          }

          _forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
          _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
          _moveDir
            .set(0, 0, 0)
            .addScaledVector(_forward, inForward)
            .addScaledVector(_right, inRight);

          const activeColliders =
            simIsPlane && sim.y > 4.5
              ? []
              : interiorWorld
              ? interiorWorld.colliders
              : cityWorld.colliders;
          const boundX = interiorWorld ? interiorWorld.roomHalfW - 0.55 : WORLD_BOUNDARY;
          const boundZ = interiorWorld ? interiorWorld.roomHalfD - 0.55 : WORLD_BOUNDARY;
          const playerRadius = simDriving
            ? simIsPlane || simIsBus
              ? 2.1
              : simIsCar
              ? 1.45
              : simIsBike
              ? 0.72
              : 0.95
            : 0.62;

          if (_moveDir.lengthSq() > 0.01) {
            if (char.poseAction !== 'auto') {
              callbacksRef.current.onUpdatePose?.('auto');
            }
            _moveDir.normalize();
            currentSpeed = maxSpeed;

            const totalDx = _moveDir.x * currentSpeed * dt;
            const totalDz = _moveDir.z * currentSpeed * dt;
            const totalDist = Math.hypot(totalDx, totalDz);
            const steps = Math.max(1, Math.ceil(totalDist / 0.35));
            let curX = sim.x;
            let curZ = sim.z;
            for (let s = 0; s < steps; s++) {
              const resolved = resolveCollisions(
                curX + totalDx / steps,
                curZ + totalDz / steps,
                playerRadius,
                activeColliders,
                boundX,
                boundZ,
              );
              curX = resolved.x;
              curZ = resolved.z;
            }
            sim.x = curX;
            sim.z = curZ;

            const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
            let yawDiff = targetYaw - sim.yaw;
            while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
            while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
            sim.yaw += yawDiff * Math.min(1, dt * (simIsPlane ? 7 : 14));

            if (!simDriving) {
              soundEngine.playFootstep(sim.ageYears, wantRun && canSprint);
              if (wantRun && canSprint) {
                n.energy = Math.max(0, n.energy - 1.4 * dt);
              }
            }
          } else {
            const energyCap = char.illness ? 70 : 100;
            n.energy = Math.min(energyCap, n.energy + 0.6 * dt);
          }

          // Auto-exit interior if walking onto the south exit door threshold
          if (interiorWorld && sim.exitGraceTimer <= 0) {
            const exitDoor = interiorWorld.stations.find((s) => s.kind === 'exit');
            if (exitDoor) {
              const distExit = Math.hypot(sim.x - exitDoor.x, sim.z - exitDoor.z);
              if (distExit < 0.95 && _moveDir.z > 0.3) {
                sim.exitGraceTimer = 1.0;
                callbacksRef.current.onExitInterior?.();
              }
            }
          }

          // Motorcycle Helmet Enforcement Check outdoors
          if (
            !interiorActive &&
            simDriving &&
            isMotorcycleVehicle(char.drivingVehicleId) &&
            !wearingHelmetRef.current &&
            currentSpeed > 1.2
          ) {
            sim.noHelmetTimer += dt;
            if (sim.noHelmetTimer >= 3.5) {
              sim.noHelmetTimer = -12;
              callbacksRef.current.onPoliceViolation?.('no_helmet');
            }
          } else {
            sim.noHelmetTimer = Math.max(0, Math.min(sim.noHelmetTimer, 0));
          }

          // 4. Flight Controls (Planes) OR Jump (Foot)
          if (simIsPlane) {
            const wantClimb = heldKeys.has('Space') || touch.jumpRequested;
            const wantDescend = heldKeys.has('ControlLeft') || heldKeys.has('KeyC');
            if (wantClimb) {
              sim.y = Math.min(52, sim.y + 13 * dt);
              sim.vy = 0;
            } else if (wantDescend) {
              sim.y = Math.max(0, sim.y - 13 * dt);
              sim.vy = 0;
            } else if (currentSpeed < 1.0 && sim.y > 0.05) {
              sim.y = Math.max(0, sim.y - 4.0 * dt);
            }
            jumpQueued = false;
            touch.jumpRequested = false;
            isJumping = false;
          } else {
            if ((jumpQueued || touch.jumpRequested) && sim.y <= 0.01 && stage.canJump && !simDriving) {
              sim.vy = 6.8;
              soundEngine.playJump();
            }
            jumpQueued = false;
            touch.jumpRequested = false;

            if (sim.y > 0 || sim.vy !== 0) {
              sim.vy -= 18.5 * dt;
              sim.y += sim.vy * dt;
              if (sim.y <= 0) {
                sim.y = 0;
                sim.vy = 0;
              }
            }
            isJumping = sim.y > 0.08;
          }

          // Apply to Local Rig
          localRig.root.position.set(sim.x, sim.y, sim.z);
          localRig.root.rotation.y = sim.yaw;
          applyCharacterAppearance(localRig, {
            name: char.name,
            ageYears: sim.ageYears,
            gender: char.gender,
            faceStyle: char.faceStyle,
            hairStyle: char.hairStyle,
            outfitStyle: char.outfitStyle,
            shoeStyle: char.shoeStyle,
            shoeColor: char.shoeColor,
            photoUrl: char.photoUrl,
            showPhoto: false,
            skinColor: char.skinColor,
            hairColor: char.hairColor,
            outfitColor: char.outfitColor,
            eyeColor: char.eyeColor,
            drivingVehicleId: simDriving ? char.drivingVehicleId : null,
            wearingHelmet: wearingHelmetRef.current,
            speechText: localSpeechTextRef.current || undefined,
          });
          animateCharacterRig(
            localRig,
            dt,
            currentSpeed,
            isJumping,
            sim.ageYears,
            elapsed,
            char.poseAction || 'auto',
          );
        }

        // 5. Third-Person Camera (clamped inside interior walls when indoors)
        const focusHeight = simIsPlane ? 1.8 : simDriving || isRidingBus ? 1.35 : sim.ageYears < 4 ? 0.65 : 1.45;
        _camTarget.set(sim.x, sim.y + focusHeight, sim.z);
        const effCamDist = interiorWorld
          ? Math.min(camDist, 5.2)
          : simIsPlane
          ? Math.max(camDist, 12.5)
          : simIsBus || isRidingBus
          ? Math.max(camDist, 9.5)
          : camDist;
        const horizDist = Math.cos(camPitch) * effCamDist;
        const vertDist = Math.sin(camPitch) * effCamDist;
        let desX = sim.x + Math.sin(camYaw) * horizDist;
        let desY = sim.y + focusHeight + vertDist;
        let desZ = sim.z + Math.cos(camYaw) * horizDist;
        if (interiorWorld) {
          desX = THREE.MathUtils.clamp(desX, -interiorWorld.roomHalfW + 0.8, interiorWorld.roomHalfW - 0.8);
          desZ = THREE.MathUtils.clamp(desZ, -interiorWorld.roomHalfD + 0.8, interiorWorld.roomHalfD - 0.8);
          desY = Math.min(desY, 4.7);
        }
        _camDesired.set(desX, desY, desZ);
        camera.position.lerp(_camDesired, 1 - Math.exp(-10 * dt));
        camera.lookAt(_camTarget);

        // 6. Nearby Interaction Detection (Interior stations OR Outdoor buildings/players/children)
        let found: NearbyInteractionTarget | null = null;
        if (interiorWorld) {
          interiorWorld.update(dt, elapsed);
          let bestDist = 3.0;
          for (const st of interiorWorld.stations) {
            const dist = Math.hypot(st.x - sim.x, st.z - sim.z);
            if (dist < st.radius && dist < bestDist) {
              bestDist = dist;
              found = { type: 'station', station: st };
            }
          }
        } else {
          let bestDist = 4.8;
          for (const rp of remotePlayersRef.current) {
            const dist = Math.hypot(rp.x - sim.x, rp.z - sim.z);
            if (dist < bestDist) {
              bestDist = dist;
              found = { type: 'player', player: rp };
            }
          }
          if (!found) {
            for (const ch of childrenNow) {
              const entry = childRigs.get(ch.id);
              if (!entry) continue;
              const dist = Math.hypot(entry.x - sim.x, entry.z - sim.z);
              if (dist < 2.6 && dist < bestDist) {
                bestDist = dist;
                found = { type: 'child', child: ch };
              }
            }
          }
          if (!found) {
            for (const b of BUILDING_ZONES) {
              const dist = Math.hypot(b.interactX - sim.x, b.interactZ - sim.z);
              if (dist < 2.3 && dist < bestDist) {
                bestDist = dist;
                found = { type: 'building', building: b };
              }
            }
          }
          if (!found) {
            const nearestNpc = cityWorld.findNearestNpc(sim.x, sim.z, 3.2);
            if (nearestNpc) {
              bestDist = nearestNpc.distance;
              found = { type: 'npc', npc: nearestNpc };
            }
          }
          if (!found) {
            for (const b of BUILDING_ZONES) {
              const dist = Math.hypot(b.interactX - sim.x, b.interactZ - sim.z);
              if (dist < 4.7 && dist < bestDist) {
                bestDist = dist;
                found = { type: 'building', building: b };
              }
            }
          }
        }

        const nextKey = found
          ? found.type === 'building'
            ? `b:${found.building?.id}`
            : found.type === 'station'
            ? `s:${found.station?.id}`
            : found.type === 'child'
            ? `c:${found.child?.id}`
            : found.type === 'npc'
            ? `n:${found.npc?.id}`
            : `p:${found.player?.userId}`
          : '';
        if (nextKey !== lastNearbyKey) {
          lastNearbyKey = nextKey;
          currentNearby = found;
          callbacksRef.current.onNearbyChange(found);
        } else {
          currentNearby = found;
        }

        if (interactQueued && currentNearby) {
          if (currentNearby.type === 'station' && currentNearby.station) {
            if (currentNearby.station.kind === 'exit') {
              callbacksRef.current.onExitInterior?.();
            } else {
              callbacksRef.current.onInteractStation?.(currentNearby.station);
            }
          } else {
            callbacksRef.current.onInteract(currentNearby);
          }
        }
        interactQueued = false;

        // Check proximity to active work checkpoint
        const isNearCpNow = Boolean(
          activeCp && !interiorActive && Math.hypot(activeCp.x - sim.x, activeCp.z - sim.z) < 4.5,
        );
        if (isNearCpNow !== lastNearWorkCp) {
          lastNearWorkCp = isNearCpNow;
          callbacksRef.current.onNearWorkCheckpoint?.(isNearCpNow);
        }

        // 7. Throttled Network & HUD Sync (share outdoor coordinates while indoors so players stay in town)
        const now = performance.now();
        const reportX = interiorActive ? sim.outdoorX : sim.x;
        const reportZ = interiorActive ? sim.outdoorZ : sim.z;
        if (now - lastNetMoveAt > 65) {
          lastNetMoveAt = now;
          callbacksRef.current.onEmitMove({
            x: reportX,
            y: interiorActive ? 0 : sim.y,
            z: reportZ,
            yaw: sim.yaw,
            speed: interiorActive ? 0 : currentSpeed,
            isJumping: interiorActive ? false : isJumping,
          });
        }
        if (now - lastHudSyncAt > 250) {
          lastHudSyncAt = now;
          callbacksRef.current.onHudTick({
            x: reportX,
            y: interiorActive ? 0 : sim.y,
            z: reportZ,
            yaw: sim.yaw,
            ageYears: sim.ageYears,
            needs: { ...sim.needs },
          });
        }
      } else {
        if (lastNearWorkCp) {
          lastNearWorkCp = false;
          callbacksRef.current.onNearWorkCheckpoint?.(false);
        }
        const orbitAngle = elapsed * 0.14;
        camera.position.set(
          Math.cos(orbitAngle) * 40,
          16 + Math.sin(elapsed * 0.25) * 2.5,
          Math.sin(orbitAngle) * 40,
        );
        camera.lookAt(0, 3.5, 0);
      }

      _playerPos.set(sim.x, sim.y, sim.z);
      const cityEvents = cityWorld.update(dt, elapsed, wt, {
        playerPos: _playerPos,
        playerSpeed: currentSpeed,
        playerYaw: sim.yaw,
        isDriving: simDriving,
        isPlayerCar: simIsCar || isBusVehicle(char?.drivingVehicleId),
        isPlayerPlane: simIsPlane,
        ridingBusIndex: isRidingBus ? ridingBusIdx : null,
        policePursuitActive: Boolean(policePursuitRef.current),
        interiorActive,
      });

      const nextStopId = cityEvents.nearestBusStop?.id ?? '';
      if (nextStopId !== lastBusStopId) {
        lastBusStopId = nextStopId;
        callbacksRef.current.onNearBusStopChange?.(cityEvents.nearestBusStop);
      }

      const nextBoardingKey = cityEvents.boardingBus
        ? `${cityEvents.boardingBus.busIndex}:${cityEvents.boardingBus.stopName ?? ''}`
        : '';
      if (nextBoardingKey !== lastBoardingBusKey) {
        lastBoardingBusKey = nextBoardingKey;
        callbacksRef.current.onBoardingBusChange?.(cityEvents.boardingBus);
      }

      if (cityEvents.lightPhase !== lastLightPhase) {
        lastLightPhase = cityEvents.lightPhase;
        callbacksRef.current.onTrafficLightChange?.(cityEvents.lightPhase);
      }

      if (cityEvents.trafficV2VCrash) {
        soundEngine.playCrash();
      }

      if (cityEvents.playerVehicleCrash && isPlayingRef.current && char) {
        soundEngine.playCrash();
        const crashInfo = cityEvents.playerVehicleCrash;
        if (crashInfo.speed > 7 && !char.illness && Math.random() < 0.42) {
          const prof = ALL_ILLNESS_PROFILES.find((p) => p.key === 'accident_trauma');
          if (prof) {
            callbacksRef.current.onContractIllness?.({
              id: prof.id,
              name: prof.name,
              severity: 1,
              diagnosedAt: Date.now(),
            });
          }
        }
        callbacksRef.current.onPlayerCrash?.(crashInfo);
      }

      if (cityEvents.playerHitOnFoot && isPlayingRef.current && char) {
        soundEngine.playCrash();
        const minH = char.lifeMode === 'mortal' ? 0 : 5;
        sim.needs.health = Math.max(minH, sim.needs.health - 15);
        const safeKnock = resolveCollisions(
          sim.x + Math.cos(sim.yaw) * 1.4,
          sim.z + Math.sin(sim.yaw) * 1.4,
          0.62,
          cityWorld.colliders,
          WORLD_BOUNDARY,
          WORLD_BOUNDARY,
        );
        sim.x = safeKnock.x;
        sim.z = safeKnock.z;
        if (!char.illness && Math.random() < 0.35) {
          const prof = ALL_ILLNESS_PROFILES.find((p) => p.key === 'accident_trauma');
          if (prof) {
            callbacksRef.current.onContractIllness?.({
              id: prof.id,
              name: prof.name,
              severity: 1,
              diagnosedAt: Date.now(),
            });
          }
        }
      }

      if (cityEvents.ranRedLight && isPlayingRef.current && char) {
        callbacksRef.current.onPoliceViolation?.('red_light');
      }

      if (cityEvents.policeCaughtPlayer && isPlayingRef.current && policePursuitRef.current) {
        callbacksRef.current.onPoliceCaught?.();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('uvsf:teleport', onTeleport);
      window.removeEventListener('uvsf:npc-interact', onNpcInteract);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);

      if (localRig) localRig.dispose();
      for (const entry of remoteRigs.values()) entry.rig.dispose();
      remoteRigs.clear();
      for (const entry of childRigs.values()) entry.rig.dispose();
      childRigs.clear();
      if (outdoorSpouseRig) outdoorSpouseRig.rig.dispose();
      if (interiorWorld) interiorWorld.dispose();
      cityWorld.dispose();
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [touchInputRef]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full overflow-hidden"
      style={{ zIndex: 0 }}
    />
  );
};
