import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function createInterior(model, root) {
  const layers = new Set([2, 3, 4, 5, 8, 13, 14, 19, 20]);
  const originals = [];
  const batches = new Map();
  const interior = new T.Group();
  model.updateWorldMatrix(true, true);
  for (const node of model.children) {
    const layer = Number(node.name.slice(0, 2));
    if (layers.has(layer) === false) continue;
    originals.push(node);
    node.traverse((mesh) => {
      if (mesh.isMesh === undefined) return;
      const attributes = Object.keys(mesh.geometry.attributes).sort().join(",");
      const key = [
        layer,
        mesh.material.id,
        attributes,
        Boolean(mesh.geometry.index),
      ].join("/");
      if (batches.has(key) === false) {
        batches.set(key, {
          source: node,
          material: mesh.material,
          geometries: [],
        });
      }
      const geometry = mesh.geometry.clone();
      geometry.applyMatrix4(mesh.matrixWorld);
      batches.get(key).geometries.push(geometry);
    });
  }
  for (const batch of batches.values()) {
    const geometry = mergeGeometries(batch.geometries);
    if (geometry == null) return () => {};
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, batch.material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.layer = batch.source;
    mesh.matrixAutoUpdate = false;
    interior.add(mesh);
  }
  root.add(interior);
  return function updateInterior(active) {
    interior.visible = active;
    if (active === false) return;
    for (const mesh of interior.children)
      mesh.visible = mesh.userData.layer.visible;
    for (const node of originals) node.visible = false;
  };
}
