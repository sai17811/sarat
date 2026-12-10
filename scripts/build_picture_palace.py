"""Build and export the editable Sarathi Picture Palace interior layer."""
import bpy, sys, json, math
from pathlib import Path
from mathutils import Vector

web=Path(sys.argv[sys.argv.index('--')+1])
dest=Path(sys.argv[sys.argv.index('--')+2])
pal=json.loads((web/'lib/picture-palace.json').read_text())
led_variant='--led' in sys.argv[sys.argv.index('--')+3:]
scene=bpy.context.scene
kit=bpy.data.collections.new('Sarathi | Picture Palace interior')
scene.collection.children.link(kit)
fixture=bpy.data.collections.new('Sarathi | House light cues')
scene.collection.children.link(fixture)

def lin(h):
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in [int(h[i:i+2],16)/255 for i in (1,3,5)])

def surface(m,color,rough,metal=None,power=0.):
    m.use_nodes=True
    rgba=(*lin(color),1)
    m.diffuse_color=rgba
    p=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if p:
        # Preserve native texture roughness and bump chains.
        for key,value in [('Base Color',rgba),('Roughness',rough),('Metallic',metal),('Emission Color',rgba if power else None),('Emission Strength',power if power else None)]:
            if value is not None and not p.inputs[key].is_linked:p.inputs[key].default_value=value
    return m

for name,(c,r) in pal['base'].items():
    if m:=bpy.data.materials.get(name):surface(m,c,r)
for m in [m for m in bpy.data.materials if 'garnet' in m.name.lower()]:
    surface(m,*pal['curtain'])

rear={}
for name,(c,r) in pal['base'].items():
    if not name.startswith('Oxblood'):continue
    m=bpy.data.materials[name].copy();m.name='Palace | Plum recliners · '+name
    factor=lin(pal['rearMultiplier'])
    col=tuple(a*b for a,b in zip(lin(c),factor))+(1.,)
    m.diffuse_color=col
    p=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if p and not p.inputs['Base Color'].is_linked:p.inputs['Base Color'].default_value=col
    rear[name]=m

for o in bpy.data.objects:
    if o.type!='MESH' or not o.name.startswith(('H','I')) or not o.name[1:3].isdigit():continue
    for slot in o.material_slots:
        if slot.material and slot.material.name in rear:
            m=rear[slot.material.name];slot.link='OBJECT';slot.material=m

spec={
 'Palace | Blackened reveal':('#1a151d',.75,.1,0),
 'Palace | Brushed brass':('#ad7950',.38,.53,0),
 'Palace | Embossed charcoal':('#39313c',.79,0,0),
 'Palace | Amber step lights':('#ff943d',.5,0,1.5),
 'Palace | Warm house lights':('#ffc681',.46,0,2.4),
 'Palace | Backlit row letters':('#ffcf8f',.55,0,1.1),
}
if led_variant:
    spec.update({
      'Palace | Crimson acoustic fields':('#822f3b',.91,0,0),
      'Palace | Crimson acoustic alternation':('#762733',.91,0,0),
      'Palace | Reference LED warm white':('#ffedc8',.44,0,5.2),
      'Palace | Reference LED amber diffuser':('#ffa960',.48,0,.86),
    })
buf={n:([],[]) for n in spec}
def add(k,points,faces):
    v,f=buf[k];idx=len(v);v.extend(points);f.extend(tuple(idx+j for j in face) for face in faces)

faces=tuple(tuple(reversed(f)) for f in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)))
def bar(k,a,b,w,d,normal=(0,0,1)):
    a,b=Vector(a),Vector(b);axis=(b-a)
    if axis.length<.001:return
    c=axis.normalized().cross(Vector(normal))
    if c.length<.001:c=axis.normalized().cross(Vector((1,0,0)))
    c.normalize()
    n=c.cross(axis.normalized()).normalized()*d/2;c*=w/2
    add(k,[a-c-n,b-c-n,b+c-n,a+c-n,a-c+n,b-c+n,b+c+n,a+c+n],faces)

def pulse(k,pts,w=.03,d=.024,n=(1,0,0)):
    for a,b in zip(pts,pts[1:]):bar(k,a,b,w,d,n)

