import * as T from "three";
import { add } from "./model";

// Integrate a radially decaying plume along the view ray in nozzle space.
// No buoyancy or air-driven smoke. The exhaust expands as it loses density.
export function propulsion(scene: T.Scene, ship: T.Object3D, mobile: boolean) {
  const time = { value: 0 },
    strength = { value: 1 };
  const jets = new T.InstancedMesh(
    new T.CylinderGeometry(5.1, 3.2, 36, 24)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 18),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time },
      vertexShader: `varying vec3 ray,entry; varying float seed;
 void main(){
 entry=position;
 seed=float(gl_InstanceID)*5.32;
 vec4 p=instanceMatrix*vec4(position,1.);
 ray=(modelMatrix*p).xyz-cameraPosition;
 gl_Position=projectionMatrix*modelViewMatrix*p;
 }`,
      fragmentShader: `uniform float time;
 varying vec3 ray,entry; varying float seed;
 void main(){
 vec3 d=normalize(ray);
 // Clip the integration interval against both caps and the tapered wall.
 float cap=d.z<0.?entry.z/max(.001,-d.z):(36.-entry.z)/max(.001,d.z);
 float slope=1.9/36.;
 float radius=3.2+slope*entry.z;
 float a=dot(d.xy,d.xy)-slope*slope*d.z*d.z;
 float b=dot(entry.xy,d.xy)-radius*slope*d.z;
 float offsetTerm=dot(entry.xy,entry.xy)-radius*radius;
 float end=min(cap,a>.0001?(sqrt(max(0.,b*b-a*offsetTerm))-b)/a:cap);
 if(end<=0.)discard;float core=0.,halo=0.;
 for(int i=0;i<${mobile ? 7 : 12};i++){
 vec3 p=entry+d*(float(i)+.5)*end/${mobile ? "7." : "12."};
 float t=p.z*.97-time*17.+seed;
 float ripples=sin(t*.71+p.x)*sin(p.y*3.+t*.3)+sin(t*1.73-p.y)*.3;
 float r=length(p.xy+.09*vec2(sin(t),cos(t*.7)))/(1.+p.z*.035+.06*ripples);
 float fade=(1.-smoothstep(8.,36.,p.z))*exp(-p.z*.097);
 core+=exp(-r*r*.59)*fade*fade;
 halo+=(exp(-r*r*.28)+.45*exp(-12.*pow(abs(r-1.65),2.)))*fade*(1.+.18*ripples);
 }
 vec2 density=vec2(core,halo)*end/${mobile ? "7." : "12."};
 vec3 c=vec3(1.,.48,.19)*density.x*.9+vec3(.92,.075,.012)*density.y*.27;
 gl_FragColor=vec4(1.-exp(-max(c,0.)*vec3(1.,.72,.62)),1.);
 }`,
    }),
    4,
  );
  const matrix = new T.Matrix4();
  for (let i = 0; i < 4; i++)
    jets.setMatrixAt(
      i,
      matrix.makeTranslation(i < 2 ? -15 : 15, i % 2 ? 3.75 : -3.75, 5.36),
    );
  ship.add(jets);
  const count = mobile ? 640 : 1750;
  const geo = new T.BufferGeometry();
  const random = Float32Array.from({ length: count * 3 }, () => Math.random());
  geo.setAttribute("position", new T.BufferAttribute(random, 3));
  const flow = add(
    scene,
    new T.Points(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { time, strength },
        vertexShader: `uniform float time,strength;varying vec4 tint;
 void main(){
 float i=float(gl_VertexID);
 vec3 p;
 if(i<${mobile ? 120 : 320}.){
 float phase=fract(position.x+time*(.74+.57*position.z));
 float a=position.y*6.283;
 p=vec3(mod(i,2.)*30.-15.,mod(floor(i*.5),2.)*7.5-3.75,5.6+phase*35.);
 p.xy+=vec2(cos(a),sin(a))*(1.5+position.z+phase*2.8);
 tint=vec4(1.,.36,.12,1.-phase);
 }else{
 float layer=step(.48,position.x);
 float z=fract(position.z+time*mix(.022,.075,layer));
 p=vec3((position.x-.5)*430.,(position.y-.5)*260.,z*360.-270.);
 tint=vec4(.85,.85,1.,sin(z*3.14159)*(.28+layer*.38));
 }
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(148./max(-v.z,1.),1.,3.5);
 tint.a*=strength*smoothstep(1.,12.,-v.z);
 }`,
        fragmentShader: `varying vec4 tint; void main(){gl_FragColor=tint*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5)));}`,
      }),
    ),
  );
  flow.frustumCulled = false;
  const light = add(scene, new T.PointLight(0xff2c0a, 0, 42), 0, 2, 12);
  return (t: number, exterior: number) => {
    time.value = t;
    strength.value = exterior;
    flow.visible = exterior > 0;
    const pulse = Math.sin(41 * t) * 0.04 + Math.sin(t * 13) * 0.09;
    light.intensity = exterior * (940 + 850 * pulse);
    jets.position.y = 0.018 * Math.sin(t * 53);
  };
}
