"""Blender -b --factory-startup -P work/lunarch/studio.py from the game root.
Bake the eight actions on Liora. Read back the evaluated local rotations,
and direction channels for Veyra's different skeleton. World travel stays
with collision and target selection in the game.
"""
import bpy, sys, json, subprocess
from math import radians, sin, cos, acos, sqrt, pi
from mathutils import Matrix, Quaternion as Q, Vector as V
from bpy_extras.anim_utils import action_ensure_channelbag_for_slot
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from choreography import clips

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 60
scene.frame_start = 0
bpy.ops.import_scene.gltf(filepath=str(Path('public/assets/rig.glb').resolve()),
                          import_pack_images=True,bone_heuristic='BLENDER')
rig=next(o for o in bpy.data.objects if o.type=='ARMATURE')
rig.animation_data_clear()
rig.animation_data_create()
rig.name='Liora • Xích Nguyệt'
# Keep the glTF importer’s optional joint display mesh out of the preview.
for obj in scene.objects:
    if obj.type=='MESH' and obj.name.startswith('Icosphere'):
        obj.hide_render=True
        obj.hide_set(True)

for a in list(bpy.data.actions): bpy.data.actions.remove(a)
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def rot(v,d): return Q(v,radians(d))
basis=rot(X,90)
side=[('Right',-1),('Left',1)]
bones=rig.pose.bones
world,pos,rest,base,offset,parent={},{},{},{},{},{}
for b in rig.data.bones:
    n=b.name
    parent[n]=p=b.parent.name if b.parent else None
    pos[n]=basis.inverted()@b.head_local*.01
    world[n]=basis.inverted()@b.matrix_local.to_quaternion()
    inv=world[p].inverted() if p else Q()
    base[n]=inv@world[n]
    offset[n]=inv@(pos[n]-pos[p]) if p else pos[n]
    bones[n].rotation_mode='QUATERNION'
    bones[n].matrix_basis=Matrix.Identity(4)
    b.hide=False
    direction=V((1 if n.startswith('Left') else -1,0,0)) if 'Arm' in n else -Y
    rest[n]=(world[n]@Y).rotation_difference(direction)@world[n]