def side_rect(k,x,y1,y2,z1,z2,w,d):
    pulse(k,[(x,y1,z1),(x,y2,z1),(x,y2,z2),(x,y1,z2),(x,y1,z1)],w,d)

# Double brass line in front of the curtain track. Dark reveal sits behind it.
for offset in (0.,.125):
    x=8.99+offset;top=8.33+offset
    portal=[(-x,10.86,.79),(-x,10.86,top),(x,10.86,top),(x,10.86,.79)]
    pulse('Palace | Blackened reveal',portal,.095,.04,(0,1,0))
    pulse('Palace | Brushed brass',[(xx,yy-.025,zz) for xx,yy,zz in portal],.033,.012,(0,1,0))
bar('Palace | Amber step lights',(-8.65,10.54,.66),(8.65,10.54,.66),.024,.02,(0,1,0))

for side in (-1,1):
    if led_variant:
        # Inset red acoustic fields leave the low wall, exits and aisle signage clear.
        for col in range(11):
            y=-11.58+col*2.01
            x=side*8.84
            panel='Palace | Crimson acoustic fields' if col%2 else 'Palace | Crimson acoustic alternation'
            bar(panel,(x,y,3.42),(x,y,8.77),1.986,.046,(1,0,0))
            for row in range(3):
                if (col,row) in [(1,2),(4,1),(7,2),(9,0)]:continue
                center=y+(-.40 if row==1 else .32)
                z=4.23+row*1.53+(col%2)*.14
                lo=(side*8.791,center-.43,z-.35);hi=(side*8.791,center+.43,z+.35)
                bar('Palace | Blackened reveal',lo,hi,.130,.051,(1,0,0))
                lo=(side*8.755,center-.40,z-.329);hi=(side*8.755,center+.40,z+.329)
                bar('Palace | Reference LED amber diffuser',lo,hi,.091,.024,(1,0,0))
                lo=(side*8.729,center-.383,z-.313);hi=(side*8.729,center+.383,z+.313)
                bar('Palace | Reference LED warm white',lo,hi,.048,.018,(1,0,0))
        # Ceiling dashes repeat in offset columns instead of long runway strips.
        for col,xmag in enumerate((2.05,4.44,6.85,8.04)):
            for i in range(9):
                y=-11.35+i*2.59+(col%2)*.92
                if y>10.59:continue
                x=side*xmag
                length=1.45 if (i+col)%3 else 1.12
                bar('Palace | Blackened reveal',(x,y-length/2,9.224),(x,y+length/2,9.224),.148,.114)
                bar('Palace | Reference LED amber diffuser',(x,y-length*.46,9.153),(x,y+length*.46,9.153),.111,.021)
                bar('Palace | Reference LED warm white',(x,y-length*.44,9.137),(x,y+length*.44,9.137),.066,.018)
    else:
        # Panels between the original sconces; the looping relief borrows the
        # rounded stroke rhythm of Telugu script without pretending to be text.
        for y in (-9.94,-5.18,-.42,4.32,9.08):
            x=side*8.98
            side_rect('Palace | Blackened reveal',x,y-.93,y+.93,5.47,7.61,.055,.045)
            side_rect('Palace | Brushed brass',x-side*.036,y-.90,y+.90,5.51,7.57,.015,.016)
            for band in range(3):
                points=[]
                for i in range(25):
                    t=math.tau*i/24
                    points.append((x-side*.05,y+(.61-.138*band)*math.cos(t),
                                  6.53+(.71-.155*band)*math.sin(t)+.14*math.cos(2*t)))
                pulse('Palace | Embossed charcoal',points,.033,.015)
            bar('Palace | Warm house lights',(x-side*.036,y-.66,7.51),(x-side*.036,y+.66,7.51),.023,.04,(1,0,0))
        # Tapered-looking twin light lines lead the eye toward the screen.
        for x in (5.92,6.21):
            bar('Palace | Blackened reveal',(side*x,-12.25,9.15),(side*(x-1.22),10.22,9.15),.14,.075)
            bar('Palace | Warm house lights',(side*x,-11.93,9.10),(side*(x-1.22),9.90,9.10),.037,.014)
    for j,row in enumerate('ABCDEFGHI'):
        y=7.10-j*1.53;z=.05+j*.289
        # Paired side-aisle step lights placed on the modeled landings.
        bar('Palace | Blackened reveal',(side*8.69,y-.085,z+.02),(side*9.14,y-.085,z+.02),.13,.04)
        bar('Palace | Amber step lights',(side*8.73,y-.085,z+.047),(side*9.10,y-.085,z+.047),.034,.016)
        x=side*9.01
        side_rect('Palace | Brushed brass',x,y-.3,y+.18,z+.47,z+.91,.026,.023)
        side_rect('Palace | Blackened reveal',x+side*.025,y-.27,y+.15,z+.5,z+.88,.09,.035)
        # Convert row letters to batched polygon geometry. Text faces into the aisle.
        cr=bpy.data.curves.new('Row '+row,'FONT');cr.body=row;cr.align_x='CENTER';cr.align_y='CENTER';cr.size=.263
        txt=bpy.data.objects.new('Row '+row,cr);kit.objects.link(txt)
        txt.location=(x-side*.035,y-.06,z+.686)
        txt.rotation_euler=(math.pi/2,0,-side*math.pi/2)
        bpy.context.view_layer.update()
        ev=txt.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=ev.to_mesh()
        if mesh:add('Palace | Backlit row letters',[tuple(ev.matrix_world@v.co) for v in mesh.vertices],[tuple(f.vertices) for f in mesh.polygons])
        ev.to_mesh_clear();bpy.data.objects.remove(txt,do_unlink=True)
        bpy.data.curves.remove(cr)

