import * as T from "three";
export function createCrew({
  piece,
  groupIn,
  activity,
  staffPositions,
  workers,
  cube,
  axisY,
  cut,
  heightPlane,
  shadow,
  ballShape,
}) {
  const personMaterials = new Map();

  const tubeShape = new T.CylinderGeometry(1, 1, 1, 12);
  function part(base, shape, color, x, y, z, w, h, d) {
    if (personMaterials.has(color) === false)
      personMaterials.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: 0.74,
          clippingPlanes: [cut, heightPlane],
        }),
      );
    const m = piece(base, shape, personMaterials.get(color), x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  function person(index) {
    const [x, y] = staffPositions[index];
    const body = groupIn(activity);
    body.position.set(x, 0.612, -y);
    body.rotation.y = index ? 1.03 : 2.31;
    const suit = index ? 0x32485c : 0x203e58,
      boots = 0x262933,
      skin = index ? 0x8b5235 : 0xb37651;
    const stripe = 0xd8ded1,
      vest = index ? 0xd9ec44 : 0xfa741f,
      helmet = index ? 0xece8dc : 0xffae16;
    const limb = (parent, a, b, r, c) => {
      const vec = b.clone().sub(a),
        middle = a.clone().lerp(b, 0.5);
      const mesh = part(
        parent,
        tubeShape,
        c,
        middle.x,
        middle.y,
        middle.z,
        r,
        vec.length(),
        r,
      );
      mesh.quaternion.setFromUnitVectors(axisY, vec.normalize());
    };
    const torso = groupIn(body);
    torso.position.y = 0.92;
    for (const s of [-1, 1]) {
      const foot = new T.Vector3(s * 0.155, 0.135, s * 0.067),
        knee = new T.Vector3(s * 0.127, 0.506, 0.049 + s * 0.03);
      part(
        body,
        ballShape,
        boots,
        foot.x,
        0.082,
        foot.z + 0.045,
        0.093,
        0.083,
        0.159,
      );
      part(
        body,
        cube,
        0x171f29,
        foot.x,
        0.031,
        foot.z + 0.039,
        0.165,
        0.052,
        0.25,
      );
      limb(body, foot, knee, 0.084, suit);
      limb(body, knee, new T.Vector3(s * 0.107, 0.94, 0), 0.106, suit);
      part(body, ballShape, suit, knee.x, knee.y, knee.z, 0.096, 0.107, 0.097);
      part(
        body,
        tubeShape,
        stripe,
        s * 0.147,
        0.244,
        s * 0.056,
        0.088,
        0.038,
        0.088,
      );
    }
    part(body, ballShape, suit, 0, 0.91, 0, 0.223, 0.161, 0.156);
    part(torso, ballShape, suit, 0, 0.284, 0, 0.261, 0.335, 0.164);
    part(torso, tubeShape, vest, 0, 0.267, 0, 0.238, 0.51, 0.164);
    part(torso, ballShape, vest, 0, 0.487, 0, 0.232, 0.095, 0.152);
    for (const y of [0.115, 0.193])
      part(torso, tubeShape, stripe, 0, y, 0, 0.242, 0.039, 0.169);
    for (const s of [-1, 1]) {
      part(torso, cube, stripe, 0.124 * s, 0.361, 0.14, 0.047, 0.331, 0.027);
      part(torso, cube, stripe, 0.124 * s, 0.361, -0.14, 0.047, 0.331, 0.027);
    }
    part(torso, cube, boots, 0, 0.282, 0.164, 0.016, 0.49, 0.014);
    part(torso, cube, 0x263951, -0.066, 0.342, 0.166, 0.073, 0.095, 0.015);
    part(torso, cube, 0xf0f2e8, -0.066, 0.343, 0.176, 0.057, 0.066, 0.009);
    part(torso, tubeShape, skin, 0, 0.579, 0, 0.078, 0.139, 0.078);
    const head = groupIn(torso);
    head.position.set(0, 0.72, 0.016);
    part(head, ballShape, skin, 0, 0, 0, 0.122, 0.157, 0.127);
    part(head, ballShape, 0x302723, 0, 0.029, -0.045, 0.123, 0.132, 0.102);
    part(head, ballShape, skin, 0, -0.016, 0.12, 0.024, 0.04, 0.029);
    for (const s of [-1, 1]) {
      part(head, ballShape, skin, s * 0.117, -0.007, 0, 0.026, 0.039, 0.023);
      part(
        head,
        ballShape,
        0x293745,
        s * 0.05,
        0.016,
        0.115,
        0.054,
        0.034,
        0.021,
      );
      part(head, cube, boots, s * 0.103, 0.016, 0.068, 0.017, 0.014, 0.12);
    }
    part(head, cube, boots, 0, 0.026, 0.121, 0.09, 0.012, 0.013);
    part(head, ballShape, 0x593533, 0, -0.072, 0.112, 0.034, 0.006, 0.008);
    part(head, ballShape, helmet, 0, 0.101, 0, 0.149, 0.114, 0.151);
    part(head, ballShape, helmet, 0, 0.068, 0.038, 0.155, 0.016, 0.197);
    part(head, cube, helmet, 0, 0.196, 0, 0.069, 0.047, 0.17);
    let wave;
    for (const s of [-1, 1]) {
      const shoulder = new T.Vector3(s * 0.235, 0.463, 0);
      const up = index === 0 && s === -1;
      const elbow = up
        ? new T.Vector3(-0.444, 0.377, 0.128)
        : new T.Vector3(s * 0.298, 0.192, 0.081);
      part(
        torso,
        ballShape,
        suit,
        shoulder.x,
        shoulder.y,
        0,
        0.089,
        0.1,
        0.097,
      );
      limb(torso, shoulder, elbow, 0.073, suit);
      const arm = groupIn(torso);
      arm.position.copy(elbow);
      part(arm, ballShape, suit, 0, 0, 0, 0.074, 0.074, 0.074);
      const hand = up
        ? new T.Vector3(-0.038, 0.296, 0.061)
        : index
          ? new T.Vector3(-s * 0.18, 0.059, 0.216)
          : new T.Vector3(0.017, -0.25, 0.096);
      limb(arm, new T.Vector3(), hand, 0.059, suit);
      part(arm, ballShape, boots, hand.x, hand.y, hand.z, 0.062, 0.082, 0.055);
      if (up) wave = arm;
    }
    if (index) {
      const pad = part(torso, cube, boots, 0, 0.272, 0.319, 0.28, 0.195, 0.031);
      pad.rotation.x = -0.59;
      const screen = part(
        torso,
        cube,
        0x82bfd3,
        0,
        0.265,
        0.304,
        0.247,
        0.159,
        0.01,
      );
      screen.rotation.x = -0.59;
    }
    const shade = piece(
      body,
      new T.PlaneGeometry(1.45, 1.07),
      shadow,
      0,
      0.008,
      0,
    );
    shade.rotation.x = -Math.PI / 2;
    shade.castShadow = false;
    workers.push((t) => {
      torso.rotation.z = 0.018 * Math.sin(t * 1.82 + index);
      head.rotation.x = index ? 0.34 + 0.14 * Math.sin(t * 1.1) : 0.035;
      head.rotation.y = 0.2 * Math.sin(t * 1.34 + index);
      if (wave) wave.rotation.z = 0.34 * Math.sin(t * 4.4);
    });
  }
  return { part, person };
}
