"""Generate the demo athlete with MPFB (MakeHuman for Blender) and save it as a .blend.

Run:  ~/Applications/Blender.app/Contents/MacOS/Blender -b --python render/build_human.py -- render/out/human.blend
All MakeHuman assets used here are CC0.
"""
import os
import sys

import bpy
from bl_ext.blender_org.mpfb.services import HumanService, LocationService, TargetService

out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
data = LocationService.get_user_data()

bpy.ops.wm.read_factory_settings(use_empty=True)

# Athletic young woman, lean and toned; the CC0 sport suit (crop top + leggings) keeps the abs visible.
macro = TargetService.get_default_macro_info_dict()
macro.update(gender=0.0, age=0.5, muscle=0.8, weight=0.35, proportions=1.0, height=0.55, cupsize=0.45, firmness=0.7)
basemesh = HumanService.create_human(scale=0.1, feet_on_ground=True, macro_detail_dict=macro)

HumanService.add_builtin_rig(basemesh, "default")
HumanService.set_character_skin(f"{data}/skins/young_caucasian_female/young_caucasian_female.mhmat", basemesh)
for part, path in [
    ("eyes", "eyes/high-poly/high-poly.mhclo"),
    ("eyebrows", "eyebrows/eyebrow001/eyebrow001.mhclo"),
    ("eyelashes", "eyelashes/eyelashes01/eyelashes01.mhclo"),
    ("hair", "hair/ponytail01/ponytail01.mhclo"),
    ("Clothes", "clothes/female_sportsuit01/female_sportsuit01.mhclo"),
]:
    HumanService.add_mhclo_asset(f"{data}/{path}", basemesh, asset_type=part)

os.makedirs(os.path.dirname(out), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=out)
print("SAVED", out, [o.name for o in bpy.data.objects])
