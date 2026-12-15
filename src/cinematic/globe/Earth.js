import * as T from "three";
import texture from "../../assets/earth.webp";
import { airplane } from "../vehicles/Fleet";
const rad = Math.PI / 180;
export function geo([lat, lon], r = 1) {
  return new T.Vector3().setFromSphericalCoords(
    r,
    (90 - lat) * rad,
    (90 + Number(lon)) * rad,
  );
}
export default function earth(scene, { intro, high, routes, focus }) {
  const pivot = new T.Group(),
    planet = new T.Group();
  scene.add(pivot);
  pivot.add(planet);
  const map = new T.TextureLoader().load(texture);
  map.colorSpace = T.SRGBColorSpace;
  planet.add(
    new T.Mesh(
      new T.SphereGeometry(1, high ? 72 : 36, 40),
      new T.MeshPhongMaterial({ map, shininess: 16, specular: 0x49798b }),
    ),
  );
  const halo = new T.Mesh(
    new T.SphereGeometry(1.047, 64, 40),
    new T.ShaderMaterial({
      vertexShader:
        "varying float rim; void main(){vec4 pos=modelViewMatrix*vec4(position,1.);rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(-pos.xyz)));gl_Position=projectionMatrix*pos;}",
      fragmentShader:
        "varying float rim;void main(){gl_FragColor=vec4(.13,.74,1.,pow(rim,3.)*.88);}",
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  planet.add(halo);
  const curves = [],
    jet = airplane();
  jet.scale.setScalar(0.0036);
  planet.add(jet);
  const dot = new T.SphereGeometry(0.011, 8, 6),
    lights = new T.MeshBasicMaterial({ color: 0xffde92 });
  const arcs = routes?.length
    ? routes
    : [
        [
          [28, 77],
          [35, 139],
        ],
        [
          [25, 55],
          [48, 2],
        ],
        [
          [19, 73],
          [1, 104],
        ],
        [
          [51, 0],
          [28, 77],
        ],
        [
          [1, 104],
          [-33, 151],
        ],
      ];
  for (let [start, end] of arcs.slice(0, 24)) {
    const a = geo(start, 1.014),
      b = geo(end, 1.014),
      points = [];
    if (a.distanceTo(b) < 0.001) continue;
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      points.push(
        a
          .clone()
          .lerp(b, u)
          .normalize()
          .multiplyScalar(
            1.014 +
              Math.min(0.19, a.distanceTo(b) * 0.18) * Math.sin(Math.PI * u),
          ),
      );
    }
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color: 0x78f6ff }),
    );
    planet.add(line);
    curves.push({ line, points });
    for (let v of [a, b]) {
      const marker = new T.Mesh(dot, lights);
      marker.position.copy(v);
      planet.add(marker);
    }
  }
  const pos = [];
  for (let [lat, lon] of [
    ...arcs.flat(),
    [31, 121],
    [52, 13],
    [22, 88],
    [13, 77],
    [23, 114],
    [30, 31],
    [41, -73],
  ]) {
    for (let i = 0; i < (high ? 105 : 35); i++) {
      const d = Math.random() ** 2 * 7;
      pos.push(
        ...geo(
          [+lat + d * Math.cos(i), +lon + d * Math.sin(i)],
          1.003,
        ).toArray(),
      );
    }
  }
  const stars = new T.BufferGeometry();
  stars.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  planet.add(
    new T.Points(stars, new T.PointsMaterial({ size: 0.006, color: 0xffc583 })),
  );
  let lon = intro ? 1.6 : 0,
    lat = 0;
  // Project the same coordinates used by the route geometry onto the canvas.
  const targets = routes?.map(([, point]) => geo(point, 1.02)) || [];
  const pos3 = new T.Vector3();
  function animate(t, drag) {
    const [y, x] = focus.current || [23, 78];
    const angle =
      -(90 + Number(x)) * rad +
      drag.x +
      (!intro && !drag.used && !focus.current ? t * 0.058 : 0);
    lon += Math.atan2(Math.sin(angle - lon), Math.cos(angle - lon)) * 0.068;
    lat += (y * rad + drag.y - lat) * 0.08;
    planet.rotation.y = lon;
    pivot.rotation.x = lat;
    if (intro) pivot.scale.setScalar(0.68 + Math.min(1, t / 3) ** 2 * 0.67);
    curves.forEach(({ line }, i) =>
      line.geometry.setDrawRange(
        0,
        Math.max(0, Math.floor((t - i * 0.16) * 36)),
      ),
    );
    const arc = curves[0];
    jet.visible = !!arc;
    if (arc) {
      let u = ((t * 0.48) % 1) * 59,
        i = Math.floor(u);
      jet.position.lerpVectors(arc.points[i], arc.points[i + 1], u - i);
      const forward = arc.points[i + 1].clone().sub(arc.points[i]).normalize(),
        normal = jet.position.clone().normalize();
      jet.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(
          forward,
          normal,
          forward.clone().cross(normal),
        ),
      );
    }
  }
  animate.project = (camera, root) => {
    if (!root) return;
    targets.forEach((v, i) => {
      const button = root.children[i];
      if (!button) return;
      pos3.copy(v).applyMatrix4(planet.matrixWorld);
      const hidden = pos3.z < 0.3;
      if (button.hidden !== hidden) button.hidden = hidden;
      if (!hidden) {
        pos3.project(camera);
        button.style.left = (pos3.x + 1) * 50 + "%";
        button.style.top = (1 - pos3.y) * 50 + "%";
      }
    });
  };
  return animate;
}
