import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createModels } from './models.js';

const ringRadius = { inner: 15, outer: 31 };
const ringOffset = { inner: -Math.PI * 0.72, outer: -Math.PI * 0.47 };

function orbitPoint(radius, angle) {
  return new THREE.Vector3(Math.sin(angle) * radius, Math.cos(angle) * 1.2, Math.cos(angle) * radius);
}

/**
 * Builds the interactive solar system inside `host`.
 * Planets are destinations; spacecraft orbiting them are selectable missions.
 */
export function createSolarSystem({ host, sun, planets, onPlanet, onMission, onOverview, onError }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);

  const background = '#050914';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.FogExp2(background, 0.0045);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI * 0.85;
  controls.minDistance = 4;
  controls.maxDistance = 240;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.panSpeed = 0.6;
  controls.screenSpacePanning = true;

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.6, 1.1);
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloom);
  composer.addPass(outputPass);

  const models = createModels();
  const geometries = [];
  const materials = [];
  const destinations = [];
  const missions = [];
  const labels = document.createElement('div');
  labels.className = 'scene-labels';
  host.append(labels);
  const anchors = [];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const projection = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const desiredCamera = new THREE.Vector3();
  const startCamera = new THREE.Vector3();
  const startTarget = new THREE.Vector3();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  let selectedSlug = null;
  let disposed = false;
  let frame = 0;
  let visible = true;
  let flying = false;
  let flightProgress = 1;
  let motion = !reducedMotion.matches;
  let interacting = false;
  let hovering = false;
  let lastTime = 0;
  let ambientTime = 0;
  let width = 1;
  let height = 1;

  scene.add(new THREE.HemisphereLight('#bad0de', '#0b1420', 1.3));
  const keyLight = new THREE.DirectionalLight('#ecf7fb', 1.6);
  keyLight.position.set(-22, 38, 24);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  Object.assign(keyLight.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 120 });
  keyLight.shadow.bias = -0.001;
  scene.add(keyLight);
  const rim = new THREE.DirectionalLight('#93a8ff', 1.3);
  rim.position.set(25, 8, -35);
  scene.add(rim);

  // Sun: animated plasma shader, corona rings and the main light source.
  const solarSun = new THREE.Group();
  solarSun.position.y = 1;
  const sunGeometry = new THREE.IcosahedronGeometry(3.6, 4);
  const sunMaterial = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      colorA: { value: new THREE.Vector3(1.2, 0.52, 0.08) },
      colorB: { value: new THREE.Vector3(2.15, 1.65, 0.45) },
    },
    vertexShader: `
      varying vec3 surface;
      varying vec3 viewNormal;
      varying vec3 viewDirection;
      void main() {
        surface = position;
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        viewNormal = normalize(normalMatrix * normal);
        viewDirection = -viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform vec3 colorA;
      uniform vec3 colorB;
      varying vec3 surface;
      varying vec3 viewNormal;
      varying vec3 viewDirection;
      void main() {
        float plasma = sin(surface.y * 5.0 + sin(surface.x * 3.0 + time * 0.12))
          * sin(surface.z * 4.0 - time * 0.08) * 0.5 + 0.5;
        float rim = pow(max(0.0, dot(normalize(viewNormal), normalize(viewDirection))), 0.45);
        gl_FragColor = vec4(mix(colorA, colorB, plasma) * (0.5 + rim * 0.65), 1.0);
      }
    `,
  });
  geometries.push(sunGeometry);
  materials.push(sunMaterial);
  const solarCore = new THREE.Mesh(sunGeometry, sunMaterial);
  solarSun.add(solarCore);
  solarSun.add(new THREE.PointLight('#fcd34d', 900, 140, 2));
  const coronaMaterial = new THREE.MeshBasicMaterial({
    color: '#fcd34d', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  materials.push(coronaMaterial);
  const corona = Array.from({ length: 3 }, (_, index) => {
    const geometry = new THREE.TorusGeometry(4.1 + index * 0.4, 0.04, 6, 96);
    geometries.push(geometry);
    const flare = new THREE.Mesh(geometry, coronaMaterial);
    flare.rotation.set(0.5 + index * 0.8, index * 0.7, index * 0.3);
    solarSun.add(flare);
    return flare;
  });
  scene.add(solarSun);
  const sunAnchor = new THREE.Object3D();
  sunAnchor.position.y = -6.2;
  solarSun.add(sunAnchor);
  const sunButton = document.createElement('button');
  sunButton.type = 'button';
  sunButton.className = 'planet-label sun-label';
  sunButton.style.setProperty('--accent', '#fcd34d');
  sunButton.textContent = sun.name;
  sunButton.setAttribute('aria-label', `${sun.name}: show all worlds`);
  sunButton.addEventListener('click', () => onOverview());
  labels.append(sunButton);
  anchors.push({ button: sunButton, object: sunAnchor, planet: null });

  // Glowing dust drifting between the orbits.
  const dustGeometry = new THREE.IcosahedronGeometry(1, 1);
  geometries.push(dustGeometry);
  const dustMaterials = ['#fcd34d', '#5eead4', '#93a8ff', '#fda4af'].map((color) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.6), toneMapped: false });
    materials.push(material);
    return material;
  });
  const dust = Array.from({ length: 60 }, (_, index) => {
    const angle = index * 2.399963;
    const radius = 7 + (index * 7.3 % 34);
    const base = new THREE.Vector3(Math.cos(angle) * radius, -2 + (index * 3.7 % 13), Math.sin(angle) * radius);
    const mesh = new THREE.Mesh(dustGeometry, dustMaterials[index % dustMaterials.length]);
    mesh.position.copy(base);
    mesh.scale.setScalar(0.1 + (index % 5) * 0.04);
    scene.add(mesh);
    return { mesh, base, phase: angle };
  });

  const grid = new THREE.GridHelper(200, 100, '#1e4252', '#0f2433');
  grid.position.y = -6;
  grid.material.transparent = true;
  grid.material.opacity = 0.2;
  geometries.push(grid.geometry);
  materials.push(grid.material);
  scene.add(grid);

  // A deterministic star sphere keeps the composition stable on reload.
  const starPositions = [];
  const starColors = [];
  for (let index = 0; index < 1400; index++) {
    const random = (seed) => {
      const value = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
      return value - Math.floor(value);
    };
    const angle = random(1) * Math.PI * 2;
    const y = random(2) * 2 - 1;
    const radius = 110 + random(3) * 55;
    const planar = Math.sqrt(1 - y * y);
    starPositions.push(Math.cos(angle) * planar * radius, y * radius, Math.sin(angle) * planar * radius);
    const color = new THREE.Color().setHSL(0.5 + random(4) * 0.16, 0.32, 0.68 + random(5) * 0.28);
    starColors.push(color.r, color.g, color.b);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  stars.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
  const starMaterial = new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true, fog: false });
  geometries.push(stars);
  materials.push(starMaterial);
  scene.add(new THREE.Points(stars, starMaterial));

  function path(points, color, opacity, parent) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    geometries.push(geometry);
    materials.push(material);
    parent.add(new THREE.LineLoop(geometry, material));
    return material;
  }

  for (const [ring, radius] of Object.entries(ringRadius)) {
    path(
      Array.from({ length: 180 }, (_, index) => orbitPoint(radius, index / 180 * Math.PI * 2)),
      ring === 'inner' ? '#fcd34d' : '#5eead4',
      ring === 'inner' ? 0.28 : 0.2,
      scene,
    );
  }

  const selectionMaterial = new THREE.MeshBasicMaterial({ color: '#ecf7fb', transparent: true, opacity: 0.85 });
  const selectionGeometry = new THREE.TorusGeometry(1.1, 0.03, 6, 48);
  materials.push(selectionMaterial);
  geometries.push(selectionGeometry);
  const selectionRing = new THREE.Mesh(selectionGeometry, selectionMaterial);
  selectionRing.rotation.x = Math.PI / 2;
  selectionRing.visible = false;
  scene.add(selectionRing);

  const ringMembers = { inner: planets.filter((p) => p.ring === 'inner'), outer: planets.filter((p) => p.ring === 'outer') };
  planets.forEach((planet, planetIndex) => {
    const members = ringMembers[planet.ring];
    const angle = ringOffset[planet.ring] + members.indexOf(planet) * Math.PI * 2 / members.length;
    const group = new THREE.Group();
    group.position.copy(orbitPoint(ringRadius[planet.ring], angle));
    const model = models.planet(planet);
    group.add(model);
    scene.add(group);
    const orbit = planet.radius + 2.6;
    const light = new THREE.PointLight(planet.accent, 10, 12, 2);
    light.position.set(0, planet.radius + 1.5, 0);
    group.add(light);
    const anchor = new THREE.Object3D();
    anchor.position.y = planet.radius + 1.6;
    group.add(anchor);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'planet-label';
    button.style.setProperty('--accent', planet.accent);
    button.setAttribute('aria-label', `${planet.name} (${planet.missions.length} missions)`);
    const title = document.createElement('strong');
    title.textContent = planet.name;
    const subtitle = document.createElement('span');
    subtitle.textContent = `${String(planetIndex + 1).padStart(2, '0')} / ${String(planet.missions.length).padStart(2, '0')}`;
    button.append(title, subtitle);
    button.addEventListener('click', () => onPlanet(planet.id));
    labels.append(button);
    anchors.push({ button, object: anchor, planet: planet.id });

    path(Array.from({ length: 120 }, (_, index) => {
      const a = index / 120 * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * orbit, Math.sin(a) * orbit * 0.22, Math.sin(a) * orbit);
    }), planet.accent, 0.32, group);

    planet.missions.forEach((mission, index) => {
      const a = index / planet.missions.length * Math.PI * 2 + 0.4;
      const satellite = new THREE.Group();
      satellite.position.set(Math.cos(a) * orbit, Math.sin(a) * orbit * 0.22, Math.sin(a) * orbit);
      const craft = models.spacecraft(mission.craft);
      craft.rotation.y = index * 1.3;
      satellite.add(craft);
      group.add(satellite);
      missions.push({ planet: planet.id, slug: mission.slug, group: satellite, model: craft });
      const satAnchor = new THREE.Object3D();
      satAnchor.position.y = -0.9;
      satellite.add(satAnchor);
      const satButton = document.createElement('button');
      satButton.type = 'button';
      satButton.className = 'satellite-label';
      satButton.style.setProperty('--accent', planet.accent);
      satButton.setAttribute('aria-label', mission.name);
      satButton.title = mission.name;
      const number = document.createElement('span');
      number.textContent = String(index + 1).padStart(2, '0');
      const name = document.createElement('span');
      name.className = 'satellite-title';
      name.textContent = mission.name;
      satButton.append(number, name);
      satButton.addEventListener('click', () => onMission(planet.id, mission.slug));
      labels.append(satButton);
      anchors.push({ button: satButton, object: satAnchor, planet: planet.id, slug: mission.slug });
    });

    destinations.push({ planet, group, model, radius: orbit });
  });

  // Keep drifting dust clear of the worlds so it never fills the frame in close-ups.
  for (const particle of dust) {
    particle.near = destinations.some(({ group, radius }) => particle.base.distanceTo(group.position) < radius + 4);
  }

  function viewDirection(target, overview) {
    const outward = new THREE.Vector3(target.x, 0, target.z);
    if (overview || outward.lengthSq() < 1) return new THREE.Vector3(0.45, 0.55, 1).normalize();
    outward.normalize();
    // Look along the orbit rather than toward the Sun, so its glow stays out of close-ups.
    const tangent = new THREE.Vector3(-outward.z, 0, outward.x);
    return tangent.multiplyScalar(0.9).addScaledVector(outward, 0.4).add(new THREE.Vector3(0, 0.55, 0)).normalize();
  }

  function flyToMission(mission) {
    scene.updateMatrixWorld();
    const position = mission.group.getWorldPosition(new THREE.Vector3());
    const home = destinations.find(({ planet }) => planet.id === mission.planet).group.position;
    // Look past the spacecraft toward its planet, slightly off-axis so both stay visible.
    const outward = position.clone().sub(home).setY(0).normalize();
    const side = new THREE.Vector3(-outward.z, 0, outward.x);
    const direction = outward.addScaledVector(side, 0.45).add(new THREE.Vector3(0, 0.5, 0)).normalize();
    flyTo(position, 3.2, false, direction);
    return position;
  }

  function flyTo(target, radius, overview = false, direction = viewDirection(target, overview)) {
    startCamera.copy(camera.position);
    startTarget.copy(controls.target);
    desiredTarget.copy(target);
    const horizontalFov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    const limitingFov = Math.min(THREE.MathUtils.degToRad(camera.fov), horizontalFov);
    const distance = THREE.MathUtils.clamp(
      radius / Math.sin(limitingFov / 2) * (overview ? 1.02 : 1.2),
      controls.minDistance, controls.maxDistance,
    );
    desiredCamera.copy(target).addScaledVector(direction, distance);
    flightProgress = 0;
    flying = true;
    schedule();
  }

  function resetView() {
    const mission = missions.find(({ slug }) => slug === selectedSlug);
    if (mission) {
      flyToMission(mission);
      return;
    }
    const destination = destinations.find(({ planet }) => planet.id === active);
    if (destination) flyTo(destination.group.position, destination.radius + 1.2);
    else flyTo(new THREE.Vector3(0, 1, 0), camera.aspect < 1 ? 50 : 34, true);
  }

  function animate(time) {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0.016);
    lastTime = time;
    if (flying) {
      flightProgress = reducedMotion.matches ? 1 : 1 - (1 - flightProgress) * Math.exp(-5 * dt);
      if (flightProgress > 0.9999) flightProgress = 1;
      camera.position.lerpVectors(startCamera, desiredCamera, flightProgress);
      controls.target.lerpVectors(startTarget, desiredTarget, flightProgress);
      controls.update();
      if (flightProgress === 1) flying = false;
    }
    const animateAmbient = motion && !reducedMotion.matches;
    if (animateAmbient) {
      ambientTime += dt;
      sunMaterial.uniforms.time.value = ambientTime;
      solarCore.rotation.y += dt * 0.08;
      corona.forEach((flare, index) => { flare.rotation.z += dt * (0.05 + index * 0.025); });
      for (const { mesh, base, phase } of dust) {
        mesh.position.set(
          base.x + Math.sin(ambientTime * 0.18 + phase) * 1.2,
          base.y + Math.sin(ambientTime * 0.4 + phase) * 0.9,
          base.z + Math.cos(ambientTime * 0.16 + phase) * 1.2,
        );
      }
      if (!interacting && !hovering) {
        for (const { model } of destinations) model.userData.surface.rotation.y += dt * 0.12;
        for (const mission of missions) mission.model.rotation.y += dt * 0.3;
      }
    }
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    for (const { mesh, near } of dust) mesh.visible = !near && mesh.position.distanceTo(camera.position) > 9;
    for (const anchor of anchors) {
      anchor.object.getWorldPosition(projection).project(camera);
      const inView = projection.z > -1 && projection.z < 1 && Math.abs(projection.x) < 0.95 && Math.abs(projection.y) < 0.94;
      const relevant = anchor.slug ? active === anchor.planet : !active || active === anchor.planet;
      anchor.button.hidden = !(inView && relevant);
      anchor.button.style.left = `${(projection.x * 0.5 + 0.5) * width}px`;
      anchor.button.style.top = `${(-projection.y * 0.5 + 0.5) * height}px`;
      anchor.button.setAttribute('aria-pressed', String(anchor.slug ? anchor.slug === selectedSlug : active === anchor.planet));
    }
    composer.render();
    if (flying || animateAmbient) schedule();
  }

  function schedule() {
    if (!disposed && !frame && visible && !document.hidden) frame = requestAnimationFrame(animate);
  }

  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    composer.setSize(width, height);
    resetView();
  }

  function pick(event) {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / width * 2 - 1, -(event.clientY - bounds.top) / height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const selectable = [solarSun, ...destinations.map(({ model }) => model), ...missions.filter((m) => !active || m.planet === active).map(({ model }) => model)];
    const hit = raycaster.intersectObjects(selectable, true)[0];
    if (!hit) return null;
    let object = hit.object;
    while (object && !selectable.includes(object)) object = object.parent;
    return object;
  }

  const events = new AbortController();
  const { signal } = events;
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (event.isPrimary) down = { x: event.clientX, y: event.clientY };
  }, { signal });
  renderer.domElement.addEventListener('pointermove', (event) => {
    if (!interacting) renderer.domElement.style.cursor = pick(event) ? 'pointer' : 'grab';
  }, { signal });
  renderer.domElement.addEventListener('pointerup', (event) => {
    const start = down;
    down = null;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return;
    const object = pick(event);
    const mission = missions.find(({ model }) => model === object);
    if (object === solarSun) onOverview();
    else if (mission) onMission(mission.planet, mission.slug);
    else {
      const destination = destinations.find(({ model }) => model === object);
      if (destination) onPlanet(destination.planet.id);
    }
  }, { signal });
  renderer.domElement.addEventListener('pointercancel', () => { down = null; }, { signal });
  host.addEventListener('pointerenter', () => { hovering = true; }, { signal });
  host.addEventListener('pointerleave', () => { hovering = false; schedule(); }, { signal });
  controls.addEventListener('start', () => { interacting = true; flying = false; });
  controls.addEventListener('end', () => { interacting = false; schedule(); });
  controls.addEventListener('change', schedule);
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    onError(new Error('WebGL context lost'));
  }, { signal });
  document.addEventListener('visibilitychange', schedule, { signal });
  reducedMotion.addEventListener('change', schedule, { signal });
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
  });
  intersectionObserver.observe(host);
  resize();
  camera.position.copy(desiredCamera);
  controls.target.copy(desiredTarget);
  flying = false;
  flightProgress = 1;
  controls.update();

  return {
    focus(id) {
      active = id;
      selectedSlug = null;
      selectionRing.visible = false;
      resetView();
    },
    select(slug) {
      if (slug === selectedSlug) return;
      selectedSlug = slug;
      const mission = missions.find((item) => item.slug === slug);
      selectionRing.visible = Boolean(mission);
      if (mission) {
        const position = flyToMission(mission);
        selectionRing.position.copy(position).add(new THREE.Vector3(0, -0.45, 0));
      } else resetView();
      schedule();
    },
    rotate(direction) {
      flying = false;
      const offset = camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), direction * Math.PI / 8);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      schedule();
    },
    tilt(direction) {
      flying = false;
      const sphere = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      sphere.phi = THREE.MathUtils.clamp(sphere.phi + direction * 0.2, controls.minPolarAngle, controls.maxPolarAngle);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sphere));
      controls.update();
      schedule();
    },
    zoom(direction) {
      flying = false;
      const offset = camera.position.clone().sub(controls.target);
      offset.setLength(THREE.MathUtils.clamp(offset.length() * (1 + direction * 0.15), controls.minDistance, controls.maxDistance));
      camera.position.copy(controls.target).add(offset);
      controls.update();
      schedule();
    },
    recenter() {
      resetView();
    },
    motion(enabled) {
      motion = enabled;
      schedule();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      events.abort();
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      controls.dispose();
      renderPass.dispose();
      bloom.dispose();
      outputPass.dispose();
      composer.dispose();
      models.dispose();
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      keyLight.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      labels.remove();
    },
  };
}
