// The figures in the karts: colour slot and steering. driver_near/far.glb = hire skin (dressDriver); zach_near.glb = Zach (rigDriver).
import * as THREE from 'three';

export const SLOT_COLOURS = { green: '#1fa64a', blue: '#1469b0', pink: '#e8448f', red: '#e01428', yellow: '#f0c414', orange: '#f07a1c', white: '#dfe0dc', purple: '#6a35c4' };

/* Returns a clone sharing geometry and textures, with its own material tinted to the slot colour. */
export function dressDriver(scene, colour) {
  const root = scene.clone(true), tint = { value: new THREE.Color(SLOT_COLOURS[colour] || colour) };
  let mat = null;
  root.traverse(o => {
    if (!o.isMesh) return;
    if (!mat) {
      mat = o.material.clone();
      mat.onBeforeCompile = s => {
        s.uniforms.slot = tint;
        s.fragmentShader = 'uniform vec3 slot;\n' + s.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(1.0), slot, texture2D(metalnessMap, vMetalnessMapUv).b);');
      };
      mat.customProgramCacheKey = () => 'driver-slot';
    }
    o.material = mat;
  });
  rigDriver(root);
  root.userData.rig.tint = tint;
  return root;
}

/* For zach_near.glb (no colour slot): call once on the scene or a clone, then steerDriver works on it. */
export function rigDriver(root) {
  const arms = ['arm_l', 'arm_r'].map(n => { const a = root.getObjectByName(n); return { node: a, rest: a.quaternion.clone() }; });
  root.userData.rig = { arms, head: root.getObjectByName('head') };
  return root;
}

/* angle: steering wheel turn in radians, positive = left (same sign as the kart's steer node), +-25 degrees. */
const HUB = new THREE.Vector3(0.39, 0.51, 0), AXIS = new THREE.Vector3(-0.707107, 0.707107, 0),
  Y = new THREE.Vector3(0, 1, 0), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), q = new THREE.Quaternion();
export function steerDriver(root, angle) {
  const { arms, head } = root.userData.rig;
  arms.forEach((a, i) => {
    const grip = v1.set(0.39, 0.51, i ? 0.135 : -0.135);
    v0.copy(grip).sub(a.node.position);
    grip.sub(HUB).applyAxisAngle(AXIS, angle).add(HUB).sub(a.node.position);
    a.node.scale.x = grip.length() / v0.length();          // the arm reaches a few per cent to stay on the grip
    a.node.quaternion.copy(q.setFromUnitVectors(v0.normalize(), grip.normalize())).multiply(a.rest);
  });
  head.quaternion.setFromAxisAngle(Y, angle * 0.8);        // looks into the corner
}
