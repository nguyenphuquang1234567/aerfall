import * as T from 'three'
import { smooth as s } from '../combat.js'
import { sever, headDrop } from './ending.js'

const { sin, min, max, atan2 } = Math
const beat = (t, a, b, c, d) => s(a, b, t) - s(c, d, t)
const clamp = (v) => min(1, max(0, v))

// The resting split in the original painted lips is only a few texels high.
// Shade the cavity only when the lips part. Use the morphed head position
// (before skinning) so it follows the cheeks and doesn't slide as she turns.
const lips = `
  if (mouthPose.x > .01 && localFace.z > 54. && abs(localFace.x)<19. && abs(localFace.y-1466.)<21.) {
    float jaw=mouthPose.x, smile=localFace.x>0.?mouthPose.y:mouthPose.z, frown=mouthPose.w;
    float x=localFace.x/(1.+.092*jaw+.25*smile-.12*frown);
    float u=x/11.7;
    float bend=pow(abs(x)/14.,1.55);
    float y=localFace.y-1465.94-(4.8*bend-.1)*smile-(.55-3.9*bend)*frown+2.95*jaw;
    float h=.49+5.08*jaw;
    float r=length(vec2(u,y/h));
    float aa=clamp(.64*fwidth(r),.042,.28);
    float a=(1.-smoothstep(1.-aa,1.+aa,r))*smoothstep(.01,.15,jaw);
    vec3 inside=mix(vec3(.109,.013,.037),vec3(.43,.065,.088),smoothstep(-.36,.79,-y/h));
    inside=mix(inside,vec3(.88,.235,.246),smoothstep(.14,.71,-y/h-u*u*.57));
    inside=mix(inside,vec3(1.,.87,.79),smoothstep(.26,.52,jaw)*smoothstep(.37,.6,y/h-u*u*.3));
    inside=mix(inside,vec3(.25,.029,.065),smoothstep(.79,.99,r));
    outgoingLight=mix(outgoingLight,inside,a);
  }
`

