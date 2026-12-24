// Soft clouds for the story scenes (dust, smoke, steam): discs that always face the camera, thin at the rim, each with its own size and
// strength. Spheres read as bubbles (the critic, 2026-12-24).
import * as THREE from 'three';

let disc = null;
function softDisc() {
  if (disc || typeof document === 'undefined') return disc;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.45, 'rgba(255,255,255,0.55)'); k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k; g.fillRect(0, 0, 64, 64);
  disc = new THREE.CanvasTexture(c);
  return disc;
}

/** `n` soft discs in `group`: put(i, position, size, strength 0..1), then end() once a frame. */
export function softCloud(group, n, color, opacity = 0.6) {
  const geo = new THREE.PlaneGeometry(2, 2), fade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  geo.setAttribute('fade', fade);
  const mat = new THREE.MeshBasicMaterial({ color, map: softDisc(), transparent: true, opacity, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade; varying float vFade;')
      .replace('#include <project_vertex>', 'vFade = fade;\nvec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\nmvPosition.xy += position.xy * length(instanceMatrix[0].xyz);\ngl_Position = projectionMatrix * mvPosition;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  mesh.frustumCulled = false; mesh.userData.soft = true; group.add(mesh);
  return {
    mesh,
    put(i, at, size, strength = 1) { mesh.setMatrixAt(i, m.compose(at, q, s.setScalar(Math.max(1e-4, size)))); fade.setX(i, strength); },
    end() { mesh.instanceMatrix.needsUpdate = fade.needsUpdate = true; },
  };
}

/** Flames of torches and fires, soft and glowing: `n` of them in `group`; put(i, at, t, size), then end() once a frame. Fire tongues made of discs that rise and shrink. */
export function softFlames(group, n, per = 12) {
  const outer = softCloud(group, n * per, '#ff6a14', 0.85), core = softCloud(group, n * per, '#ffd873', 0.9), p = new THREE.Vector3();
  for (const c of [outer, core]) { c.mesh.material.blending = THREE.AdditiveBlending; c.mesh.material.toneMapped = false; }
  return {
    put(i, at, t, size = 1) {
      for (let j = 0; j < per; j++) {
        const q = (t * 1.9 + j / per + i * 0.37) % 1, w = 0.05 * size * Math.sin(t * 9 + j * 2.4 + i) * q * 2;
        p.set(at.x + w, at.y + 0.62 * size * q, at.z + 0.04 * size * Math.cos(j * 2.4 + t * 7));
        outer.put(i * per + j, p, size * (0.2 - 0.15 * q), size > 0 ? 0.75 * (1 - q) : 0);
        p.y = at.y + 0.4 * size * q; core.put(i * per + j, p, size * (0.12 - 0.09 * q), size > 0 ? 1 - q : 0);
      }
    },
    end() { outer.end(); core.end(); },
  };
}
