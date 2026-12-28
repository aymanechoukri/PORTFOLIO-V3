import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { add, part } from "./model";
export async function imageMap(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw Error("Missing texture " + url);
  const bitmap = await createImageBitmap(await r.blob(), {
    imageOrientation: "flipY",
  });
  const tex = new T.Texture(bitmap);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  tex.addEventListener("dispose", () => bitmap.close());
  return tex;
}
export function flareTexture() {
  const c =
    typeof OffscreenCanvas === "function"
      ? new OffscreenCanvas(128, 128)
      : document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [offset, color] of [
    [0, "#fff"],
    [0.08, "#ffffffee"],
    [0.25, "#ffffff66"],
    [0.5, "#ffffff1a"],
    [1, "#ffffff00"],
  ] as const)
    grad.addColorStop(offset, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
export function glow(
  parent: T.Object3D,
  map: T.Texture,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  alpha: number,
) {
  const sprite = add(
    parent,
    new T.Sprite(
      new T.SpriteMaterial({
        map,
        color,
        transparent: true,
        opacity: alpha,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
      }),
    ),
    x,
    y,
    z,
  );
  sprite.scale.set(w, h, 1);
  return sprite;
}
const noise = `
float hash(vec3 p){
p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float noise(vec3 x){
vec3 i=floor(x),u=fract(x); u=u*u*(3.-2.*u);
vec2 s=vec2(0.,1.);
return mix(mix(mix(hash(i),hash(i+s.yxx),u.x),mix(hash(i+s.xyx),hash(i+s.yyx),u.x),u.y),
mix(mix(hash(i+s.xxy),hash(i+s.yxy),u.x),mix(hash(i+s.xyy),hash(i+1.),u.x),u.y),u.z);
}
float clouds(vec3 p){
return noise(p)*.5+noise(p*2.12)*.27+noise(p*4.3)*.15+noise(p*9.)*.08;
}`;
export async function universe(
  scene: T.Scene,
  flare: T.Texture,
  mobile: boolean,
) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [model, surface, cloud, finish] = await Promise.all([
    loader.loadAsync(mobile ? "/odyssey-lite.glb" : "/odyssey.glb"),
    imageMap("/earth.webp"),
    imageMap("/clouds.webp"),
    imageMap(mobile ? "/brush-lite.webp" : "/brush.webp"),
  ]);
  finish.wrapS = finish.wrapT = T.RepeatWrapping;
  finish.colorSpace = T.NoColorSpace;
  finish.anisotropy = 4;
  const ship = add(scene, model.scene);
  // World-space panel seams and thermal wear stay aligned across the baked meshes.
  ship.traverse((node) => {
    if (!(node instanceof T.Mesh) || node.material.emissive.getHex()) return;
    node.material.roughnessMap = finish;
    node.material.roughness *= 1.26;
    node.material.onBeforeCompile = (
      shader: T.WebGLProgramParametersWithUniforms,
    ) => {
      shader.vertexShader =
        "varying vec3 hullPoint;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n hullPoint=(modelMatrix*vec4(position,1.)).xyz;vRoughnessMapUv=(hullPoint.zy+hullPoint.xx*vec2(.45,1.))*.092;",
        );
      shader.fragmentShader =
        "varying vec3 hullPoint;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
#include <color_fragment>
vec3 coord = hullPoint*vec3(.53,.78,.3);
vec3 cell = floor(coord);
float alloy = fract(sin(dot(cell,vec3(11.61,18.13,65.73)))*2531.);
vec3 cuts = abs(fract(coord)-.5);
vec3 seam = smoothstep(vec3(.465),vec3(.499),cuts);
float scratch = fract(sin(dot(floor(hullPoint*vec3(13.,18.,4.)),vec3(4.,73.,17.)))*112.);
diffuseColor.rgb *= (.67+.38*alloy+.09*scratch)*(1.-.58*max(max(seam.x,seam.y),seam.z));
`,
        );
    };
  });
  for (const s of [-1, 1])
    for (const v of [-1, 1]) {
      glow(ship, flare, 0xff0d0a, s * 15, v * 3.75, 6.1, 27, 27, 0.61);
      glow(ship, flare, 0xff3628, s * 15, v * 3.75, 6.6, 34, 1.5, 0.58);
      glow(ship, flare, 0xff1808, s * 15, v * 3.75, 8, 7, 7, 0.7);
    }
  const sky = part(
    scene,
    new T.SphereGeometry(970, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;
${noise}
void main(){
vec3 d=normalize(ray);
float dust=clouds(d*4.5+clouds(d*2.)*2.);
float filament=pow(max(0.,dust),3.)*exp(-abs(d.y+.18+d.z*.22)*3.);
vec3 c=vec3(.004,.004,.007)+vec3(.36,.13,.11)*filament;
c+=vec3(.05,.072,.11)*pow(max(0.,clouds(d*8.)-.25),1.9);
float sun=max(dot(d,normalize(vec3(.35,.12,-.88))),0.);
c+=vec3(.7,.29,.18)*pow(sun,86.);
gl_FragColor=vec4(c,1.);}`,
    }),
  );
  sky.renderOrder = -10;
  // The atmospheric edge uses the viewing angle, so the terminator remains
  // stable while the camera moves from the exterior to the bridge.
  function planet(r: number, pos: T.Vector3, sun: T.Vector3, night: number) {
    const globe = part(
      scene,
      new T.SphereGeometry(r, 96, 64),
      new T.ShaderMaterial({
        uniforms: {
          surface: { value: surface },
          cloud: { value: cloud },
          sun: { value: sun.normalize() },
          night: { value: night },
        },
        vertexShader: `varying vec2 st;varying vec3 n;varying vec3 v;
void main(){st=uv;n=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);v=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `uniform sampler2D surface,cloud;uniform vec3 sun;uniform float night;
varying vec2 st;varying vec3 n,v;
void main(){
vec3 N=normalize(n),V=normalize(v);
float l=dot(N,sun);
float rim=1.-max(0.,dot(N,V));
vec3 land=texture2D(surface,st).rgb;
float vapor=texture2D(cloud,st).r;
vec3 base=mix(land,vec3(.92),vapor*.86);
base=mix(base,vec3(dot(base,vec3(.3,.6,.1)))*vec3(1.,.76,.65),night*.73);
vec3 air=mix(vec3(.12,.42,1.),vec3(1.,.36,.17),night);
vec3 color=base*(.006+mix(1.13,.32,night)*smoothstep(.08,.96,l))+(air*pow(rim,4.)*.24+vec3(.64)*pow(rim,24.))*smoothstep(-.28,.48,l);
gl_FragColor=vec4(color,1.);
#include <colorspace_fragment>
}`,
      }),
    );
    globe.position.copy(pos);
    globe.rotation.y = -1.3;
    const air = part(
      scene,
      new T.SphereGeometry(r * 1.042, 96, 64),
      new T.ShaderMaterial({
        side: T.BackSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec3 n; varying vec3 v;void main(){n=normal;vec4 p=modelMatrix*vec4(position,1.);v=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `varying vec3 n,v;uniform vec3 tint,sun;
void main(){float strength=pow(abs(dot(normalize(n),normalize(v))),4.)*160.;gl_FragColor=vec4(tint,strength*smoothstep(-.22,.52,dot(normalize(n),sun)));}`,
        uniforms: {
          tint: { value: new T.Color(night ? 0xff6940 : 0x609cff) },
          sun: { value: sun },
        },
      }),
    );
    air.position.copy(pos);
    globe.userData.air = air;
    return globe;
  }
  const earth = planet(
    137,
    new T.Vector3(-27, -74, -370),
    new T.Vector3(0.83, 0.64, 0.25),
    0,
  );
  const horizon = planet(
    219,
    new T.Vector3(218, -310, -88),
    new T.Vector3(0.83, 0.63, -0.25),
    1,
  );
  const moon = planet(
    21,
    new T.Vector3(285, 5, -182),
    new T.Vector3(-0.24, 0.42, -1),
    1,
  );
  return { sky, ship, earth, horizon, moon, surface, cloud, finish };
}
