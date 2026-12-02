"""Build the editable concept hall and its seat modules. Run with blender -b -P studio/build.py."""
import math
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "public/cinema/v1"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.view_settings.exposure = -1.35
scene.view_settings.look = "AgX - Medium High Contrast"
scene.cycles.samples = 40
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 5
scene.world = bpy.data.worlds.new("Midnight")
scene.world.color = (.025, .022, .025)

def surface(name, color, rough=.6, metal=0, weave=0, sheen=0, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    p = tree.nodes.get("Principled BSDF")
    for key, val in [('Base Color', (*color,1)), ('Roughness',rough), ('Metallic',metal),
                     ('Sheen Weight',sheen), ('Emission Color',(*color,1)), ('Emission Strength',glow)]:
        p.inputs[key].default_value = val
    if weave:
        tex = tree.nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = weave
        bump = tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .17
        bump.inputs['Distance'].default_value = .007
        tree.links.new(tex.outputs['Fac'], bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    return mat

velvet = surface("Oxblood mohair", (.13,.005,.017), .86, weave=190, sheen=.17)
leather = surface("Saddle leather", (.115,.038,.017), .37, weave=150)
piping = surface("Welt • espresso",(.065,.023,.014),.43)
black = surface("Satin graphite",(.024,.022,.024),.39,.43)
wood = surface("Smoked oak",(.15,.071,.032),.54, weave=65)
felt = surface("Charcoal acoustic felt",(.043,.032,.035),.91,weave=120)
carpet = surface("Wine wool carpet",(.079,.018,.023),.89,weave=200)
brass = surface("Bronze",(.47,.27,.10),.32,.72)
amber = surface("Concealed amber LED",(1,.41,.12),glow=5)
screen = surface("Pearl projection surface",(.015,.035,.063),.78,glow=.56)

def box(name, pos, dims, mat, radius=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj=bpy.context.object
    obj.name=name
    for v in obj.data.vertices:
        for i in range(3): v.co[i] *= dims[i]
    obj.data.materials.append(mat)
    if radius:
        bevel=obj.modifiers.new("Edge profile",'BEVEL')
        bevel.width=radius
        bevel.segments=5
        obj.modifiers.new("Surface normals",'WEIGHTED_NORMAL')
    return obj

def aim(obj, at):
    obj.rotation_euler=(Vector(at)-obj.location).to_track_quat('-Z','Y').to_euler()

def area(name, pos, at, energy, color, size):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=energy
    data.color=color
    data.shape='DISK'
    data.size=size
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.location=pos
    aim(obj,at)

def chair(recliner):
    collection=bpy.data.collections.new("Club leather" if recliner else "Stalls velvet")
    w=1.14 if recliner else .72
    mat=leather if recliner else velvet
    parts=[]
    def pad(name, pos, dims, material, rad, tilt=0):
        obj=box(name,pos,dims,material,rad)
        obj.rotation_euler.x=tilt
        parts.append(obj)
    pad("Foot", (0,0,.22),(w*.72,.53,.42), black,.065)
    pad("Seat welt",(0,-.04,.46),(w,.78,.14),piping,.065)
    pad("Seat cushion",(0,-.05,.53),(w,.78,.20),mat,.09)
    pad("Upholstered back",(0,.31,1.00),(w,.23,.93),mat,.112,-.12)
    pad("Lumbar cushion",(0,.18,.89),(w*.87,.19,.42),mat,.09,-.12)
    pad("Headrest",(0,.24,1.31),(w*.9,.24,.27),mat,.11,-.12)
    for side in [-1,1]:
        x=side*(w/2+.045)
        pad("Arm pedestal",(x,.02,.47),(.092,.63,.49),black,.035)
        pad("Arm cap",(x,-.01,.73),(.145,.77,.15),mat,.07)
    if recliner: pad("Calf support",(0,-.45,.35),(w*.94,.18,.35),mat,.08,.15)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts: obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models/v1'/('club.glb' if recliner else 'stalls.glb')),
                              use_selection=True,export_apply=True,export_materials='EXPORT')
    for obj in parts:
        scene.collection.objects.unlink(obj)
        collection.objects.link(obj)
    return collection

chairs=[chair(False),chair(True)]
for r in range(12):
    y=5.4+r*1.38
    z=r*.42
    box("Raked terrace", (0,y,z-.17),(22,1.38,.34),carpet)
    for side in [-1,1]:
        box("Aisle nosing",(side*.64,y-.686,z-.036),(.39,.024,.041),amber,.006)
        for k in range(5 if r>=10 else 9):
            x=side*((1.62+1.75*k) if r>=10 else (1.18+.95*k))
            obj=bpy.data.objects.new("Seat %s %s"%(r+1,x),None)
            scene.collection.objects.link(obj)
            obj.instance_type='COLLECTION'
            obj.instance_collection=chairs[int(r>=10)]
            obj.location=(x,y,z)
box("Front wall",(0,-2,5),(23,.45,11),felt)
box("Masking surround",(0,-1.66,5.8),(18.5,.38,7.98),black,.18)
box("Silver screen",(0,-1.39,5.8),(18,.16,7.55),screen,.07)
box("Orchestra floor",(0,1.8,-.24),(22,6,.4),carpet)
box("Ceiling",(0,11,11.1),(23,28,.25),felt)
for side in [-1,1]:
    box("Side wall",(side*11,11,5.5),(.4,30,11),felt)
    for j in range(11):
        y=-1+j*2.45
        box("Acoustic bay",(side*10.72,y,5.55),(.22,2.28,10.6),felt,.085)
        for k in range(3):
            box("Oak reveal",(side*10.52,y-.98+k*.125,5.55),(.13,.052,10.65),wood,.018)
        box("Grazing slot",(side*10.46,y-.99,6.6),(.03,.026,7.2),amber,.009)
        if j%2==1:
            speaker=box("Surround speaker",(side*10.32,y+.45,7.6),(.38,.54,.77),black,.065)
            speaker.rotation_euler.y=side*.20
            area("Wall grazer",(side*10.05,y,8.5),(side*10.75,y+.45,5),135,(1,.61,.32),1.1)
# Projected title slide is editable type. Its low luminance preserves dark adaptation.
title_material = surface("Projected champagne",(.97,.77,.48),glow=1.8)
for label, scale, height in [("S A R A T H I",1.35,5.9),("C  I  N  E  M  A  S",.32,5.08)]:
    bpy.ops.object.text_add(location=(0,-1.28,height), rotation=(math.pi/2,0,0))
    title=bpy.context.object
    title.rotation_euler.z = math.pi
    title.data.body=label
    title.data.align_x='CENTER'
    title.data.size=scale
    title.data.materials.append(title_material)
# Warm recessed coves and a soft atmospheric haze along the optical axis.
haze=bpy.data.materials.new("Projection haze")
haze.use_nodes=True
tree=haze.node_tree
tree.nodes.remove(tree.nodes.get("Principled BSDF"))
volume=tree.nodes.new("ShaderNodeVolumeScatter")
volume.inputs["Density"].default_value=.0012
volume.inputs["Anisotropy"].default_value=.42
tree.links.new(volume.outputs[0],tree.nodes.get("Material Output").inputs["Volume"])
box("Light scattering volume",(0,10,6),(20,23,8),haze)
for j in range(8):
    y=1+j*3
    box("Ceiling rib",(0,y,10.89),(20,.15,.17),black,.04)
    for side in [-1,1]:
        box("Overhead speaker",(side*4.8,y,10.75),(.65,.53,.29),black,.075)
        box("Cove",(side*8.4,y,10.76),(1.75,.046,.038),amber)
area("Screen spill",(0,.1,6.4),(0,17,3),5700,(.74,.83,1),10)
for x in [-6,5]:
    area("House wash",(x,17,9),(x,12,3),2600,(1,.63,.39),5)
area("Booth bounce",(-2,23,9),(0,17,4),1500,(1,.77,.56),4)
bpy.ops.object.camera_add(location=(-3.1,22.8,7.1))
camera=bpy.context.object
aim(camera,(1.5,1,4.85))
camera.data.lens=24
scene.camera=camera
scene.render.resolution_percentage=100
scene.render.resolution_x=1440
scene.render.resolution_y=900
scene.render.image_settings.file_format='PNG'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'studio/Auditorium.blend'),compress=True)
def render(name):
    scene.render.filepath=str(Path('/tmp')/(name+'.png'))
    bpy.ops.render.render(write_still=True)
render("auditorium")
camera.location=(1.7,19.0,5.64)
aim(camera,(3.4,20.6,5.35))
camera.data.lens=32
scene.render.resolution_x=800
scene.render.resolution_y=560
render("club")
