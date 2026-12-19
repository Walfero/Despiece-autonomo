// Dependencias de desarrollo: three@0.180.0 y esbuild@0.25.10.
// npx esbuild tools/three-entry.mjs --bundle --minify --format=esm --outfile=vendor/three-180.js
// Conservar también LICENSE de three en vendor/three-LICENSE.txt.
export { WebGLRenderer, Scene, Raycaster, Group, Mesh, PerspectiveCamera, Vector3, PlaneGeometry, BoxGeometry,
  CylinderGeometry, Shape, ExtrudeGeometry, MeshStandardMaterial, ShadowMaterial, HemisphereLight,
  DirectionalLight, PCFSoftShadowMap, Color } from 'three';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
