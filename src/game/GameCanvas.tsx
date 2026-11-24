import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AGING_SPEED_MULTIPLIERS,
  BUILDING_ZONES,
  getLifeStage,
  LIFE_STAGES,
  WORLD_BOUNDARY,
} from '../shared/gameData.ts';
import type {
  BuildingZone,
  CharacterData,
  RemotePlayerState,
  WorldTimeState,
} from '../shared/types.ts';
import { soundEngine } from './audio.ts';
import {
  animateCharacterRig,
  applyCharacterAppearance,
  CharacterRig,
  createCharacterRig,
} from './characterMesh.ts';
import { buildCityWorld } from './cityWorld.ts';
import { createCityTextures } from './textures.ts';

export interface TouchInputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (forward is -1 or +1 normalized)
  run: boolean;
  jumpRequested: boolean;
}

export interface NearbyInteractionTarget {
  type: 'building' | 'player';
  building?: BuildingZone;
  player?: RemotePlayerState;
}

interface GameCanvasProps {
  isPlaying: boolean;
  character: CharacterData | null;
  remotePlayers: RemotePlayerState[];
  worldTime: WorldTimeState;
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
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _playerPos = new THREE.Vector3();

export const GameCanvas: React.FC<GameCanvasProps> = ({
  isPlaying,
  character,
  remotePlayers,
  worldTime,
  touchInputRef,
  onHudTick,
  onEmitMove,
  onNearbyChange,
  onInteract,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Mutable refs so the 60fps loop never restarts on React state changes
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const characterRef = useRef(character);
  characterRef.current = character;

  const remotePlayersRef = useRef(remotePlayers);
  remotePlayersRef.current = remotePlayers;

  const worldTimeRef = useRef(worldTime);
  worldTimeRef.current = worldTime;

  const callbacksRef = useRef({
    onHudTick,
    onEmitMove,
    onNearbyChange,
    onInteract,
  });
  callbacksRef.current = {
    onHudTick,
    onEmitMove,
    onNearbyChange,
    onInteract,
  };

  // Keep live simulation state synced when character changes from server actions
  const simStateRef = useRef({
    x: 0,
    y: 0,
    z: 12,
    vy: 0,
    yaw: 0,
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
  });

  useEffect(() => {
    if (!character) {
      simStateRef.current.syncedUserId = '';
      return;
    }
    const sim = simStateRef.current;
    if (sim.syncedUserId !== character.userId) {
      sim.syncedUserId = character.userId;
      sim.x = character.x;
      sim.y = character.y;
      sim.z = character.z;
      sim.yaw = character.yaw;
      sim.ageYears = character.ageYears;
    } else {
      // Adopt server-mutated needs & age if higher/updated from an activity
      if (Math.abs(character.ageYears - sim.ageYears) > 0.5) {
        sim.ageYears = character.ageYears;
      }
    }
    sim.needs = { ...character.needs, health: Math.max(5, character.needs.health) };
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
    scene.background = new THREE.Color('#8ecae6');
    scene.fog = new THREE.FogExp2('#8ecae6', 0.0052);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      58,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.15,
      360,
    );
    camera.position.set(0, 12, 28);

    // 3-point atmospheric rig
    const hemiLight = new THREE.HemisphereLight('#bae6fd', '#3f6212', 0.75);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff5e0', 1.6);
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

    const textures = createCityTextures(renderer.capabilities.getMaxAnisotropy());
    const cityWorld = buildCityWorld(scene, textures, sunLight, hemiLight);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Local Player Rig (created when character exists)
    let localRig: CharacterRig | null = null;
    let localRigUserId = '';

    // Remote Player Rigs Map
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

    // Input Tracking (separate continuous held keys & edge-triggered actions)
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
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      heldKeys.add(e.code);
      if (e.code === 'Space' && !e.repeat) {
        jumpQueued = true;
      }
      if (e.code === 'KeyE' && !e.repeat) {
        interactQueued = true;
      }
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
      if (e.pointerId === activeTouchLookId) {
        activeTouchLookId = null;
      }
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
      simStateRef.current.x = detail.x;
      simStateRef.current.y = 0;
      simStateRef.current.z = detail.z;
      simStateRef.current.vy = 0;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('resize', onResize);
    window.addEventListener('uvsf:teleport', onTeleport);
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

    function resolveBuildingCollisions(x: number, z: number, radius: number): { x: number; z: number } {
      let nx = THREE.MathUtils.clamp(x, -WORLD_BOUNDARY, WORLD_BOUNDARY);
      let nz = THREE.MathUtils.clamp(z, -WORLD_BOUNDARY, WORLD_BOUNDARY);

      for (const box of cityWorld.colliders) {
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
            nx = box.maxX + radius;
          }
        }
      }
      return { x: nx, z: nz };
    }

    function tick() {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const char = characterRef.current;
      const sim = simStateRef.current;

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
          skinColor: char.skinColor,
          hairColor: char.hairColor,
          outfitColor: char.outfitColor,
          eyeColor: char.eyeColor,
          drivingVehicleId: char.drivingVehicleId,
        });
        localRigUserId = char.userId;
        scene.add(localRig.root);
      } else if (!char && localRig) {
        scene.remove(localRig.root);
        localRig.dispose();
        localRig = null;
        localRigUserId = '';
      }

      // Update Remote Players
      const activeRemoteIds = new Set<string>();
      for (const rp of remotePlayersRef.current) {
        activeRemoteIds.add(rp.userId);
        let entry = remoteRigs.get(rp.userId);
        if (!entry) {
          const rig = createCharacterRig(textures.contactShadow, {
            name: rp.name,
            ageYears: rp.ageYears,
            gender: rp.gender,
            faceStyle: rp.faceStyle,
            hairStyle: rp.hairStyle,
            outfitStyle: rp.outfitStyle,
            skinColor: rp.skinColor,
            hairColor: rp.hairColor,
            outfitColor: rp.outfitColor,
            eyeColor: rp.eyeColor,
            drivingVehicleId: rp.drivingVehicleId,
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
            skinColor: rp.skinColor,
            hairColor: rp.hairColor,
            outfitColor: rp.outfitColor,
            eyeColor: rp.eyeColor,
            drivingVehicleId: rp.drivingVehicleId,
            speechText: activeSpeech,
          });
        }

        entry.rig.root.position.x = THREE.MathUtils.damp(entry.rig.root.position.x, entry.targetX, 12, dt);
        entry.rig.root.position.y = THREE.MathUtils.damp(entry.rig.root.position.y, entry.targetY, 12, dt);
        entry.rig.root.position.z = THREE.MathUtils.damp(entry.rig.root.position.z, entry.targetZ, 12, dt);

        // Shortest-angle yaw damping
        let diff = entry.targetYaw - entry.rig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entry.rig.root.rotation.y += diff * Math.min(1, dt * 12);

        animateCharacterRig(entry.rig, dt, entry.speed, entry.isJumping, rp.ageYears, elapsed);
      }

      for (const [id, entry] of remoteRigs.entries()) {
        if (!activeRemoteIds.has(id)) {
          scene.remove(entry.rig.root);
          entry.rig.dispose();
          remoteRigs.delete(id);
        }
      }

      // Active Player Simulation
      let currentSpeed = 0;
      let isJumping = false;

      if (isPlayingRef.current && char && localRig) {
        // 1. Aging Progression (never dies, continues past 100, 200, 500+ years)
        const agingCfg = AGING_SPEED_MULTIPLIERS[char.agingSpeed] || AGING_SPEED_MULTIPLIERS.normal;
        sim.ageYears += (agingCfg.yearsPerMinute / 60) * dt;

        // 2. Needs Evolution (health never drops below 5)
        const n = sim.needs;
        n.hunger = Math.max(0, n.hunger - 0.12 * dt);
        n.thirst = Math.max(0, n.thirst - 0.16 * dt);
        n.sleep = Math.max(0, n.sleep - 0.09 * dt);
        n.hygiene = Math.max(0, n.hygiene - 0.07 * dt);
        n.happiness = Math.max(0, n.happiness - 0.05 * dt);
        if (n.hunger < 15 || n.thirst < 15 || n.sleep < 15) {
          n.health = Math.max(5, n.health - 0.15 * dt);
        } else {
          n.health = Math.min(100, n.health + 0.08 * dt);
        }

        const stageKey = getLifeStage(sim.ageYears);
        const stage = LIFE_STAGES[stageKey];
        const isDriving = Boolean(char.drivingVehicleId && stage.canDrive);

        // 3. Movement Input (WASD / ZQSD via physical KeyW/A/S/D + Arrow keys + Mobile Stick)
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

        const wantRun =
          heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight') || touch.run;
        const canSprint = (stage.canRun || isDriving) && n.energy > 4;

        let maxSpeed = stage.walkSpeed;
        if (isDriving) {
          maxSpeed = wantRun ? 15.5 : 10.5;
        } else if (wantRun && canSprint) {
          maxSpeed = stage.runSpeed;
        }

        _forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
        _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
        _moveDir
          .set(0, 0, 0)
          .addScaledVector(_forward, inForward)
          .addScaledVector(_right, inRight);

        if (_moveDir.lengthSq() > 0.01) {
          _moveDir.normalize();
          currentSpeed = maxSpeed;
          const nextX = sim.x + _moveDir.x * currentSpeed * dt;
          const nextZ = sim.z + _moveDir.z * currentSpeed * dt;
          const resolved = resolveBuildingCollisions(nextX, nextZ, isDriving ? 1.5 : 0.65);
          sim.x = resolved.x;
          sim.z = resolved.z;

          const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
          let yawDiff = targetYaw - sim.yaw;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          sim.yaw += yawDiff * Math.min(1, dt * 14);

          if (!isDriving) {
            soundEngine.playFootstep(sim.ageYears, wantRun && canSprint);
            if (wantRun && canSprint) {
              n.energy = Math.max(0, n.energy - 1.4 * dt);
            }
          }
        } else {
          n.energy = Math.min(100, n.energy + 0.6 * dt);
        }

        // 4. Jump (only if age >= 4 and not driving)
        if ((jumpQueued || touch.jumpRequested) && sim.y <= 0.01 && stage.canJump && !isDriving) {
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
          skinColor: char.skinColor,
          hairColor: char.hairColor,
          outfitColor: char.outfitColor,
          eyeColor: char.eyeColor,
          drivingVehicleId: isDriving ? char.drivingVehicleId : null,
        });
        animateCharacterRig(localRig, dt, currentSpeed, isJumping, sim.ageYears, elapsed);

        // 5. Third-Person Camera Smooth Follow
        const focusHeight = isDriving ? 1.5 : sim.ageYears < 4 ? 0.65 : 1.45;
        _camTarget.set(sim.x, sim.y + focusHeight, sim.z);
        const horizDist = Math.cos(camPitch) * camDist;
        const vertDist = Math.sin(camPitch) * camDist;
        _camDesired.set(
          sim.x + Math.sin(camYaw) * horizDist,
          sim.y + focusHeight + vertDist,
          sim.z + Math.cos(camYaw) * horizDist,
        );
        camera.position.lerp(_camDesired, 1 - Math.exp(-10 * dt));
        camera.lookAt(_camTarget);

        // 6. Nearby Building / Player Detection
        let found: NearbyInteractionTarget | null = null;
        let bestDist = 4.6;

        for (const rp of remotePlayersRef.current) {
          const dist = Math.hypot(rp.x - sim.x, rp.z - sim.z);
          if (dist < bestDist) {
            bestDist = dist;
            found = { type: 'player', player: rp };
          }
        }
        if (!found) {
          for (const b of BUILDING_ZONES) {
            const dist = Math.hypot(b.interactX - sim.x, b.interactZ - sim.z);
            if (dist < 4.5 && dist < bestDist) {
              bestDist = dist;
              found = { type: 'building', building: b };
            }
          }
        }

        const nextKey = found
          ? found.type === 'building'
            ? `b:${found.building?.id}`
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
          callbacksRef.current.onInteract(currentNearby);
        }
        interactQueued = false;

        // 7. Throttled Network & HUD Sync
        const now = performance.now();
        if (now - lastNetMoveAt > 65) {
          lastNetMoveAt = now;
          callbacksRef.current.onEmitMove({
            x: sim.x,
            y: sim.y,
            z: sim.z,
            yaw: sim.yaw,
            speed: currentSpeed,
            isJumping,
          });
        }
        if (now - lastHudSyncAt > 250) {
          lastHudSyncAt = now;
          callbacksRef.current.onHudTick({
            x: sim.x,
            y: sim.y,
            z: sim.z,
            yaw: sim.yaw,
            ageYears: sim.ageYears,
            needs: { ...sim.needs },
          });
        }
      } else {
        // Title Screen Atmospheric Live-World Camera Pan
        const orbitAngle = elapsed * 0.14;
        camera.position.set(
          Math.cos(orbitAngle) * 38,
          16 + Math.sin(elapsed * 0.25) * 2.5,
          Math.sin(orbitAngle) * 38,
        );
        camera.lookAt(0, 3.5, 0);
      }

      _playerPos.set(sim.x, sim.y, sim.z);
      cityWorld.update(dt, elapsed, worldTimeRef.current, _playerPos);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('uvsf:teleport', onTeleport);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);

      if (localRig) localRig.dispose();
      for (const entry of remoteRigs.values()) entry.rig.dispose();
      remoteRigs.clear();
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
