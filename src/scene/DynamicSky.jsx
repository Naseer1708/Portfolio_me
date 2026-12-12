import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { env, journey } from '../state'
import { isMobile } from '../world'
import { NOISE, AURORA } from './glsl'

const vert = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`

// ---- baked once: Milky Way (colour + star density in alpha) ----
const mwFrag = /* glsl */`
varying vec3 vDir; ${NOISE}
void main(){
  vec3 d = normalize(vDir);
  vec3 bn = normalize(vec3(.45,.55,.7)); float lat = dot(d,bn);
  float band = exp(-pow(lat*3.4,2.)), core = exp(-pow(lat*8.,2.));
  float along = dot(d, normalize(cross(bn,vec3(0.,1.,0.))))*.5+.5;
  float cl = fbm3(d*6.+3.), cl2 = fbm3(d*18.+9.);
  float lane = smoothstep(.5,.72, fbm3(d*10.+vec3(0.,5.,0.)+cl*1.5));        // dark dust lanes
  float dens = band*(.35+.9*cl)*(1.-.75*lane*smoothstep(.1,.9,band)) + core*(.5+.6*cl2)*(.5+along);
  vec3 tint = mix(vec3(.45,.5,.95), vec3(1.,.8,.62), core*along);
  tint = mix(tint, vec3(.8,.45,.8), smoothstep(.55,.85,cl)*band*.5);
  gl_FragColor = vec4(tint*dens*.13, clamp(dens,0.,1.));
}`
// ---- baked once: thin wispy clouds, rim-lit on the side facing the moon (r = moonlit edge, g = thickness, a = coverage) ----
const cloudFrag = /* glsl */`
uniform vec3 uMoon; varying vec3 vDir; ${NOISE}
float dens(vec3 d){ vec3 q = d*vec3(2.6,5.2,2.6)+vec3(7.,0.,3.); return fbm3(q)*.65 + fbm3(q*2.7+4.)*.35; }
void main(){
  vec3 d = normalize(vDir); float e = d.y, n = dens(d);
  float cov = smoothstep(.02,.18,e) * (1.-smoothstep(.65,.95,e));
  float n2 = dens(normalize(d + uMoon*.025));
  float fall = pow(max(dot(d,uMoon),0.),3.)*.8 + .2;
  float lit = clamp((n-n2)*9.+.35,0.,1.)*fall;
  gl_FragColor = vec4(lit, n, 0., cov);
}`

const frag = /* glsl */`
uniform vec3 uZenith, uMid, uHorizon, uSunDir, uSunColor, uMoonDir, uMoonCol; uniform float uNight, uTime, uSunI;
uniform samplerCube uMW, uClouds; uniform vec4 uMa[10], uMb[10], uMc[10];
varying vec3 vDir;
${NOISE}
${AURORA}
vec3 starLayer(vec3 d, float scale, float thresh, float size, float boost){
  vec3 p=d*scale, c=floor(p), f=fract(p)-.5;
  float r=h13(c), on=step(thresh-boost,r);
  vec3 jit=vec3(h13(c+7.1),h13(c+13.7),h13(c+3.3))-.5;
  float s=smoothstep(size,0.,length(f-jit*.6))*on;
  vec3 tint=mix(vec3(.7,.8,1.),vec3(1.,.85,.7),h13(c+1.9));
  return tint*s*(.5+1.5*fract(r*91.7))*(.75+.25*sin(uTime*(1.5+r*6.)+r*50.));
}
vec3 rotY(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(c*v.x+s*v.z, v.y, -s*v.x+c*v.z); }
// shooting stars live in the sky itself: thin great-circle streaks, bright pin-point head, tail tapering to nothing
vec3 meteors(vec3 d){
  vec3 acc=vec3(0.);
  for(int i=0;i<10;i++){
    vec4 A=uMa[i], B=uMb[i], C=uMc[i];
    float age=uTime-A.w;
    float on=step(0.,age)*step(age,C.z)*step(0.,dot(d,A.xyz));
    vec3 s=A.xyz, v=B.xyz;
    float q=dot(d,cross(s,v)), u=atan(dot(d,v),dot(d,s));
    float head=B.w*age, len=C.x, along=(u-(head-len))/len, al=clamp(along,0.,1.);
    float w=.0004+.0026*pow(al,4.);                         // hair-thin tail, thick bright head (like a long exposure)
    float prof=.14+.86*pow(al,1.3);
    float core=exp(-q*q/(w*w))*step(0.,along)*step(along,1.)*prof;
    float dh=length(vec2(u-head,q)), glow=exp(-dh*dh/(.0045*.0045));
    float fade=smoothstep(0.,.05,age)*(1.-smoothstep(C.z-.35,C.z,age));
    acc+=on*mix(vec3(.88,.94,1.),vec3(1.,.92,.78),C.w)*(core*2.8+glow*2.4)*C.y*fade;
  }
  return acc;
}
void main(){
  vec3 d=normalize(vDir); float e=d.y;
  float te=max(e,0.);
  vec3 col=mix(mix(uHorizon,uMid,smoothstep(0.,.3,te)),uZenith,smoothstep(.1,.8,te));
  float sd=max(dot(d,uSunDir),0.);
  col+=uSunColor*(pow(sd,3.)*.25+pow(sd,10.)*.45+pow(sd,64.)*.9+smoothstep(.9993,.9997,sd)*3.5)*uSunI;
  col+=uHorizon*exp(-abs(e)*14.)*.35*(1.-uNight*.95);
  if(e<0.) col=mix(uHorizon,uHorizon*.5,smoothstep(0.,-.2,e));
  float vis=smoothstep(.3,.7,uNight)*smoothstep(-.02,.2,e);
  if(vis>.005){
    vec4 mw=textureCube(uMW,d);
    vec3 st=starLayer(d,70.,.985,.30,mw.a*.03)*1.2+starLayer(d,150.,.975,.32,mw.a*.04)+starLayer(d,320.,.965,.34,mw.a*.05)*.55;
    col+=(st*1.7+mw.rgb)*vis;
  }
  col+=aurora(d,uTime)*smoothstep(.6,.95,uNight);
  // moon: textured disc with a soft halo
  float md=dot(d,uMoonDir), mv=smoothstep(.2,.6,uNight)*smoothstep(-.03,.08,e);
  col+=uMoonCol*(pow(max(md,0.),700.)*.5+pow(max(md,0.),40.)*.25+pow(max(md,0.),9.)*.05)*mv;
  if(md>.99912){
    vec3 T=normalize(cross(uMoonDir,vec3(0.,1.,0.))), B=cross(uMoonDir,T);
    vec2 uv=vec2(dot(d,T),dot(d,B))/.042; float r2=dot(uv,uv);
    float mare=smoothstep(.42,.62,fbm3(vec3(uv*1.7,4.))), crat=vn(vec3(uv*9.,2.))*vn(vec3(uv*17.,5.));
    vec3 disc=vec3(1.,.96,.88)*(1.75-.5*mare-.2*crat)*(.84+.16*sqrt(max(1.-r2,0.)));
    col=mix(col,disc*mv+col*(1.-mv),smoothstep(1.,.94,sqrt(r2)));
  }
  col+=meteors(d)*smoothstep(.3,.5,uNight)*smoothstep(-.02,.1,e);
  // clouds: big and painterly at sunset (lit orange/pink from the sun and the horizon glow), thin and moon-rimmed at night
  vec4 cl=textureCube(uClouds,rotY(d,uTime*.003));
  float thr=mix(.5,.65,smoothstep(.25,.65,uNight));
  float cov=smoothstep(thr-.09,thr+.1,cl.g)*cl.a, thick=smoothstep(thr,thr+.3,cl.g);
  vec3 shade=mix(uZenith*1.8+vec3(.02),uMid*1.4,exp(-te*2.2))*(.6+.4*(1.-thick));
  vec3 warm=uSunColor*uSunI*(.25+.75*pow(sd,1.5))*(1.-thick*.5)*.35;
  vec3 under=uHorizon*1.1*exp(-te*3.)*(1.-.4*thick)*.6;
  vec3 rim=uMoonCol*cl.r*1.5*mv;
  col=mix(col,shade+warm+under+rim,cov*.9);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function bake(gl, size, fragmentShader, uniforms = {}) {
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
  const cam = new THREE.CubeCamera(.1, 100, rt), scn = new THREE.Scene()
  const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader, uniforms, side: THREE.BackSide, depthWrite: false })
  const m = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat); scn.add(m)
  cam.update(gl, scn); mat.dispose(); m.geometry.dispose(); return rt.texture
}
const rnd = (a, b) => a + Math.random() * (b - a)

