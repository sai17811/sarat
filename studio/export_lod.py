"""Export two bevel segments per edge for budget GPUs. Open Auditorium.blend first."""
from pathlib import Path
import bpy
root=Path(__file__).resolve().parents[1]
for name,slug in [('Stalls velvet','stalls'),('Club leather','club')]:
    collection=bpy.data.collections[name]
    bpy.context.scene.collection.children.link(collection)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in collection.objects:
        for modifier in obj.modifiers:
            if modifier.type=='BEVEL': modifier.segments=2
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(root/'public/models/v1'/f'{slug}-low.glb'),
                              use_selection=True,export_apply=True)
    bpy.context.scene.collection.children.unlink(collection)