export function portrait(body, mask, palmPlane) {
  let head
  const mouth = { value: new T.Vector4(0, 0, 0, 0) }
  const aura = { value: 0 }
  const hit = { value: 0 }
  const finalPose = { value: -1 }
  body.traverse((o) => {
    if (!o.isMesh) return
    const face = o.morphTargetDictionary?.jawOpen !== undefined
    const hands = o.name === 'Body'
    const hair = o.name === 'Hair'
    if (face) head = o
    o.frustumCulled = false
    // Gentle exports KHR_materials_unlit. Light, blush and fabric shadows
    // are painted into those maps already. Keep GLTFLoader's sRGB materials.
    const m = o.material
    m.toneMapped = false
    m.fog = false
    m.map.anisotropy = 8
    const inset = o.userData.fittedWaist
    if (inset) {
      m.defines = { ...m.defines, FITTED_START: inset.start, FITTED_END: inset.start + inset.count }
    }
    m.customProgramCacheKey = () =>
      'icePaint' + Number(face) + Number(mask) + Number(hands) + Number(hair)
    m.onBeforeCompile = (shader) => {
      shader.uniforms.iceHit = hit
      shader.uniforms.finalPose = finalPose
      shader.uniforms.iceAura = aura
      const leg = inset ? 'varying vec4 legNormal;\n' : ''
      shader.vertexShader =
        leg +
        'uniform float finalPose; varying vec3 iceView, cloth; varying float ground;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `cloth=position;
          #ifdef FITTED_START
            // Carry the rounded thigh normal through skinning. Keep the
            // original faceted highlights on the skirt and ornaments.
            legNormal=vec4(0.);
            if(gl_VertexID>=FITTED_START && gl_VertexID<FITTED_END) {
              float amount=smoothstep(.738,.765,position.y)*(1.-smoothstep(.952,1.045,position.y));
              legNormal=vec4(normalize(transformedNormal),amount);
            }
          #endif
          if(finalPose>.4) {
            ${
              hair
                ? `
            // The bones guide the middle of each lock. Let the loose
            // fibres spread as their sculpted volume comes to rest.
            float lengthMask=1.-smoothstep(1.195,1.424,position.y);
            float tip=1.-smoothstep(.89,1.28,position.y);
            float h=transformed.y;
            float lag=.34*tip+.08*sin(18.*position.x+6.*position.z);
            float settle=smoothstep(${headDrop}-.08+lag*.22,${headDrop}+.53+lag,finalPose);
            float load=lengthMask*settle*(1.-smoothstep(.16,.34,h));
            float thickness=.0045+max(h,0.)*(.28-.11*tip);
            float height=mix(max(.004,h),thickness,load);
            float spread=lengthMask*max(0.,height-h)+.3*max(0.,h-height);
            transformed.xz+=spread*vec2(.47*clamp(5.*position.x,-1.,1.),-.38);
            transformed.y=height;
            `
                : `
            // Fold the last few centimetres of the layered silk on the ice.
            float fold=max(.009-transformed.y,0.);
            transformed.xz+=fold*vec2(.62*sign(position.x),-.34);
            transformed.y=max(.003,transformed.y+.97*fold);
            transformed.y*=.56+.44*smoothstep(.006,.109,transformed.y);
            `
            }
          }
          ground=transformed.y;
          #include <project_vertex>
          iceView=mvPosition.xyz;`,
        )
      shader.fragmentShader =
        leg +
        'uniform float iceAura, finalPose; varying vec3 iceView, cloth; varying float ground;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 panel=normalize(cross(dFdx(iceView),dFdy(iceView))+vec3(1.e-8));
        #ifdef FITTED_START
          if(legNormal.w>0.) {
            vec3 n=gl_FrontFacing ? legNormal.xyz : -legNormal.xyz;
            panel=normalize(mix(panel,n,.94*legNormal.w));
          }
        #endif
        float rim=1.-clamp(abs(dot(panel,normalize(iceView+vec3(1.e-5)))),0.,1.);
        float bounce=smoothstep(-.57,.46,dot(panel,vec3(-.64,.57,.19)));
        outgoingLight*=mix(vec3(1.),vec3(.42,.52,.79)+bounce*vec3(.21,.16,.071),iceAura*2.);
        outgoingLight+=vec3(.24,.72,1.32)*iceAura*rim*rim;
        if(finalPose>0.) {
          float fade=smoothstep(0.,1.34,finalPose);
          outgoingLight*=mix(vec3(1.),vec3(.47,.58,.83)+.19*bounce,fade);
          outgoingLight*=mix(.32,1.,smoothstep(.0,${hair ? '.059' : '.136'},ground));
          ${
            hands
              ? `
          // Stain follows the garment's bind coordinates through the fall.
          float flow=finalPose-${sever};
          vec2 drop=vec2(cloth.x+.011*sin(25.*cloth.y),1.439-cloth.y);
          float run=max(0.,drop.y);
          float wick=sin(114.*drop.x+3.*run)+.66*sin(329.*drop.x)+.29*sin(540.*drop.x+17.*run);
          float depth=.035+smoothstep(0.,1.45,flow)*(.142+.055*wick);
          float wound=length(vec2(drop.x,cloth.z*.54))-.061-.11*run-.012*wick;
          float red=smoothstep(0.,.066,flow)*(1.-smoothstep(.0,.008,wound))*(1.-smoothstep(depth-.018,depth,run));
          outgoingLight=mix(outgoingLight,vec3(.114,.001,.007)*(.93+.34*wick+.7*rim),.96*red);`
              : ''
          }
        }
        #include <opaque_fragment>`,
        )
      if (hands) {
        // Compress the palm pads against one common plane after skinning.
        // The bind pose identifies which side each finger belongs to.
        shader.uniforms.palmPlane = { value: palmPlane }
        shader.vertexShader =
          'uniform vec2 palmPlane;\n' +
          shader.vertexShader.replace(
            '#include <skinning_vertex>',
            `#include <skinning_vertex>
            if (palmPlane.y > 0. && abs(position.x) > .58 && transformed.z > .27) {
              float side = sign(position.x);
              float depth = (transformed.x - palmPlane.x) * side;
              transformed.x += side * max(.00004 - depth, 0.) * palmPlane.y;
            }`,
          )
      }
      if (face) {
        shader.uniforms.mouthPose = mouth
        shader.vertexShader =
          'varying vec3 localFace;\n' +
          shader.vertexShader.replace(
            '#include <morphtarget_vertex>',
            '#include <morphtarget_vertex>\nlocalFace=transformed*1000.;',
          )
        shader.fragmentShader =
          'varying vec3 localFace; uniform vec4 mouthPose;\n' + shader.fragmentShader
      }
      // Opaque HDR pass only. Reserve alpha for the colour-grade mask, never
      // change coverage on a canvas that renders the character directly.
      shader.fragmentShader =
        'uniform float iceHit;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          (face ? lips : '') +
            '\noutgoingLight+=iceHit*vec3(.32,.22,.19);\n#include <opaque_fragment>\n' +
            (mask ? 'gl_FragColor.a=0.;' : ''),
        )
    }
  })
  const w = head.morphTargetInfluences,
    k = head.morphTargetDictionary
  head.onBeforeRender = () =>
    mouth.value.set(w[k.jawOpen], w[k.mouthSmileLeft], w[k.mouthSmileRight], w[k.mouthFrown])

  // All motion uses encounter time. A hit stop, replay or camera cut must
  // freeze her face on exactly the same frame as the fitted skeleton.
  return (f, twist, broken, fallen, look) => {
    const a = f.cast,
      time = f.clock,
      intro = f.state === 'intro'
    aura.value = a?.hardOnly ? 0.46 * beat(a.t, 0.08, 0.34, a.length - 0.42, a.length) : 0
    finalPose.value = f.state === 'won' ? f.result : -1
    const age = time - f.hitAt
    const hurt = age >= 0 ? beat(age, 0, 0.045, 0.084, 0.31) : 0
    hit.value = age >= 0 ? 0.73 * (1 - s(0, 0.118, age)) : 0
    const cycle = time % 12.73
    let blink = max(
      beat(cycle, 1.4, 1.49, 1.54, 1.68),
      beat(cycle, 5.58, 5.66, 5.72, 5.86),
      beat(cycle, 9.12, 9.2, 9.24, 9.37),
    )
    const yaw = atan2((f.x ?? 0) - (f.ox ?? 0), (f.z ?? 1) - (f.oz ?? 0)) - f.yaw
    let gaze = 0.91 * sin(yaw - look - 0.38 * twist),
      up = -0.12,
      focus = 0,
      raise = 0
    let smile = 0.23 + 0.057 * sin(time * 2.1),
      smirk = 0.09,
      squint = 0,
      jaw = 0,
      frown = 0
    if (intro) {
      const i = f.intro
      blink = beat(i, 0.51, 1.24, 2.49, 2.94) + beat(i, 3.54, 3.61, 3.63, 3.78)
      gaze = -0.84 * beat(i, 2.1, 2.56, 2.93, 3.19)
      up = 0.37 * beat(i, 2.52, 2.9, 3.16, 3.48)
      raise = 0.56 * beat(i, 2.44, 2.89, 3.05, 3.42)
      smile += 0.55 * beat(i, 2.92, 3.38, 4.33, 5.27)
      smirk += 0.16 * beat(i, 2.83, 3.19, 3.97, 4.73)
      squint = 0.17 * beat(i, 3.15, 3.6, 4.75, 5.6)
    } else if (a) {
      const { t, id, beats } = a
      const last = beats.at(-1),
        hold = beat(t, 0, 0.34, last + 0.11, a.length - 0.06)
      const ballet = id === 'ballet',
        dragon = id === 'wyrm',
        rain = id === 'bloom'
      let release = 0
      for (const h of beats) release = max(release, beat(t, h - 0.22, h - 0.03, h + 0.081, h + 0.4))
      const finish = beat(t, last - 0.33, last - 0.06, last + 0.1, last + 0.53)
      const lift = beat(t, 0, 0.23, 0.39, 0.72)
      blink = (1 - hold) * blink
      if (ballet)
        blink +=
          beat(t, 0.06, 0.21, 0.36, 0.57) +
          beat(t, 4.92, 5.02, 5.08, 5.24) +
          beat(t, 9.76, 9.87, 10, 10.24) +
          beat(t, 14.41, 14.69, 14.81, 15.23)
      if (ballet) {
        up += 0.46 * beat(t, 1.62, 2.27, 2.85, 3.81) + 0.54 * beat(t, 10.12, 10.95, 11.39, 11.73)
        // Lead the next landing with her eyes. After the last turn she
        // watches the sword reform in her palm, then looks back up.
        const palm = beat(t, 14.98, 15.42, 15.82, 16.12)
        const spot =
          beat(t, 4.56, 4.92, 5.26, 5.68) -
          beat(t, 6.24, 6.56, 6.91, 7.34) +
          beat(t, 7.49, 7.84, 7.99, 8.32) -
          beat(t, 8.6, 8.82, 9.1, 9.46)
        gaze += 0.68 * spot - 0.63 * palm - gaze * max(Math.abs(spot), palm)
        up -= 0.46 * palm
        smirk += 0.32 * beat(t, 15.21, 15.74, 16.03, 16.51)
      }
      if (id === 'maw') blink += 0.94 * release
      if (rain) up += 0.67 * beat(t, 0.24, 0.71, 1.26, 1.93)
      if (dragon) blink += beat(t, 3.35, 3.45, 3.54, 3.73) + beat(t, 8.72, 8.81, 8.87, 9.04)
      gaze += lift * (ballet ? 0.87 : dragon ? -0.94 : 0.54) - twist * 0.81
      up += lift * (dragon ? 0.37 : -0.41) + release * 0.19
      smile += hold * ((ballet ? 0.51 : rain ? 0.36 : -0.28) - 0.49 * finish)
      smirk += ballet ? 0.29 * lift : rain ? 0.18 * hold : -0.16 * hold
      raise = (ballet || rain ? 0.59 : 0.14) * lift
      focus = hold * (ballet || rain ? 0.12 : dragon ? 0.86 : 0.64) + 0.31 * release + 0.24 * finish
      squint = hold * (id === 'needles' ? 0.25 : dragon ? 0.21 : 0.095) + 0.07 * release
      frown = (ballet || rain ? 0 : 0.48) * hold + 0.17 * finish
      jaw =
        (id === 'maw' || id === 'calve' ? 0.57 : 0.27) * release +
        0.43 * finish +
        (dragon ? 0.47 : 0.13) * lift
    } else {
      gaze += 0.46 * beat(cycle, 3.35, 3.5, 3.98, 4.19) - 0.39 * beat(cycle, 8.6, 8.77, 9.37, 9.63)
      raise = 0.23 * beat(cycle, 3.48, 3.91, 4.15, 4.72)
    }
    if (a?.hardOnly) {
      const t = a.t,
        crystal = a.id === 'solstice'
      const watch = crystal ? beat(t, 0.12, 0.53, 1.93, 2.61) + beat(t, 19.39, 19.94, 20.46, 20.94) : 0
      gaze = gaze * (1 - watch) - 0.47 * watch
      up += 0.47 * watch + (crystal ? 0.62 * beat(t, 9.17, 9.65, 10.39, 10.87) : 0)
      if (crystal) {
        // The eyes find the landing before the shoulders finish turning.
        const turn = beat(t, 4.44, 4.7, 4.84, 5.05) - beat(t, 5, 5.13, 5.26, 5.46)
        gaze += 0.52 * turn - 0.39 * beat(t, 3.13, 3.35, 3.6, 3.8)
        up -= 0.32 * beat(t, 3.82, 3.97, 4.09, 4.35) + 0.43 * beat(t, 5.26, 5.4, 5.78, 6.07)
        focus += 0.31 * beat(t, 2.13, 2.43, 2.98, 3.25)
        jaw += 0.15 * beat(t, 5.71, 5.9, 6.05, 6.27)
      } else {
        const rise = beat(t, 1.76, 2.24, 2.9, 3.46)
        const resolve = beat(t, 3.36, 3.98, 10.31, 10.96)
        gaze *= (1 - rise) * (1 - 0.76 * resolve)
        up += 0.66 * rise + 0.35 * beat(t, 10.17, 10.81, 11.1, 11.38)
        focus += 0.44 * resolve
        squint += 0.19 * resolve + 0.26 * beat(t, 11.27, 11.44, 11.57, 11.87)
        const taunt = beat(t, 5.22, 5.64, 5.93, 6.23)
        smirk += 0.48 * taunt
        focus *= 1 - 0.56 * taunt
        frown *= 1 - taunt
        gaze -= 0.22 * taunt
        smile += 0.47 * beat(t, 3.07, 3.41, 3.74, 4.21) + 0.22 * taunt
        jaw += 0.18 * rise + 0.34 * beat(t, 11.38, 11.6, 11.85, 12.23)
      }
      blink += crystal
        ? beat(t, 2.23, 2.34, 2.42, 2.56) +
          beat(t, 5.42, 5.57, 5.76, 5.96) +
          beat(t, 13.5, 13.85, 14.34, 14.78) +
          beat(t, 15.81, 16.06, 16.38, 16.59) +
          beat(t, 18.8, 19.14, 19.37, 19.72)
        : beat(t, 1.41, 1.52, 1.61, 1.79) +
          beat(t, 7.69, 7.85, 8.08, 8.33) +
          beat(t, 11.25, 11.38, 11.42, 11.56) +
          beat(t, 13, 13.14, 13.26, 13.52)
      smirk += 0.46 * watch + 0.29 * beat(t, a.length - 1.65, a.length - 0.93, a.length - 0.53, a.length)
      smile += 0.43 * watch
      frown *= 1 - watch
      focus *= 1 - watch
      jaw *= 1 - watch
    }
    if (f.open > 0) broken *= s(0, 0.12, 2.75 - f.open)
    const pain = max(hurt, broken, fallen)
    const soft = max(broken, 0.86 * hurt, fallen)
    const shut = max(blink, fallen, 0.58 * broken, 0.79 * hurt)
    w[k.eyeBlinkLeft] = clamp(shut + (1 - shut) * squint)
    w[k.eyeBlinkRight] = clamp(shut + (1 - shut) * (squint + 0.13 * hurt))
    w[k.lookRight] = max(-1, min(1, gaze)) * (1 - shut)
    w[k.lookUp] = max(-1, min(1, up - 0.52 * pain)) * (1 - shut)
    w[k.browDown] = clamp(focus) * (1 - pain)
    w[k.browRaise] = clamp(raise) * (1 - pain)
    w[k.browSoft] = soft
    w[k.mouthSmileLeft] = clamp(smile + smirk) * (1 - pain)
    w[k.mouthSmileRight] = clamp(smile) * (1 - pain)
    w[k.mouthFrown] = max(frown, 0.84 * pain)
    w[k.jawOpen] = clamp(max(jaw, 0.44 * hurt, 0.27 * broken)) * (1 - fallen)
    if (finalPose.value > 0) {
      const t = f.result
      const gasp = s(0.2, 0.47, t)
      const slack = s(headDrop - 0.01, headDrop + 0.18, t)
      const lid = 0.84 * beat(t, 0.05, 0.17, 0.26, 0.48) + 0.72 * slack
      w[k.eyeBlinkLeft] = lid
      w[k.eyeBlinkRight] = lid + 0.08 * slack
      w[k.browRaise] = 0.84 * gasp * (1 - slack)
      w[k.browSoft] = 0.58 * gasp
      w[k.lookUp] = gasp * (0.18 + 0.27 * s(sever, headDrop, t))
      w[k.lookRight] = -0.27 * gasp
      w[k.mouthSmileLeft] = w[k.mouthSmileRight] = 0
      w[k.mouthFrown] = 0.28 * (1 - slack)
      w[k.jawOpen] = 0.31 * hurt + gasp * (0.4 - 0.28 * slack)
    }
  }
}
