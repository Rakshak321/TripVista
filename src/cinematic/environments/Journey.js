import * as T from "three";
import { airplane, vehicle } from "../vehicles/Fleet";
export function journey(scene, camera, { type, preview, variant, high }) {
  if (preview) {
    const car = vehicle(6, true, variant);
    scene.add(car);

    const shadow = new T.Mesh(
      new T.PlaneGeometry(6.5, 3.5),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec2 v;void main(){gl_FragColor=vec4(.02,.07,.14,.43*(1.-smoothstep(.05,.49,length(v-.5))));}",
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.05;
    car.add(shadow);
    camera.position.set(2.4, 2.1, 5.9);
    camera.lookAt(0, 0.85, 0);
    return (t, d, ratio) => {
      camera.position.z = Math.max(5.9, 6.7 / ratio);
      camera.lookAt(0, 0.85, 0);
      car.rotation.y = d.used ? d.x : t * 0.32;
      car.rotation.x = d.y * 0.3;
    };
  }
  if (type === 0) {
    const jet = airplane();
    scene.add(jet);
    const contrail = new T.Mesh(
      new T.ConeGeometry(2, 135, 10),
      new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.19,
      }),
    );
    contrail.rotation.z = -Math.PI / 2;
    contrail.position.x = -84;
    jet.add(contrail);
    camera.position.z = 125;
    return (time, drag, ratio) => {
      const u = (time / 21 + 0.7) % 1;
      const x = (u - 0.5) * 2;
      jet.position.set(
        x * (57 * ratio + 35),
        8 + 8 * Math.sin(u * 3.1) - 10 * x * x,
        8 * Math.cos(u * 6.28),
      );
      jet.rotation.set(
        -0.31 + 0.24 * Math.cos(6 * u),
        -0.43 + 0.3 * Math.sin(4 * u),
        0.18 - 0.25 * u,
      );
      jet.scale.setScalar(Math.min(0.56, ratio * 0.23));
      jet.userData.spin(time);
    };
  }
  const rail = type === 4,
    cab = type === 6;
  const curve = new T.CatmullRomCurve3(
    [
      [-104, 4, -55],
      [-46, 3, -22],
      [-14, 1, 3],
      [14, 0, 6],
      [48, 3, -13],
      [108, 8, -66],
    ].map((p) => new T.Vector3(...p)),
  );
  const length = curve.getLength(),
    road = new T.Group();
  scene.add(road);
  const path = (s, offset = 0) => {
    const v = curve.getPointAt(s),
      dir = curve.getTangentAt(s);
    return v.addScaledVector(new T.Vector3(-dir.z, 0, dir.x), offset);
  };
  function beam(s, width, height, depth, color, offset, alt) {
    const mesh = new T.Mesh(
      new T.BoxGeometry(width, height, depth),
      new T.MeshStandardMaterial({ color }),
    );
    mesh.position.copy(path(s, offset));
    mesh.position.y += alt;
    const d = curve.getTangentAt(s);
    mesh.rotation.y = -Math.atan2(d.z, d.x);
    road.add(mesh);
    return mesh;
  }
  // Sweep one continuous bridge deck along the travel spline to avoid seams on bends.
  function strip(offset, width, alt, colour) {
    const positions = [],
      indices = [];
    for (let i = 0; i <= 140; i++) {
      for (const side of [-1, 1]) {
        const point = path(i / 140, offset + (side * width) / 2);
        positions.push(point.x, point.y + alt, point.z);
      }
      const a = i * 2;
      if (i) indices.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
    const mesh = new T.BufferGeometry();
    mesh.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    road.add(
      new T.Mesh(
        mesh,
        new T.MeshStandardMaterial({ color: colour, side: T.DoubleSide }),
      ),
    );
  }
  strip(0, rail ? 5 : 8, -0.03, cab ? 0x182335 : 0x384756);
  for (const side of [-1, 1])
    strip(side * (rail ? 1 : 3.72), 0.15, rail ? 0.03 : 0.3, 0xb7c6cb);
  const pieces = high ? 80 : 52;
  for (let i = 0; i < pieces; i++) {
    let s = (i + 0.5) / pieces,
      h = length / pieces;
    if (!rail) beam(s, h * 0.54, 0.04, 0.12, 0xffebbd, 1.5, 0.03);
    if (i % 5 === 0) {
      beam(s, 1.25, 28, 3, 0x344456, 0, -14);
      beam(s, 0.12, rail ? 5 : 3, 0.12, 0x263844, -2.4, 1.5);
      beam(s, 0.4, 0.3, 0.3, cab ? 0xffeec5 : 0x15ffb4, -2.4, rail ? 4 : 3);
    }
  }

  // Recessed portals at each end of the mountain crossing.
  if (!cab) {
    for (const s of [0.29, 0.75]) {
      const base = path(s),
        tangent = curve.getTangentAt(s);
      const portal = new T.Group();
      portal.position.copy(base);
      portal.rotation.y = -Math.atan2(tangent.z, tangent.x);
      const stone = new T.MeshStandardMaterial({ color: 0x485562 });
      const lining = new T.MeshStandardMaterial({
        color: 0x121a25,
        side: T.DoubleSide,
      });
      const arch = new T.Mesh(
        new T.TorusGeometry(4.8, 0.62, 8, 28, Math.PI),
        stone,
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 1;
      portal.add(arch);
      const roof = new T.Mesh(
        new T.CylinderGeometry(4.75, 4.75, 3, 28, 1, true, Math.PI, Math.PI),
        lining,
      );
      roof.rotation.z = Math.PI / 2;
      roof.position.y = 1;
      portal.add(roof);
      for (let sign of [-1, 1]) {
        const support = new T.Mesh(new T.BoxGeometry(3, 6, 1.2), stone);
        support.position.set(0, -2, sign * 4.8);
        portal.add(support);
      }
      road.add(portal);
    }
  }
  if (cab) {
    const post = new T.CylinderGeometry(0.065, 0.09, 6, 6),
      metal = new T.MeshStandardMaterial({ color: 0xaebada }),
      bulb = new T.MeshBasicMaterial({ color: 0xffd888 });
    for (let i = 0; i < 14; i++) {
      const lamp = new T.Mesh(post, metal);
      lamp.position.copy(path(0.08 + i * 0.064, -3.6));
      lamp.position.y += 3;
      const head = new T.Mesh(new T.SphereGeometry(0.24, 8, 6), bulb);
      head.position.set(0, 3, 0);
      lamp.add(head);
      road.add(lamp);
    }
  }
  const units = Array.from({ length: rail ? 5 : 1 }, (_, i) =>
    vehicle(type, i === 0),
  );
  units.forEach((v) => scene.add(v));
  const spacing = units[0].userData.length + 0.3;
  return (t, d, ratio) => {
    const travel =
      (t * (cab ? 18 : 14) + length * 0.535) %
      (length + (units.length - 1) * spacing);
    units.forEach((v, i) => {
      const u = (travel - i * spacing) / length;
      v.visible = u >= 0 && u <= 1;
      if (!v.visible) return;
      const tangent = curve.getTangentAt(u);
      v.position.copy(path(u));
      v.position.y += rail ? 0.09 : 0.04 * Math.sin(t * 9);
      v.rotation.y = -Math.atan2(tangent.z, tangent.x);
      v.rotation.z = Math.asin(tangent.y);
      v.userData.roll(travel);
    });
    const x = 12 * Math.sin((travel / length - 0.5) * 3.1);
    camera.position.set(x, 12, Math.max(34, 135 / ratio));
    camera.lookAt(x * 0.7, 5, 0);
  };
}
