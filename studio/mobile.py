"""Portrait camera study. Run against the saved auditorium master."""
import bpy
from mathutils import Vector

scene = bpy.context.scene
camera = scene.camera
camera.location = (8.95, 15.2, 4.95)
camera.rotation_euler = (Vector((-2.8, 6.8, 3.8)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.lens = 20
scene.render.resolution_x = 720
scene.render.resolution_y = 1080
scene.cycles.samples = 32
scene.render.filepath = '/tmp/hall-portrait.png'
bpy.ops.render.render(write_still=True)
