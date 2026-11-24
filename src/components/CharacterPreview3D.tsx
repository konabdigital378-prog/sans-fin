import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  animateCharacterRig,
  applyCharacterAppearance,
  CharacterRig,
  createCharacterRig,
} from '../game/characterMesh.ts';
import type { Gender, HairStyle, OutfitStyle } from '../shared/types.ts';

interface CharacterPreview3DProps {
  name: string;
  ageYears: number;
  gender: Gender;
  faceStyle: number;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  eyeColor: string;
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = (props) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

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

    const w = container.clientWidth || 240;
    const h = container.clientHeight || 300;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 30);
    camera.position.set(0, 1.35, 3.3);
    camera.lookAt(0, 0.9, 0);

    const hemi = new THREE.HemisphereLight('#e0f2fe', '#334155', 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#fffbeb', 1.6);
    key.position.set(2.5, 4, 3);
    scene.add(key);

    // Contact shadow canvas
    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext('2d')!;
    const grad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 64, 64);
    const shadowTex = new THREE.CanvasTexture(sc);

    const p = propsRef.current;
    const rig: CharacterRig = createCharacterRig(shadowTex, {
      name: p.name || 'Citoyen',
      ageYears: p.ageYears,
      gender: p.gender,
      faceStyle: p.faceStyle,
      hairStyle: p.hairStyle,
      outfitStyle: p.outfitStyle,
      skinColor: p.skinColor,
      hairColor: p.hairColor,
      outfitColor: p.outfitColor,
      eyeColor: p.eyeColor,
      showNametag: false,
    });
    scene.add(rig.root);

    // Pedestal disc
    const pedGeo = new THREE.CylinderGeometry(0.75, 0.85, 0.08, 28);
    const pedMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.5,
      roughness: 0.35,
    });
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = -0.04;
    scene.add(ped);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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
      const cur = propsRef.current;

      applyCharacterAppearance(rig, {
        name: cur.name || 'Citoyen',
        ageYears: cur.ageYears,
        gender: cur.gender,
        faceStyle: cur.faceStyle,
        hairStyle: cur.hairStyle,
        outfitStyle: cur.outfitStyle,
        skinColor: cur.skinColor,
        hairColor: cur.hairColor,
        outfitColor: cur.outfitColor,
        eyeColor: cur.eyeColor,
      });

      const previewSpeed = cur.ageYears < 4 ? 1.5 : 2.6;
      animateCharacterRig(rig, dt, previewSpeed, false, cur.ageYears, elapsed);
      rig.root.rotation.y = Math.sin(elapsed * 0.7) * 0.45;

      const camH = cur.ageYears < 4 ? 0.55 : cur.ageYears < 13 ? 0.8 : 1.05;
      const camZ = cur.ageYears < 4 ? 2.1 : cur.ageYears < 13 ? 2.6 : 3.15;
      camera.position.set(0, camH + 0.3, camZ);
      camera.lookAt(0, camH * 0.85, 0);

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
      rig.dispose();
      pedGeo.dispose();
      pedMat.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full min-h-[240px]" />;
};

export const CharacterAvatarSvg: React.FC<{
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  eyeColor: string;
  ageYears: number;
  size?: number;
}> = ({ skinColor, hairColor, outfitColor, eyeColor, ageYears, size = 48 }) => {
  const effectiveHair = ageYears >= 60 ? '#e2e8f0' : hairColor;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="rounded-full bg-sky-900 border-2 border-sky-300 shrink-0"
    >
      <circle cx="32" cy="32" r="32" fill="#0c4a6e" />
      <path d="M12 64 C14 48, 50 48, 52 64 Z" fill={outfitColor} />
      <circle cx="32" cy="30" r="14" fill={skinColor} />
      <path d="M17 26 C18 12, 46 12, 47 26 C42 20, 22 20, 17 26 Z" fill={effectiveHair} />
      <circle cx="27" cy="30" r="2.2" fill={eyeColor} />
      <circle cx="37" cy="30" r="2.2" fill={eyeColor} />
      <path d="M27 36 Q32 40 37 36" fill="none" stroke="#7f1d1d" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};