export default function DynamicSky() {
  const ref = useRef(), gl = useThree(s => s.gl)
  const { uniforms, M } = useMemo(() => {
    const sz = isMobile() ? 384 : 512
    const mw = bake(gl, sz, mwFrag), clouds = bake(gl, sz, cloudFrag, { uMoon: { value: env.moonDir } })
    const arr = () => Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, -99))
    const M = { a: arr(), b: arr(), c: Array.from({ length: 10 }, () => new THREE.Vector4(.2, 1, 1, 0)), next: 0 }
    return { M, uniforms: {
      uZenith: { value: env.zenith }, uMid: { value: env.mid }, uHorizon: { value: env.horizon }, uSunDir: { value: env.sunDir }, uSunColor: { value: env.sunColor },
      uMoonDir: { value: env.moonDir }, uMoonCol: { value: env.moonColor }, uMW: { value: mw }, uClouds: { value: clouds },
      uMa: { value: M.a }, uMb: { value: M.b }, uMc: { value: M.c }, uNight: { value: 0 }, uTime: { value: 0 }, uSunI: { value: 1 } } }
  }, [gl])
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime, n = journey.night; M.t = t
    ref.current.position.copy(camera.position)
    uniforms.uNight.value = n; uniforms.uTime.value = t; uniforms.uSunI.value = env.sunI / 3.4
    // shooting stars start as the first stars appear and fall (up-left -> down-right) more and more often; sometimes in parallel groups
    if (n > .35 && t > M.next) { M.next = t + (2.6 - 2.1 * Math.min(1, (n - .35) / .5)) * rnd(.55, 1.35); spawn(t) }
  })
  const spawn = t => {
    const group = Math.random() < .35 ? 3 : 1, az0 = rnd(-.75, .75), el0 = rnd(.22, .72), sp = rnd(.55, .85), len = rnd(.18, .36), dur = rnd(.8, 1.1), br = rnd(1.2, 2)
    for (let g = 0; g < group; g++) {
      let i = M.c.findIndex((c, k) => t - M.a[k].w > c.z); if (i < 0) i = M.next % 10 | 0
      const az = az0 + g * rnd(.04, .1), el = Math.min(1.2, el0 + g * rnd(-.03, .05)), ce = Math.cos(el)
      const s = new THREE.Vector3(Math.sin(az) * ce, Math.sin(el), -Math.cos(az) * ce)
      const t0 = new THREE.Vector3(1, -.62, 0), v = t0.addScaledVector(s, -t0.dot(s)).normalize()
      M.a[i].set(s.x, s.y, s.z, t + g * .12); M.b[i].set(v.x, v.y, v.z, sp * rnd(.95, 1.05)); M.c[i].set(len * rnd(.9, 1.1), br, dur, Math.random())
    }
  }
  if (typeof window !== 'undefined') window.__M = M
  if (typeof window !== 'undefined') window.__spawn = hold => { spawn(M.t || 0); if (hold) { M.c.forEach(c => (c.z = 600)); M.b.forEach(b => (b.w = .004)) } }   // debug: freeze streaks for screenshots
  return (
    <mesh ref={ref} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[900, 48, 32]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vert} fragmentShader={frag} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  )
}