# Fit the two live mesh halves and curl each glove around the measured winding.
raw=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {forge,grip} from './src/lunarch/blade.js'
const g=forge()
console.log(JSON.stringify({grip,vertices:[...g.attributes.position.array],colors:[...g.attributes.color.array]}))
"""]))
curl=[[[32,26,40],[55,26,59],[40,27,85],[59,30,73],[31.2,17.7,19.6]],
      [[40,27,39],[56,26,58],[41,27,84],[49,30,74],[28.2,18.7,19.6]]]
for j,(name,s) in enumerate(side):
    hand=name+'Hand'
    theta=radians(16.43)
    B=Matrix(((s*cos(theta),0,-sin(theta)),(s*sin(theta),0,cos(theta)),(0,-s,0))).transposed().to_quaternion()
    centre=V((-.64554 if s<0 else .6507,1.35836,-.016)) - pos[hand] + (B@X)*(.003 if s>0 else 0)
    inv=world[hand].inverted()
    v,c=raw['vertices'],raw['colors']
    local=[inv@(centre+B@rot(Z,-90)@(V(v[i:i+3])-Y*raw['grip']))*100 for i in range(0,len(v),3)]
    m=bpy.data.meshes.new('Crescent')
    m.from_pydata(local,[],[(i,i+1,i+2) for i in range(0,len(local),3)])
    palette={}
    for i,poly in enumerate(m.polygons):
        color=tuple(c[9*i:9*i+3])
        if color not in palette:
            palette[color]=len(palette)
            mat=bpy.data.materials.new('Folded steel')
            mat.diffuse_color=(*color,1)
            m.materials.append(mat)
        poly.material_index=palette[color]
    obj=bpy.data.objects.new('Xích Nguyệt • '+name,m)
    scene.collection.objects.link(obj)
    obj.parent=rig
    obj.parent_type='BONE'
    obj.parent_bone=hand
    obj.location=(0,-rig.data.bones[hand].length,0)
    for k,finger in enumerate(('Index','Middle','Ring','Pinky','Thumb')):
        for i,d in enumerate(curl[j][k]):
            n=hand+finger+str(1+i)
            a=radians([17.3,39.94,98][i]) if k==4 else 0
            bones[n].rotation_quaternion=rot(world[n].inverted()@V((0,s*sin(a),-s*cos(a))),d)

def action(name):
    a=bpy.data.actions.new(name)
    a.use_fake_user=True
    slot=a.slots.new(id_type='OBJECT',name=rig.name)
    return a,action_ensure_channelbag_for_slot(a,slot)

def solve(control):
    y,x,z=control['pelvis']
    pitch,yaw,roll=control['chest']
    split,width,tuck,foot=control['feet']
    hip=pos['Hips']+V((x,y,z))
    D={'Hips':rot(Y,yaw*.34)}
    for n in ['Spine02','Spine01','Spine']:
        D[n]=D[parent[n]]@rot(Y,yaw*.22)@rot(X,pitch/3)@rot(Z,roll/3)
    D['neck']=D['Spine']@rot(Y,-yaw*.62)@rot(X,-pitch*.52)@rot(Z,-roll*.41)
    aims=[]
    legs=[]
    drop=0
    for name,s in side:
        a,e,v,h,t,w=control[name.lower()]
        D[name+'Shoulder']=D['Spine']@base[name+'Shoulder']
        frame=D['Spine']@rot(Y,-s*a)@rot(Z,s*e)@rot(X,-v)
        D[name+'Arm']=frame@rest[name+'Arm']
        frame=frame@rot(Y,-s*h)@rot(X,-t)
        D[name+'ForeArm']=frame@rest[name+'ForeArm']
        D[name+'Hand']=frame@rot(Y,-s*w)@world[name+'Hand']
        for n in ['Arm','ForeArm']:
            aim=D[name+n]@Y
            aims.extend((aim.x*-s,aim.y,aim.z))
        A=hip+D['Hips']@offset[name+'UpLeg']
        step=max(0,s*foot)
        B=V((s*width,(.165 if s>0 else .155)+tuck*(.257 if s>0 else .12)+.117*step,
             s*split-(.04 if s>0 else .065)+tuck*(.095 if s>0 else -.236)))
        a,b=offset[name+'Leg'].length,offset[name+'Foot'].length
        room=sqrt(max(.01,(a+b-.012)**2-(A.x-B.x)**2-(A.z-B.z)**2))
        drop=max(drop,A.y-room-B.y)
        legs.append((name,s,A,B,a,b,step))
    hip.y-=drop
    for name,s,A,B,a,b,step in legs:
        diff=B-A+Y*drop
        d=max(abs(a-b)+.001,min(a+b-.001,diff.length))
        u=diff.normalized()
        right=V((s*.26,0,1)).cross(u).normalized()
        axis=Matrix((right,-u,u.cross(right))).transposed().to_quaternion()
        alpha=acos((d*d+a*a-b*b)/(2*a*d))
        beta=acos((d*d+b*b-a*a)/(2*b*d))
        D[name+'UpLeg']=axis@Q(X,-alpha)@rest[name+'UpLeg']
        D[name+'Leg']=axis@Q(X,beta)@rest[name+'Leg']
        D[name+'Foot']=rot(Y,s*12)@Q(X,tuck*(.25 if s>0 else .58)+step*.29)@world[name+'Foot']
    pose=[y-drop,pitch,yaw,roll,split,width,*aims,control['turn'][0],tuck,x,0,0,0,0,
          70+control['right'][4],70+control['left'][4],*control['right'],*control['left']]
    return hip,D,pose

result={}
for name,keys in clips.items():
    block,bag=action('Controls • '+name)
    curves={}
    for k,values in keys[0][1].items():
        rig[k]=list(map(float,values))
        curves[k]=[]
        for i in range(len(values)):
            fc=bag.fcurves.new(data_path='["'+k+'"]',index=i,group_name=k)
            for f,ctrl in keys:
                pt=fc.keyframe_points.insert(f,ctrl[k][i])
                pt.interpolation='BEZIER'
                pt.handle_left_type=pt.handle_right_type='AUTO_CLAMPED'
            fc.update()
            curves[k].append(fc)
    act,bag=action('Rush • '+name)
    end=keys[-1][0]
    frames=[]
    for f in range(end+1):
        values={k:[fc.evaluate(f) for fc in group] for k,group in curves.items()}
        frames.append(solve(values))
    names=list(frames[0][1])
    def add(path,values,group):
        for i in range(len(values[0])):
            fc=bag.fcurves.new(data_path=path,index=i,group_name=group)
            fc.keyframe_points.add(end+1)
            fc.keyframe_points.foreach_set('co',[x for f,v in enumerate(values) for x in (f,v[i])])
            for p in fc.keyframe_points: p.interpolation='LINEAR'
            fc.update()
    add(bones['Hips'].path_from_id('location'), [base['Hips'].inverted()@((h-pos['Hips'])*100) for h,D,p in frames],'Hips')
    for n in names:
        q=[]
        for _,D,_ in frames:
            v=base[n].inverted()@(D[parent[n]].inverted()@D[n] if parent[n] else D[n])
            if q: v.make_compatible(q[-1])
            q.append(v)
        add(bones[n].path_from_id('rotation_quaternion'),q,n)
    rig.animation_data.action=act
    rig.animation_data.action_slot=act.slots[0]
    samples=[]
    for f,(_,D,pose) in enumerate(frames):
        scene.frame_set(f)
        row=[round(x,5) for x in pose]
        row.extend(round(x,5) for x in (basis.inverted()@bones['Hips'].head))
        for n in names:
            q=(base[n]@bones[n].rotation_quaternion).normalized()
            row.extend(round(u*32767) for u in (q.x,q.y,q.z,q.w))
        samples.append(row)
    result[name]=samples
    # Spins and lift are preview root curves. The game applies the corresponding
    # translation through the encounter solver, never twice to the skeleton.
    def lift(f):
        a,b,peak={'reel':(1,28,.92),'sunder':(1,19,.34),'bloodstep':(2,18,.58),
                  'moonfall':(3,27,.76),'riposte':(1,24,.42)}.get(name,(0,end,0))
        t=min(1,max(0,(f-a)/(b-a)))
        h=sin(pi*t*t*(3-2*t))
        return peak*(h if name in ['bloodstep','moonfall'] else h*h)
    add('rotation_euler',[(0,0,radians(p[18])) for _,_,p in frames],'Preview')
    add('location',[(0,0,lift(f)) for f in range(end+1)],'Preview')
    act.use_frame_range=True
    act.frame_start=0
    act.frame_end=end
    print(name, len(frames), len(names))
Path('src/lunarch/rushClips.json').write_text(json.dumps(dict(bones=names,clips=result),separators=(',',':')))
rig.rotation_mode='XYZ'
rig.animation_data.action=bpy.data.actions['Rush • moonfall']
scene.frame_end=64
scene.frame_set(21)
scene.tool_settings.use_keyframe_insert_auto=False
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.data.texts.new("Rush • Read Me").write('''Blood Moon Rush  /  Liora  /  60 fps
Choose the armature and open Dope Sheet → Action Editor.
Select the eight actions prefixed Rush • to inspect the baked bones.
Controls • holds the corresponding blocking curves used by studio.py.
The engine handles travel, steering, landing height, interrupts and hit stop.
The preview root carries only the spin and vertical lift.
Moonfall makes contact on frame 27.
''')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.type='MATERIAL'
            space.shading.studio_light='studio.exr'
            space.region_3d.view_location=(0,0,1.04)
            space.region_3d.view_distance=4
            space.region_3d.view_rotation=rot(Z,140)@rot(X,78)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path('work/lunarch/Blood-Moon-Rush.blend').resolve()),compress=True)
