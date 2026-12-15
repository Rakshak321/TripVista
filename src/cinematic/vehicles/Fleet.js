import * as T from "three";
const navy = 0x082343,
  white = 0xe5f5ff,
  glass = 0x1d425a,
  blue = 0x008ce8,
  gold = 0xffae23;
// One unit is a metre. Vehicles point along the local positive X axis.
function build() {
  const group = new T.Group(),
    materials = new Map();
  function part(geometry, color, x = 0, y = 0, z = 0, parent = group) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, metalness: 0.25, roughness: 0.33 }),
      );
    const mesh = new T.Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function box(w, h, d, ...args) {
    return part(new T.BoxGeometry(w, h, d), ...args);
  }
  function oval(w, h, d, ...args) {
    let obj = part(new T.SphereGeometry(1, 24, 12), ...args);
    obj.scale.set(w, h, d);
    return obj;
  }
  return { group, box, oval, part };
}
export function airplane() {
  const { group, box, oval, part } = build(),
    rotors = [];
  oval(17, 1.94, 1.94, white);
  oval(4, 1.34, 1.44, white, 13.9, -0.28);
  oval(1.6, 0.57, 1.2, navy, 15.4, 0.34);
  oval(16, 1.22, 1.64, blue, 0, -0.78);
  function foil(points, thick, color) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    return part(
      new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }),
      color,
    );
  }
  foil(
    [
      [-16, 0],
      [-17.3, 6],
      [-15.7, 6],
      [-10, 0],
    ],
    0.36,
    blue,
  ).position.z = -0.18;
  for (let side of [-1, 1]) {
    const wing = foil(
      [
        [4, 0],
        [-5, 17],
        [-6.6, 17],
        [-3, 0],
      ],
      0.3,
      white,
    );
    wing.rotation.x = side * 1.51;
    const tail = foil(
      [
        [-10, 0],
        [-16, 6.2],
        [-17.5, 6.2],
        [-14, 0],
      ],
      0.24,
      white,
    );
    tail.rotation.x = side * 1.47;
    box(1.4, 1.6, 0.22, blue, -5.8, 1.6, side * 16.95).rotation.z = 0.24;
    for (let i = -11; i <= 12; i++)
      oval(
        0.18,
        0.23,
        0.09,
        navy,
        i,
        0.32,
        side * 1.92 * Math.sqrt(1 - (i * i) / 289),
      );
    const shell = part(
      new T.CylinderGeometry(1.11, 0.86, 3.9, 20),
      white,
      1.15,
      -1,
      side * 5,
    );
    shell.rotation.z = -Math.PI / 2;
    oval(0.1, 0.98, 0.98, navy, 3.11, -1, side * 5);
    const fan = new T.Group();
    group.add(fan);
    fan.position.set(3.23, -1, side * 5);
    for (let i = 0; i < 6; i++)
      box(0.08, 0.05, 1.84, 0x657e94, 0, 0, 0, fan).rotation.x =
        (i * Math.PI) / 6;
    rotors.push(fan);
  }
  group.userData.spin = (t) => rotors.forEach((r) => (r.rotation.x = t * 18));
  return group;
}
export function vehicle(type, first = true, variant = 0) {
  const { group, box, oval, part } = build(),
    rail = type === 4,
    car = type === 6,
    L = rail ? 16 : car ? 4.3 + variant * 0.3 : 12,
    W = car ? 1.85 : 2.65,
    H = car ? 1.47 + variant * 0.12 : 3.5,
    r = car ? 0.33 : 0.5;
  const paint = car ? gold : rail ? 0xcb3834 : white,
    wheels = [];
  group.userData.length = L;
  if (car) {
    // Side profiles determine the bonnet, roofline and overhang of each cab class.
    function shell(points, depth, colour, radius) {
      const curve = new T.Shape(
        points.map(([x, y]) => new T.Vector2(x * L, y)),
      );
      const mesh = part(
        new T.ExtrudeGeometry(curve, {
          depth,
          bevelEnabled: true,
          bevelSegments: 4,
          bevelSize: radius,
          bevelThickness: radius,
        }),
        colour,
        0,
        0,
        -depth / 2,
      );
      return mesh;
    }
    shell(
      [
        [-0.48, 0.4],
        [-0.48, 0.84],
        [-0.41, 0.98],
        [0.28, 0.89],
        [0.46, 0.79],
        [0.49, 0.64],
        [0.48, 0.39],
      ],
      W - 0.16,
      paint,
      0.07,
    );
    shell(
      [
        [-0.405, 0.94],
        [-0.29, H - 0.11],
        [-0.19, H - 0.04],
        [0.1, H - 0.06],
        [0.275, 0.905],
      ],
      W - 0.4,
      glass,
      0.076,
    );
    shell(
      [
        [-0.31, H - 0.09],
        [-0.225, H + 0.018],
        [0.1, H],
        [0.16, H - 0.095],
      ],
      W - 0.42,
      paint,
      0.018,
    );
    box(0.36, 0.14, 0.29, white, -0.11, H + 0.12);
    for (let side of [-1, 1]) {
      const z = side * W * 0.5;
      box(0.082, H - 0.93, 0.045, navy, -0.28, 1.16, z * 0.875);
      box(0.055, 0.09, 0.28, navy, 0.88, 0.98, z);
      oval(0.115, 0.07, 0.085, paint, 0.87, 1.02, z * 1.12);
      box(L * 0.88, 0.085, 0.05, navy, 0, 0.36, z);
      for (const x of [-0.84, 0.07]) box(0.17, 0.038, 0.06, navy, x, 0.795, z);
    }
    for (let i = 0; i < 3; i++)
      box(0.05, 0.02, 0.76, 0x79929f, L / 2 + 0.06, 0.46 + 0.055 * i, 0);
  } else {
    box(L, H - 0.6, W, paint, 0, H / 2 + 0.3);
    box(L - 0.2, 0.2, W - 0.18, navy, 0, H);
    box(L + 0.02, 1.35, W + 0.02, glass, 0, 2.48);
    box(L + 0.1, 0.38, W + 0.05, rail ? white : blue, 0, 1.28);
    if (rail) box(0.38, 0.6, 1.2, navy, -L / 2 - 0.12, 0.85);
  }
  for (let side of [-1, 1]) {
    const z = (side * W) / 2;
    box(0.13, 0.25, W * 0.19, 0xfff8ca, L / 2, car ? 0.68 : 1, z * 0.68);
    box(0.11, 0.22, 0.35, 0xe62210, -L / 2, car ? 0.67 : 1, z * 0.68);
    if (!car) {
      for (let i = -L / 2 + 0.5; i < L / 2; i += 1.46)
        box(0.11, 1.41, 0.07, navy, i, 2.48, z);
      box(1.06, 2.5, 0.1, navy, L / 2 - 1, 1.88, z);
      box(0.92, 1.92, 0.12, glass, L / 2 - 1, 2.1, z);
      box(0.18, 0.4, 0.3, navy, L / 2, 2.6, z * 1.08);
    } else box(0.025, 0.5, 0.04, navy, -0.28, 0.59, z);
    for (let x of [-L * 0.32, L * 0.32]) {
      const wheel = new T.Group();
      wheel.position.set(x, r, z * 0.94);
      group.add(wheel);
      for (let [radius, d, c] of [
        [r, 0.36, 0x12171d],
        [r * 0.64, 0.38, 0xb1c3cd],
      ])
        part(
          new T.CylinderGeometry(radius, radius, d, 18),
          c,
          0,
          0,
          0,
          wheel,
        ).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++)
        box(r, 0.055, 0.4, navy, 0, 0, 0, wheel).rotation.z = i * 1.047;
      wheels.push(wheel);
    }
  }
  if (first && !rail) {
    box(0.1, 0.25, W * 0.5, navy, L / 2 + 0.01, car ? 0.51 : 0.88);
  }
  group.userData.roll = (distance) =>
    wheels.forEach((w) => (w.rotation.z = -distance / r));
  return group;
}
