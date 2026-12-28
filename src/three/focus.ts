import * as T from "three";

// A depth-aware, short aperture pass for the desktop camera moves.
// Keep the direct multisampled path for idle frames and handheld devices.
export function focusPass() {
  const buffer = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    type: T.HalfFloatType,
    samples: 2,
  });
  const quad = new T.PlaneGeometry(2, 2);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new T.Scene();
  const uniforms = {
    picture: { value: buffer.texture },
    depth: { value: buffer.depthTexture },
    texel: { value: new T.Vector2() },
    focus: { value: 0 },
    strength: { value: 0 },
    shutter: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
uniform sampler2D picture,depth;
uniform vec2 texel;
uniform float focus,strength,shutter;
varying vec2 vUv;
void main(){
 float z=texture2D(depth,vUv).r;
 float distanceToLens=60./(1200.-z*1199.95);
 float radius=strength*smoothstep(.1,1.45,abs(distanceToLens-focus));
 vec4 result=texture2D(picture,vUv);
 for(int i=0;i<8;i++){
   float angle=float(i)*2.39996;
   vec2 offset=vec2(cos(angle),sin(angle))*radius*sqrt((float(i)+1.)*.125);
   offset+=(vUv-.5)*shutter*(float(i)-3.5);
   result+=texture2D(picture,vUv+texel*offset);
 }
 gl_FragColor=result/9.;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  });
  scene.add(new T.Mesh(quad, material));
  return {
    render(
      renderer: T.WebGLRenderer,
      renderWorld: () => void,
      focus: number,
      strength: number,
      shutter: number,
    ) {
      const { width, height } = renderer.domElement;
      buffer.setSize(width, height);
      uniforms.texel.value.set(1 / width, 1 / height);
      uniforms.focus.value = focus;
      uniforms.strength.value = strength;
      uniforms.shutter.value = shutter;
      renderer.setRenderTarget(buffer);
      try {
        renderWorld();
      } finally {
        renderer.setRenderTarget(null);
      }
      renderer.render(scene, camera);
    },
    dispose() {
      buffer.dispose();
      quad.dispose();
      material.dispose();
    },
  };
}
