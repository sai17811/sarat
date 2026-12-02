"""Author an animated traveller curtain with an eased rail pull and trailing hem."""
import math
import bpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=4
sc.cycles.use_denoising=False
sc.cycles.max_bounces=2
sc.render.film_transparent=True
sc.world=bpy.data.worlds.new("Soft fill")
sc.world.color=(.17,.11,.10)
mat=bpy.data.materials.new("Garnet • brushed velvet")
mat.use_nodes=True
p=mat.node_tree.nodes.get("Principled BSDF")
p.inputs["Base Color"].default_value=(.26,.015,.035,1)
p.inputs["Sheen Weight"].default_value=.67
p.inputs["Roughness"].default_value=.87
for side in [-1,1]:
    nx,ny=150,34
    def coords(f):
        points=[]
        for j in range(ny+1):
            v=j/ny
            lag=.21*(1-v)
            t=max(0,min(1,(f-lag)/(1-lag)))
            t=t*t*(3-2*t)
            for i in range(nx+1):
                u=i/nx
                wave=2*math.pi*(u*8.2+.12*math.sin(5*u+3*v)+.13*(1-v)*math.sin(4*v+5*t))
                x=side*(5.55-(1-u)*5.65*(1-.99*t))
                z=-.30+6.7*v+.075*math.cos(wave)*(1-v)+.16*math.sin(math.pi*u)*(v-1)
                y=(.19+.085*(1-v))*math.cos(wave)+.035*math.sin(2*wave)+.11*math.sin(5*u+2*v)
                points.append((x,y,z))
        return points
    faces=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
    mesh=bpy.data.meshes.new("Pleated drop")
    mesh.from_pydata(coords(0),[],faces)
    obj=bpy.data.objects.new("Stage left" if side<0 else "Stage right",mesh)
    sc.collection.objects.link(obj)
    mesh.materials.append(mat)
    for poly in mesh.polygons: poly.use_smooth=True
    obj.shape_key_add(name="Closed")
    for pos in range(1,7):
        key=obj.shape_key_add(name=f"Rail pull {pos}/6")
        for point,co in zip(key.data,coords(pos/6)): point.co=co
        for frame,value in [(1+(pos-1)*6,0),(1+pos*6,1),(1+(pos+1)*6,0)]:
            key.value=value
            key.keyframe_insert(data_path='value',frame=frame)
for x,energy in [(-3.8,800),(2.4,440)]:
    bpy.ops.object.light_add(type='AREA',location=(x,-3.5,7))
    light=bpy.context.object
    light.data.energy=energy
    light.data.size=4
    from mathutils import Vector
    light.rotation_euler=(Vector((x*.45,0,2.6))-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-12,3.1),rotation=(math.pi/2,0,0))
sc.camera=bpy.context.object
sc.camera.data.type='ORTHO'
sc.camera.data.ortho_scale=10
sc.render.resolution_x=800
sc.render.resolution_y=500
sc.render.resolution_percentage=100
sc.render.fps=24
sc.frame_end=37
sc.frame_set(1)
sc.render.filepath='/tmp/sar-curtain/frame-'
sc.render.image_settings.color_mode='RGBA'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'studio/Traveller.blend'),compress=True)
bpy.ops.render.render(animation=True)