export=[]
for label,(points,polys) in buf.items():
    if not polys:continue
    mesh=bpy.data.meshes.new(label);mesh.from_pydata(points,[],polys);mesh.update()
    o=bpy.data.objects.new(label,mesh);kit.objects.link(o)
    o.data.materials.append(surface(bpy.data.materials.new(label),*spec[label]))
    export.append(o)

def area(name,loc,target,loads,size):
    d=bpy.data.lights.new(name,'AREA');d.color=(1.,.66,.37);d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);fixture.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    for frame,energy in loads:d.energy=energy;d.keyframe_insert(data_path='energy',frame=frame)
for side in (-1,1):
    area('Palace | Soft side wall graze',(side*7.8,-.5,8.5),(side*9,1.,3.4),[(1,110),(48,110),(138,28)],4.5)
    area('Palace | Warm curtain edge',(side*7.3,7.6,6.8),(side*8.2,11.2,4.7),[(1,150),(48,150),(138,24)],3.2)
if led_variant:
    fade={
        'Palace | Reference LED warm white':(5.2,.84),
        'Palace | Reference LED amber diffuser':(.86,.18),
    }
else:
    fade={'Palace | Warm house lights':(2.4,.42)}
for title,(bright,dim) in fade.items():
    p=next(n for n in bpy.data.materials[title].node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    for frame,value in [(1,bright),(44,bright),(138,dim)]:
        p.inputs['Emission Strength'].default_value=value
        p.inputs['Emission Strength'].keyframe_insert(data_path='default_value',frame=frame)
scene.frame_set(1)
scene['Interior design']='Sarathi Reference Lighting — crimson acoustic walls and staggered warm LEDs.' if led_variant else 'Sarathi Picture Palace — graphite, burgundy and brushed brass.'
scene['Booking geometry']='Existing seat positions, eye points and curtain rig preserved.'
scene.camera=bpy.data.objects.get('Cinema Cut | gentle camera push',scene.camera)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest),relative_remap=True)
bpy.ops.object.select_all(action='DESELECT')
for o in export:o.select_set(True)
bpy.context.view_layer.objects.active=export[0]
bpy.ops.export_scene.gltf(filepath=str(web/'public/cinema'/('sarathi-reference-lighting.glb' if led_variant else 'sarathi-picture-palace.glb')),export_format='GLB',
                          use_selection=True,export_animations=False,export_lights=False,export_meshopt_compression_enable=True)
print('PALACE_READY',dest,len(export),sum(len(o.data.polygons) for o in export))
