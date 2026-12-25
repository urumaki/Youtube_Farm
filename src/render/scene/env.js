// Sky, sun, fog, clouds and post-processing. setTime(phase) moves from afternoon (0) to dusk (1).
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { cloudSprite } from './textures.js';
import { rand01 } from '../../sim/prng.js';

const FOG = { clear: 0.0009, cloudy: 0.0013, fog: 0.0042, rain: 0.0024, snow: 0.0028 };

export function buildEnvironment(renderer, scene, camera, { viewer = false, weather = 'clear', seed = 1, width, height, quality = 'high' }) {
  // Physical sky only feeds the environment map; the visible sky is a cheap gradient dome.
  const sky = new Sky();
  const su = sky.material.uniforms;
  // the moon of an eclipse (owner 2026-11-05, stories/eclipse.js): its direction, its angular radius and how dark it is
  const domeU = { zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() },
    moonDir: { value: new THREE.Vector3(0, -1, 0) }, ecl: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: domeU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sunCol; uniform vec3 sunDir; uniform vec3 moonDir; uniform float ecl; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = max(vDir.y, 0.0);
        vec3 c = mix(horizon, zenith, pow(h, 0.55));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        // the moon's disc (a little larger than the sun's bright core), dark against the sky
        float moon = smoothstep(0.99716, 0.99724, dot(d, normalize(moonDir)));
        c += sunCol * (pow(s, 600.0) * 4.0 * (1.0 - moon) * (1.0 - 0.97 * ecl) + (pow(s, 12.0) * 0.35 + pow(s, 3.0) * 0.12 * (1.0 - h)) * (1.0 - 0.9 * ecl));
        // the corona round the hidden sun, and the brightest stars, in the dark of the eclipse
        c += vec3(1.0, 0.96, 0.88) * pow(ecl, 4.0) * (pow(s, 400.0) * 3.0 + pow(s, 80.0) * 0.8) * (1.0 - moon);
        vec3 q = floor(d * 380.0);
        float star = step(0.9975, fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453));
        c += vec3(0.9) * star * smoothstep(0.55, 1.0, ecl) * smoothstep(0.05, 0.3, h);
        c = mix(c, vec3(0.012, 0.014, 0.022), moon);
        if (vDir.y < 0.0) c = horizon * 0.92;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  scene.add(dome);
  const overcast = weather !== 'clear';
  su.turbidity.value = overcast ? 9 : 3.2;
  su.rayleigh.value = weather === 'fog' ? 3.2 : overcast ? 2.2 : 2.1;
  su.mieCoefficient.value = 0.006;
  su.mieDirectionalG.value = 0.86;

  const sun = new THREE.DirectionalLight('#fff3df', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 1500;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#bcd3ff', '#6a6648', 1.1);
  scene.add(hemi);

  const baseFog = (FOG[weather] ?? FOG.clear) * (viewer ? 0.45 : 1);
  scene.fog = new THREE.FogExp2('#c9d6e3', baseFog);

  // environment map for reflections (water, metal) from the sky at golden hour
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(1000);
  Object.assign(envSky.material.uniforms.turbidity, { value: su.turbidity.value });
  envSky.material.uniforms.rayleigh.value = su.rayleigh.value;
  envSky.material.uniforms.sunPosition.value.set(0.6, 0.25, 0.7).normalize();
  envScene.add(envSky);
  scene.environment = pmrem.fromScene(envScene, 0, 1, 2000).texture;
  scene.environmentIntensity = 0.6;

  // clouds
  const nClouds = { clear: 10, cloudy: 46, fog: 20, rain: 60, snow: 50 }[weather] ?? 12;
  const cloudTex = cloudSprite(seed);
  const clouds = [];
  for (let i = 0; i < nClouds; i++) {
    const m = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: true, opacity: overcast ? 0.85 : 0.7 });
    const s = new THREE.Sprite(m);
    const a = rand01(seed, 'ca', i) * Math.PI * 2, r = 600 + rand01(seed, 'cr', i) * 2200;
    s.position.set(300 + Math.cos(a) * r, 260 + rand01(seed, 'ch', i) * 260, Math.sin(a) * r * 0.8 - 300);
    const sc = 500 + rand01(seed, 'cs', i) * 700;
    s.scale.set(sc, sc * 0.45, 1);
    s.userData.base = s.position.clone();
    clouds.push(s);
    scene.add(s);
  }

  // post-processing
  const rt = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));
  // (owner 2026-12-19: a black rectangle over a quarter of one frame) one pixel that is not a number, which a light can leave on
  // an edge, is spread by the bloom into a black block: such a pixel is taken out first
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      bool bad(vec4 c){ return any(isnan(c)) || any(isinf(c)); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        if (bad(c)) { c = texture2D(tDiffuse, vUv + vec2(3.0 / ${width.toFixed(1)}, 0.0)); if (bad(c)) c = vec4(0.0, 0.0, 0.0, 1.0); }
        gl_FragColor = c;
      }`,
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), 0.32, 0.45, 0.88);
  composer.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vignette: { value: 0.32 }, warmth: { value: 0.0 }, sat: { value: 0.96 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float vignette; uniform float warmth; uniform float sat; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        float l = dot(c.rgb, vec3(0.2126,0.7152,0.0722));
        c.rgb = mix(vec3(l), c.rgb, sat);
        c.rgb *= vec3(1.0 + warmth * 0.08, 1.0, 1.0 - warmth * 0.1);
        vec2 d = vUv - 0.5; d.x *= 0.75;
        c.rgb *= 1.0 - vignette * smoothstep(0.25, 0.75, length(d));
        gl_FragColor = c;
      }`,
  });
  composer.addPass(grade);
  composer.addPass(new OutputPass());
  if (quality !== 'high') {
    const fxaa = new ShaderPass(FXAAShader);
    fxaa.material.uniforms.resolution.value.set(1 / width, 1 / height);
    composer.addPass(fxaa);
  }

  const sunDir = new THREE.Vector3();
  const fogDay = new THREE.Color(overcast ? '#b9c3cc' : '#c8d7e6'), fogDusk = new THREE.Color(overcast ? '#5e5a66' : '#b7876e');
  const sunDay = new THREE.Color('#fff1dc'), sunDusk = new THREE.Color('#ff9a52');
  const skyDay = new THREE.Color('#bcd3ff'), skyDusk = new THREE.Color('#6a6f9a');
  const dim = overcast ? 0.75 : 1;

  return {
    sun, composer, bloom, grade,
    /**
     * phase 0 = afternoon, 1 = dusk; focus = point the shadows should cover; radius = shadow extent;
     * interior 1 = the camera is inside a building lit by its own lamps (the tavern); fog: a thicker fog for one shot (the
     * boat lost in the fog, stories/fogboat.js), as an exponential density; eclipse: how far the moon has come over the sun
     * (0 = not at all, 1 = total, owner 2026-11-05, stories/eclipse.js); deep: the dark of midnight, 0..1, on top of phase 1
     * (owner 2026-11-23, the smugglers' harbour: a deep blue sky and fog, a cold moonlight instead of the low red sun)
     */
    set(phase, focus, radius, t, interior = 0, fog = 0, eclipse = 0, deep = 0) {
      const el = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(33, 1.5, phase));
      const az = THREE.MathUtils.lerp(0.95, 0.35, phase); // from the south-east toward the south-west
      sunDir.set(Math.cos(el) * Math.sin(az + 0.6), Math.sin(el), Math.cos(el) * Math.cos(az + 0.6)).normalize();
      su.sunPosition.value.copy(sunDir);
      const night = THREE.MathUtils.smoothstep(phase, 0.42, 0.8);
      sun.color.copy(sunDay).lerp(sunDusk, THREE.MathUtils.smoothstep(phase, 0.35, 1));
      sun.intensity = (3.2 - 2.3 * phase) * dim;
      hemi.color.copy(skyDay).lerp(skyDusk, phase);
      hemi.intensity = (1.15 - 0.35 * phase) * (overcast ? 1.15 : 1);
      scene.environmentIntensity = 0.6 - 0.35 * phase;
      renderer.toneMappingExposure = 0.62 - 0.04 * phase;
      grade.uniforms.warmth.value = phase;
      bloom.strength = 0.25 + 0.45 * night;
      bloom.enabled = night > 0.04;
      const zen = overcast ? [0.42, 0.47, 0.55] : [0.24, 0.42, 0.72], zenD = [0.13, 0.15, 0.3];
      const hor = overcast ? [0.74, 0.76, 0.79] : [0.78, 0.84, 0.9], horD = overcast ? [0.42, 0.36, 0.38] : [0.95, 0.56, 0.36];
      domeU.zenith.value.setRGB(...zen.map((v, i) => THREE.MathUtils.lerp(v, zenD[i], phase)));
      domeU.horizon.value.setRGB(...hor.map((v, i) => THREE.MathUtils.lerp(v, horD[i], phase)));
      domeU.sunCol.value.copy(sun.color).multiplyScalar(overcast ? 0.25 : 1);
      domeU.sunDir.value.copy(sunDir);
      // the eclipse: the moon slides in from the west of the sun; the light fails only in the last part, as it does
      const dark = THREE.MathUtils.smoothstep(eclipse, 0.3, 0.97);
      domeU.ecl.value = dark;
      if (eclipse > 0) {
        const side = new THREE.Vector3().crossVectors(sunDir, UP).normalize();
        domeU.moonDir.value.copy(sunDir).addScaledVector(side, (1 - eclipse) * 0.2).normalize();
        sun.intensity *= 1 - 0.95 * dark;
        hemi.intensity *= 1 - 0.72 * dark;
        scene.environmentIntensity *= 1 - 0.7 * dark;
        domeU.zenith.value.lerp(ECL_ZENITH, dark);
        domeU.horizon.value.lerp(ECL_HORIZON, dark * 0.85);
        bloom.enabled = true;
        bloom.strength = Math.max(bloom.strength, 0.55 * dark);
      } else domeU.moonDir.value.set(0, -1, 0);
      if (deep > 0) {
        domeU.zenith.value.lerp(DEEP_ZENITH, deep);
        domeU.horizon.value.lerp(DEEP_HORIZON, deep);
        sun.color.lerp(MOONLIGHT, deep);
        sun.intensity *= 1 - 0.75 * deep;
        domeU.sunCol.value.multiplyScalar(1 - 0.9 * deep);
        hemi.color.lerp(MOONLIGHT, deep);
        scene.environmentIntensity *= 1 - 0.5 * deep;
        grade.uniforms.warmth.value *= 1 - 0.85 * deep;
        bloom.enabled = true;
        bloom.strength = Math.max(bloom.strength, 0.6 * deep);
      }
      scene.fog.color.copy(domeU.horizon.value).multiplyScalar(0.97);
      const alt = Math.max(1, camera.position.y);
      // high wide shots look through much less haze, so the whole town stays readable on foggy days
      const high = THREE.MathUtils.smoothstep(alt, 70, 220);
      scene.fog.density = Math.min(baseFog * THREE.MathUtils.clamp(140 / alt, 0.25, 1), THREE.MathUtils.lerp(0.9, 0.45, high) / Math.max(300, alt * 2.2));
      if (fog) scene.fog.density = Math.max(scene.fog.density, fog);
      sun.position.copy(focus).addScaledVector(sunDir, 700);
      sun.target.position.copy(focus);
      const sc = sun.shadow.camera;
      sc.left = sc.bottom = -radius; sc.right = sc.top = radius;
      sc.updateProjectionMatrix();
      // the offsets against stripes follow the size of the lit box: at 0.6 m in a close shot the shadow began half a metre from the
      // feet and people seemed to float (day 71, 2026-12-25)
      const near = Math.min(1, radius / 260);
      sun.shadow.normalBias = 0.6 * near;
      sun.shadow.bias = -0.0004 * near;
      for (const c of clouds) c.position.x = c.userData.base.x + (t || 0) * 3;
      // (day 71, 2026-12-25: a cloud between the high camera and the town, the last seconds were grey and the names not to be read)
      const reach = camera.position.distanceTo(focus) * 1.3;
      for (const c of clouds) c.material.opacity = (overcast ? 0.85 : 0.7) * (1 - high * (1 - THREE.MathUtils.smoothstep(camera.position.distanceTo(c.position), reach, reach * 1.6)));
      for (const c of clouds) c.material.color.setScalar((1 - 0.45 * phase) * (1 - 0.75 * dark) * (1 - 0.7 * deep));
      if (interior > 0) {
        // indoors: no sun, little sky light, the room's own warm lamps do the work; candles bloom
        sun.intensity *= 1 - interior;
        hemi.intensity *= THREE.MathUtils.lerp(1, 0.3, interior);
        scene.environmentIntensity *= THREE.MathUtils.lerp(1, 0.2, interior);
        renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, 0.8, interior);
        grade.uniforms.warmth.value = Math.max(grade.uniforms.warmth.value, 0.6 * interior);
        bloom.enabled = true;
        bloom.strength = Math.max(bloom.strength, 0.4 * interior);
      }
      return Math.max(night, 0.9 * dark); // lamps and windows lit in the dark of an eclipse
    },
  };
}
const UP = new THREE.Vector3(0, 1, 0);
const ECL_ZENITH = new THREE.Color(0.02, 0.03, 0.07), ECL_HORIZON = new THREE.Color(0.5, 0.33, 0.26);
// the dark of midnight (owner 2026-11-23, deep): a deep blue sky, a cold moonlight
const DEEP_ZENITH = new THREE.Color(0.012, 0.02, 0.055), DEEP_HORIZON = new THREE.Color(0.05, 0.07, 0.12), MOONLIGHT = new THREE.Color('#9fb6dd');
