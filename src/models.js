import * as THREE from 'three';

function wave(x, y, z) {
  return Math.sin(x * 2.1 + Math.cos(z * 3.2)) * Math.cos(y * 3.7 + z)
    + 0.35 * Math.sin(x * 8.1 + y * 4.3) * Math.cos(z * 6.4 - y)
    + 0.14 * Math.sin(z * 19.2 + x * 13.7);
}

function surfaceTexture(planet) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('A 2D context is required for procedural planet textures.');
  const image = context.createImageData(canvas.width, canvas.height);
  const base = new THREE.Color(planet.color);
  const color = new THREE.Color();
  for (let y = 0; y < canvas.height; y++) {
    const latitude = (y / canvas.height) * Math.PI;
    for (let x = 0; x < canvas.width; x++) {
      const longitude = (x / canvas.width) * Math.PI * 2;
      const nx = Math.sin(latitude) * Math.cos(longitude);
      const ny = Math.cos(latitude);
      const nz = Math.sin(latitude) * Math.sin(longitude);
      const noise = wave(nx * 2, ny * 2, nz * 2);
      color.copy(base);
      if (planet.surface === 'earth') {
        color.set(noise > 0.1 ? '#6f9a6d' : '#245a94');
        if (Math.abs(ny) > 0.93 || wave(nx * 5 + 2, ny * 4, nz * 5) > 1.03) color.set('#e4eef2');
      } else if (planet.surface === 'gas') {
        const band = Math.sin(latitude * 38 + noise * 0.8) * 0.14 + Math.sin(latitude * 67) * 0.05;
        color.multiplyScalar(0.82 + band);
      } else {
        color.multiplyScalar(0.85 + noise * (planet.surface === 'cloudy' ? 0.06 : 0.16));
      }
      color.convertLinearToSRGB();
      const offset = (y * canvas.width + x) * 4;
      image.data[offset] = Math.round(color.r * 255);
      image.data[offset + 1] = Math.round(color.g * 255);
      image.data[offset + 2] = Math.round(color.b * 255);
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

// Every model shares this registry so the scene can release all GPU resources at once.
export function createModels() {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const keep = (geometry) => { geometries.add(geometry); return geometry; };
  const material = (key, factory) => {
    const created = factory();
    materials.add(created);
    created.name = key;
    return created;
  };

  const hull = material('hull', () => new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.45, metalness: 0.35, flatShading: true }));
  const foil = material('foil', () => new THREE.MeshStandardMaterial({ color: '#f5c46b', roughness: 0.35, metalness: 0.7, flatShading: true }));
  const panel = material('panel', () => new THREE.MeshStandardMaterial({
    color: '#3b4f8a', emissive: '#a5b4fc', emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2,
  }));
  const dark = material('dark', () => new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.7, flatShading: true }));

  const box = keep(new THREE.BoxGeometry(1, 1, 1));
  const cylinder = keep(new THREE.CylinderGeometry(0.5, 0.5, 1, 12));
  const dish = keep(new THREE.SphereGeometry(0.55, 18, 8, 0, Math.PI * 2, 0, Math.PI / 3.2));
  const wheel = keep(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10));

  function part(parent, geometry, mat, position, scale, rotation = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function solarWings(group, span = 0.95) {
    part(group, box, panel, [span, 0, 0], [1.1, 0.04, 0.42]);
    part(group, box, panel, [-span, 0, 0], [1.1, 0.04, 0.42]);
    part(group, cylinder, dark, [0, 0, 0], [0.05, 1.3, 0.05], [0, 0, Math.PI / 2]);
  }

  const builders = {
    orbiter(group) {
      part(group, box, foil, [0, 0, 0], [0.5, 0.5, 0.5]);
      solarWings(group);
      part(group, dish, hull, [0, 0.32, 0], [0.45, 0.45, 0.45], [Math.PI, 0, 0]);
    },
    probe(group) {
      part(group, cylinder, foil, [0, 0, 0], [0.55, 0.28, 0.55]);
      solarWings(group, 0.8);
      part(group, cylinder, dark, [0, 0.4, 0], [0.04, 0.6, 0.04]);
    },
    dish(group) {
      part(group, box, hull, [0, 0, 0], [0.45, 0.35, 0.45]);
      part(group, dish, hull, [0, 0.42, 0], [1, 1, 1], [Math.PI, 0, 0]);
      part(group, cylinder, dark, [0.55, -0.05, 0], [0.04, 1.1, 0.04], [0, 0, Math.PI / 2.6]);
      part(group, cylinder, foil, [0, -0.32, 0], [0.22, 0.25, 0.22]);
    },
    telescope(group) {
      part(group, cylinder, hull, [0, 0, 0], [0.5, 1.2, 0.5], [0, 0, Math.PI / 2]);
      part(group, cylinder, dark, [0.68, 0, 0], [0.52, 0.12, 0.52], [0, 0, Math.PI / 2]);
      part(group, box, panel, [0, 0, 0.75], [0.9, 0.04, 0.5], [Math.PI / 2, 0, 0]);
      part(group, box, panel, [0, 0, -0.75], [0.9, 0.04, 0.5], [Math.PI / 2, 0, 0]);
    },
    lander(group) {
      part(group, cylinder, foil, [0, 0.1, 0], [0.7, 0.25, 0.7]);
      for (let leg = 0; leg < 3; leg++) {
        const angle = leg / 3 * Math.PI * 2;
        part(group, cylinder, dark, [Math.cos(angle) * 0.4, -0.2, Math.sin(angle) * 0.4], [0.04, 0.5, 0.04], [Math.sin(angle) * 0.5, 0, -Math.cos(angle) * 0.5]);
      }
      part(group, dish, hull, [0, 0.45, 0], [0.55, 0.55, 0.55], [Math.PI, 0, 0]);
    },
    rover(group) {
      part(group, box, hull, [0, 0, 0], [0.9, 0.28, 0.55]);
      for (const x of [-0.35, 0, 0.35]) {
        for (const z of [-0.33, 0.33]) part(group, wheel, dark, [x, -0.2, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
      }
      part(group, cylinder, dark, [0.3, 0.35, 0], [0.04, 0.45, 0.04]);
      part(group, box, panel, [0.3, 0.6, 0], [0.18, 0.12, 0.18]);
    },
  };

  return {
    planet(planet) {
      const group = new THREE.Group();
      const map = surfaceTexture(planet);
      textures.add(map);
      const surface = new THREE.Mesh(
        keep(new THREE.SphereGeometry(planet.radius, 48, 32)),
        material(`${planet.id}-surface`, () => new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 })),
      );
      surface.castShadow = true;
      surface.receiveShadow = true;
      surface.rotation.z = planet.tilt ?? 0.12;
      group.add(surface);
      if (planet.atmosphere) {
        const atmosphere = new THREE.Mesh(
          keep(new THREE.SphereGeometry(planet.radius * 1.12, 32, 24)),
          material(`${planet.id}-atmosphere`, () => new THREE.ShaderMaterial({
            uniforms: { glow: { value: new THREE.Color(planet.atmosphere) } },
            vertexShader: `
              varying vec3 vNormal;
              varying vec3 vView;
              void main() {
                vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
                vNormal = normalize(normalMatrix * normal);
                vView = normalize(-viewPosition.xyz);
                gl_Position = projectionMatrix * viewPosition;
              }
            `,
            fragmentShader: `
              uniform vec3 glow;
              varying vec3 vNormal;
              varying vec3 vView;
              void main() {
                float rim = pow(1.0 - max(0.0, dot(vNormal, vView)), 2.4);
                gl_FragColor = vec4(glow * 1.6, rim * 0.85);
              }
            `,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
          })),
        );
        group.add(atmosphere);
      }
      if (planet.rings) {
        const tilt = new THREE.Group();
        tilt.rotation.set(-Math.PI / 2 + 0.42, 0, 0.18);
        const bands = [
          [1.3, 1.62, '#cdb98f', 0.85],
          [1.66, 1.98, '#e6d4a8', 0.7],
          [2.04, 2.3, '#a8977a', 0.45],
        ];
        for (const [inner, outer, color, opacity] of bands) {
          const ring = new THREE.Mesh(
            keep(new THREE.RingGeometry(planet.radius * inner, planet.radius * outer, 128)),
            material(`${planet.id}-ring-${inner}`, () => new THREE.MeshStandardMaterial({
              color, side: THREE.DoubleSide, transparent: true, opacity, roughness: 0.8,
            })),
          );
          ring.receiveShadow = true;
          tilt.add(ring);
        }
        group.add(tilt);
      }
      group.userData.surface = surface;
      return group;
    },
    spacecraft(craft) {
      const group = new THREE.Group();
      (builders[craft] ?? builders.orbiter)(group);
      group.scale.setScalar(0.7);
      return group;
    },
    dispose() {
      textures.forEach((texture) => texture.dispose());
      materials.forEach((item) => item.dispose());
      geometries.forEach((geometry) => geometry.dispose());
    },
  };
}
