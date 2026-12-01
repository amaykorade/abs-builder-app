"""Animate the MPFB athlete with an exercise from src/lib/figure.ts and render a looping clip.

  node render/export_demos.mjs > render/out/demos.json
  Blender -b --python render/render_demo.py -- render/out/human.blend render/out/demos.json crunch out.mp4 [--still]

The 2D demo angles (0 = right, 90 = up, side view) drive the right-side limbs (near the camera),
the `*2` limbs drive the left side. The body lies in the armature's Y/Z plane; the camera sits on -X.
"""
import json
import math
import sys

import bpy
from mathutils import Quaternion, Vector

blend, demos_json, exercise, out, *flags = sys.argv[sys.argv.index("--") + 1:]
still = "--still" in flags
FPS = 30  # 24 looked choppy on slow, controlled moves

bpy.ops.wm.open_mainfile(filepath=blend)
scene = bpy.context.scene
rig = bpy.data.objects["Human.rig"]
body = bpy.data.objects["Human"]
demo = json.load(open(demos_json))[exercise]

# The rig faces -Y with its right side on -X. Side plane: camera on -X (screen right = -Y).
# Front plane (side planks): camera on -Y (screen right = +X). Screen counter-clockwise is a
# rotation about the axis pointing at the camera.
FRONT = demo.get("plane") == "front"
TOWARD_CAM = Vector((0, -1, 0)) if FRONT else Vector((-1, 0, 0))
AXIS = TOWARD_CAM
DOWN = Vector((0, 0, -1))
ang2d = (lambda v: math.degrees(math.atan2(v.z, v.x))) if FRONT else (lambda v: math.degrees(math.atan2(v.z, -v.y)))

TORSO = ["root", "spine05", "spine04", "spine03", "spine02", "spine01"]
HEAD = ["neck01", "neck02", "neck03", "head"]
LIMBS = {  # (pose key, index) -> bones aimed along that angle
    ("arm", 0): ["upperarm01.R", "upperarm02.R"], ("arm", 1): ["lowerarm01.R", "lowerarm02.R"],
    ("leg", 0): ["upperleg01.R", "upperleg02.R"], ("leg", 1): ["lowerleg01.R", "lowerleg02.R"],
    ("arm2", 0): ["upperarm01.L", "upperarm02.L"], ("arm2", 1): ["lowerarm01.L", "lowerarm02.L"],
    ("leg2", 0): ["upperleg01.L", "upperleg02.L"], ("leg2", 1): ["lowerleg01.L", "lowerleg02.L"],
}
ANCHORS = {"hip": "root", "shoulder": "upperarm01.R", "hand": "wrist.R", "hand2": "wrist.L",
           "foot": "foot.R", "foot2": "foot.L", "knee": "lowerleg01.R"}

# --- look: white clay mannequin whose target ab muscles glow in the app's accent ---
ACCENT = (0.565, 1.0, 0.046)  # #C6FF3D in linear
RIM = (0.25, 0.45, 1.0)
for name in ["Human.eyebrow001", "Human.eyelashes01", "Human.high-poly", "Human.ponytail01"]:
    bpy.data.objects[name].hide_render = True


def smooth(lo, hi, v):  # 0 below lo, 1 above hi, eased between
    t = min(1, max(0, (v - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


# Muscle masks in the rest pose (rig faces -Y, z up, metres). Feathered so the glow fades into the clay.
def rectus(v, n, z0, z1):
    return smooth(0.085, 0.06, abs(v.x)) * smooth(z0 - 0.02, z0 + 0.02, v.z) * smooth(z1 + 0.02, z1 - 0.02, v.z) * smooth(0.1, -0.35, n.y)


MASKS = {
    "upper": lambda v, n: rectus(v, n, 1.03, 1.14),
    "lower": lambda v, n: rectus(v, n, 0.88, 1.03),
    "obliques": lambda v, n: smooth(0.06, 0.09, abs(v.x)) * smooth(0.19, 0.15, abs(v.x)) * smooth(0.9, 0.95, v.z)
    * smooth(1.18, 1.12, v.z) * smooth(0.25, 0.0, n.y),
}
MASKS["stability"] = lambda v, n: max(MASKS["upper"](v, n), MASKS["lower"](v, n), 0.8 * MASKS["obliques"](v, n))
# Wrong-form clips glow red where the bad form strains the body instead of on the working abs.
MASKS["neck"] = lambda v, n: smooth(0.08, 0.05, abs(v.x)) * smooth(1.38, 1.42, v.z) * smooth(1.53, 1.49, v.z)
MASKS["lowback"] = lambda v, n: smooth(0.14, 0.1, abs(v.x)) * smooth(0.9, 0.94, v.z) * smooth(1.16, 1.11, v.z) * smooth(-0.25, 0.15, n.y)
MASKS[None] = lambda v, n: 0.0
BAD = demo.get("bad", False)
if BAD:
    ACCENT = (1.0, 0.102, 0.112)  # #FF5A5F (Colors.danger) in linear
TINT = (0.55, 0.02, 0.02) if BAD else (0.2, 0.55, 0.0)  # deeper body colour under the glow keeps it saturated
mask = MASKS[demo.get("strain") if BAD else demo.get("focus", "stability")]
PULSES = []  # one per material, keyed per frame: brighter as the muscle works


def glow_material(obj, name, base, roughness):
    """Give obj one material: `base` colour, accent glow on the target muscle (mask), soft blue rim."""
    attr_data = obj.data.color_attributes.new("glow", "FLOAT_COLOR", "POINT").data
    for v in obj.data.vertices:
        w = min(1.0, 1.6 * mask(v.co, v.normal))  # solid core, feathered edge
        attr_data[v.index].color = (w, w, w, 1)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    n = nt.nodes.new
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Subsurface Weight"].default_value = 0.1
    attr = n("ShaderNodeAttribute")
    attr.attribute_name = "glow"
    tint = n("ShaderNodeMix")  # the working muscle is coloured, not just lit
    tint.data_type = "RGBA"
    tint.inputs["A"].default_value = (*base, 1)
    tint.inputs["B"].default_value = (*TINT, 1)
    nt.links.new(attr.outputs["Fac"], tint.inputs["Factor"])
    nt.links.new(tint.outputs["Result"], bsdf.inputs["Base Color"])
    pulse = n("ShaderNodeValue")
    PULSES.append(pulse)
    strength = n("ShaderNodeMath")
    strength.operation = "MULTIPLY"
    nt.links.new(attr.outputs["Fac"], strength.inputs[0])
    nt.links.new(pulse.outputs[0], strength.inputs[1])
    facing = n("ShaderNodeLayerWeight")
    facing.inputs["Blend"].default_value = 0.2
    rim_k = n("ShaderNodeMath")
    rim_k.operation = "MULTIPLY"
    rim_k.inputs[1].default_value = 0.6
    nt.links.new(facing.outputs["Fresnel"], rim_k.inputs[0])
    col = n("ShaderNodeMix")
    col.data_type = "RGBA"
    col.inputs["A"].default_value = (*RIM, 1)
    col.inputs["B"].default_value = (*ACCENT, 1)
    nt.links.new(attr.outputs["Fac"], col.inputs["Factor"])
    total = n("ShaderNodeMath")
    total.operation = "ADD"
    nt.links.new(rim_k.outputs[0], total.inputs[0])
    nt.links.new(strength.outputs[0], total.inputs[1])
    nt.links.new(col.outputs["Result"], bsdf.inputs["Emission Color"])
    nt.links.new(total.outputs[0], bsdf.inputs["Emission Strength"])
    for i in range(len(obj.material_slots)):
        obj.material_slots[i].material = mat


glow_material(body, "Clay", (0.78, 0.78, 0.8), 0.55)
# Dark sportswear so the white body reads; the glow shows through it like muscle under fabric.
glow_material(bpy.data.objects["Human.female_sportsuit01"], "Suit", (0.03, 0.03, 0.035), 0.8)

rest = {b.name: b.matrix_local.copy() for b in rig.data.bones}
for pb in rig.pose.bones:  # MPFB rigs default to Euler; we bake and key quaternions
    pb.rotation_mode = "QUATERNION"


def chain_angle(first, last):
    return ang2d(rest[last].to_translation() + rest[last].to_3x3() @ Vector((0, rig.data.bones[last].length, 0))
                 - rest[first].to_translation())


TORSO_REST = chain_angle("spine05", "spine01")


def set_bone(name, q):
    """Give a bone the armature-space orientation q @ rest, keeping its current head position."""
    pb = rig.pose.bones[name]
    m = (q.to_matrix() @ rest[name].to_3x3()).to_4x4()
    m.translation = pb.head
    pb.matrix = m
    bpy.context.view_layer.update()


# How much of the pelvis→shoulder bend each spine bone takes: the lower back stays put, the upper back curls.
CURL = [0.0, 0.0, 0.2, 0.5, 0.8, 1.0]


def apply_pose(p):
    pelvis = p.get("pelvis", p["torso"])
    for b, w in zip(TORSO, CURL):  # rotating from rest keeps the spine's natural curve; the chest also breathes
        breath = p.get("breath", 0) if w >= 0.8 else 0
        set_bone(b, Quaternion(AXIS, math.radians(pelvis + mix(0, p["torso"] - pelvis, w) + breath - TORSO_REST)))
    # Head measured like the torso, so a relaxed head keeps the neck's natural forward lean.
    q_head = Quaternion(AXIS, math.radians(p.get("head", p["torso"]) - TORSO_REST))
    for b in HEAD:
        set_bone(b, q_head)
    for (key, i), bones in LIMBS.items():
        target = (p.get(key) or p[key.rstrip("2")])[i]
        for b in bones:
            rest_dir = rest[b].to_3x3() @ Vector((0, 1, 0))
            set_bone(b, Quaternion(AXIS, math.radians(target - 270)) @ rest_dir.rotation_difference(DOWN))
    # Out-of-plane 3D moves (twists, side bends, wipers): rotate a bone and everything below it.
    for name, (axis, deg) in p.get("rot", {}).items():
        pb = rig.pose.bones[name]
        ax = pb.matrix.to_3x3() @ Vector((0, 1, 0)) if axis == "self" else Vector({"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}[axis])
        m = (Quaternion(ax.normalized(), math.radians(deg)).to_matrix() @ pb.matrix.to_3x3()).to_4x4()
        m.translation = pb.head
        pb.matrix = m
        bpy.context.view_layer.update()


def mix(a, b, t):
    return a + ((((b - a) % 360) + 540) % 360 - 180) * t


# --- timeline: each key is reached after its `ms` (from the previous key), then held for `hold` ms; the clip loops ---
KEYS = demo["frames"]
DEFAULT_MS = demo.get("ms", 900)
SEGS, t0 = [], 0.0  # (start s, end s, from key, to key); from == to is a hold
for i, k in enumerate(KEYS):
    if k.get("hold"):
        SEGS.append((t0, t0 + k["hold"] / 1000, i, i))
        t0 += k["hold"] / 1000
    nxt = (i + 1) % len(KEYS)
    d = KEYS[nxt].get("ms", DEFAULT_MS) / 1000
    SEGS.append((t0, t0 + d, i, nxt))
    t0 += d
DURATION = t0
KEY_AT = {}  # frame where each key pose is first reached
for s0, _, i, _ in SEGS:
    KEY_AT.setdefault(i, round(s0 * FPS))
LAG = demo.get("lag", 0.12)  # seconds the head trails the torso: follow-through instead of a rigid block
BREATHS = max(1, round(DURATION / 3.5))  # whole breaths per loop so the clip loops seamlessly


def blend(a, b, t):
    out_pose = {"torso": mix(a["torso"], b["torso"], t), "head": mix(a.get("head", a["torso"]), b.get("head", b["torso"]), t),
                "pelvis": mix(a.get("pelvis", a["torso"]), b.get("pelvis", b["torso"]), t),
                "glow": a.get("glow", 0 if a is KEYS[0] else 1) * (1 - t) + b.get("glow", 0 if b is KEYS[0] else 1) * t}
    for key in ["arm", "leg", "arm2", "leg2"]:
        pa, pb_ = a.get(key) or a[key.rstrip("2")], b.get(key) or b[key.rstrip("2")]
        out_pose[key] = [mix(pa[0], pb_[0], t), mix(pa[1], pb_[1], t)]
    ra, rb = a.get("rot", {}), b.get("rot", {})
    out_pose["rot"] = {k: ((ra.get(k) or rb[k])[0], mix(ra.get(k, [0, 0])[1], rb.get(k, [0, 0])[1], t)) for k in {**ra, **rb}}
    return out_pose


def raw_pose(t):
    t %= DURATION
    for s0, s1, i, j in SEGS:
        if t < s1 or (s0, s1, i, j) == SEGS[-1]:
            u = 0 if i == j else min(1, (t - s0) / (s1 - s0))
            return blend(KEYS[i], KEYS[j], ease(u, KEYS[i].get("pass"), KEYS[j].get("pass")))


def ease(u, from_pass, to_pass):
    """Slow in/out at real poses; keep moving through `pass` keys so a swing doesn't stop dead mid-way."""
    if from_pass and to_pass:
        return u
    if from_pass:
        return math.sin(math.pi / 2 * u)
    if to_pass:
        return 1 - math.cos(math.pi / 2 * u)
    return (1 - math.cos(math.pi * u)) / 2


def pose_at(t):
    p = raw_pose(t)
    late = raw_pose(t - LAG)
    p["head"] = p["torso"] + mix(0, late["head"] - late["torso"], 1)  # head keeps the neck angle it had a moment ago
    if demo.get("breathe", True):  # a living body is never perfectly still, even in a pause
        p["breath"] = 1.6 * math.sin(2 * math.pi * BREATHS * (t % DURATION) / DURATION)
    return p


def body_bounds():
    dg = bpy.context.evaluated_depsgraph_get()
    ev = body.evaluated_get(dg)
    mesh = ev.to_mesh()
    pts = [ev.matrix_world @ v.co for v in mesh.vertices]
    ev.to_mesh_clear()
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])


# --- contact pinning: two-bone IK keeps hands/feet on the spot they touched in the first frame ---
CHAINS = {
    "hand.R": (["upperarm01.R", "upperarm02.R"], ["lowerarm01.R", "lowerarm02.R"]),
    "hand.L": (["upperarm01.L", "upperarm02.L"], ["lowerarm01.L", "lowerarm02.L"]),
    "foot.R": (["upperleg01.R", "upperleg02.R"], ["lowerleg01.R", "lowerleg02.R"]),
    "foot.L": (["upperleg01.L", "upperleg02.L"], ["lowerleg01.L", "lowerleg02.L"]),
}
PINS = [c for group in demo.get("pins", []) for c in {"hands": ["hand.R", "hand.L"], "feet": ["foot.R", "foot.L"]}[group]]
FIXED = "pins" in demo  # `pins: []` holds the anchor in 3D without moving any limb


def rest_tail(name):
    return rest[name].translation + rest[name].to_3x3() @ Vector((0, rig.data.bones[name].length, 0))


LENS = {c: ((rest[lo[0]].translation - rest[up[0]].translation).length, (rest_tail(lo[-1]) - rest[lo[0]].translation).length)
        for c, (up, lo) in CHAINS.items()}


def aim(name, direction):
    """Turn a bone (and its children) so it points along `direction`, keeping its roll as close as possible."""
    pb = rig.pose.bones[name]
    cur = pb.matrix.to_3x3() @ Vector((0, 1, 0))
    m = (cur.rotation_difference(direction).to_matrix() @ pb.matrix.to_3x3()).to_4x4()
    m.translation = pb.head
    pb.matrix = m
    bpy.context.view_layer.update()


def effector(chain):
    return rig.matrix_world @ rig.pose.bones[CHAINS[chain][1][-1]].tail


def solve_ik(chain, target_world):
    up, lo = CHAINS[chain]
    l1, l2 = LENS[chain]
    s_ = rig.pose.bones[up[0]].head.copy()
    t_ = target_world - rig.location
    d = min((t_ - s_).length, l1 + l2 - 1e-4)
    dirn = (t_ - s_).normalized()
    t_ = s_ + dirn * d
    bend = rig.pose.bones[lo[0]].head - s_  # keep the knee/elbow bending the way the pose had it
    pole = bend - dirn * bend.dot(dirn)
    pole = pole.normalized() if pole.length > 1e-5 else dirn.cross(AXIS).normalized()
    a_ = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    elbow = s_ + dirn * a_ + pole * math.sqrt(max(0.0, l1 * l1 - a_ * a_))
    for b in up:
        aim(b, elbow - s_)
    for b in lo:
        aim(b, t_ - rig.pose.bones[lo[0]].head)


# --- animate: one key per frame, grounded on the floor (or hanging from the bar), anchor joint held still ---
total = max(2, round(DURATION * FPS))
per = KEY_AT.get(1, 0)  # default still frame: the second key pose
HANG = demo.get("hang", False)
anchor = rig.pose.bones[ANCHORS[demo.get("anchor", "hip")]]
anchor_at = None
glow_at = []
lo_all, hi_all = Vector((1e9, 1e9, 1e9)), Vector((-1e9, -1e9, -1e9))
baked = []
for f in range(total):
    rig.location = (0, 0, 0)
    for pb in rig.pose.bones:  # start every frame from rest, so relative rotations (palms, insteps) never stack up
        pb.location, pb.rotation_quaternion = (0, 0, 0), (1, 0, 0, 0)
    bpy.context.view_layer.update()
    pose = pose_at(f / FPS)
    apply_pose(pose)
    at = rig.matrix_world @ anchor.head
    lo, _ = body_bounds()
    if anchor_at is None:  # first frame sets where the anchor lives; a hanging body clears the floor
        anchor_at = Vector((at.x, at.y, at.z - lo.z + (0.25 if HANG else 0)))
    # Pinned clips hold the anchor fixed in 3D (the base contact stays on the floor); others re-ground every frame.
    rig.location = (anchor_at.x - at.x, anchor_at.y - at.y, anchor_at.z - at.z if HANG or FIXED else -lo.z)
    bpy.context.view_layer.update()
    if PINS:
        if f == 0:
            pin_at = {c: effector(c) for c in PINS}
        for c in PINS:
            solve_ik(c, pin_at[c])
    glow_at.append(pose["glow"])
    lo, hi = body_bounds()
    lo_all = Vector([min(lo_all[i], lo[i]) for i in range(3)])
    hi_all = Vector([max(hi_all[i], hi[i]) for i in range(3)])
    baked.append((rig.location.copy(), {pb.name: (pb.location.copy(), pb.rotation_quaternion.copy()) for pb in rig.pose.bones}))
    if f == 0 and HANG:
        grip = (rig.matrix_world @ rig.pose.bones["wrist.R"].tail + rig.matrix_world @ rig.pose.bones["wrist.L"].tail) / 2

# Keyframe only after every frame is solved: once an action exists, each view_layer.update()
# re-applies it and would overwrite the pose being measured.
for f, (loc, bones) in enumerate(baked):
    rig.location = loc
    rig.keyframe_insert("location", frame=f)
    for pulse in PULSES:
        pulse.outputs[0].default_value = 1.2 + 4.8 * glow_at[f]  # brighter while the muscle works; stronger bleaches to white
        pulse.outputs[0].keyframe_insert("default_value", frame=f)
    for pb in rig.pose.bones:
        pb.location, pb.rotation_quaternion = bones[pb.name]
        pb.keyframe_insert("rotation_quaternion", frame=f)
        pb.keyframe_insert("location", frame=f)

if "--measure" in flags:  # how high each contact point sits per keyframe (0 = on the floor)
    for f in sorted(KEY_AT.values()):
        rig.location = baked[f][0]
        for pb in rig.pose.bones:
            pb.location, pb.rotation_quaternion = baked[f][1][pb.name]
        bpy.context.view_layer.update()
        z = lambda n, end="tail": round((rig.matrix_world @ getattr(rig.pose.bones[n], end)).z, 3)
        print("MEASURE", exercise, f, "palmR", z("wrist.R"), "palmL", z("wrist.L"), "elbowR", z("lowerarm01.R", "head"),
              "kneeR", z("lowerleg01.R", "head"), "kneeL", z("lowerleg01.L", "head"), "footR", z("foot.R", "head"), "toeR", z("foot.R"),
              "lowest-near", min(rig.pose.bones, key=lambda b: (rig.matrix_world @ b.head).z).name)
    sys.exit(0)

scene.frame_start, scene.frame_end = 0, total - 1
scene.render.fps = FPS

# --- studio: dark set matching the app, soft key + rim light ---
BG = (0.0086, 0.0086, 0.0123)  # ≈ #16161D in linear
world = bpy.data.worlds.new("Studio")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (*BG, 1)
scene.world = world

MAT_T = 0.015  # mat thickness: the body rests on the mat top at z=0, the studio floor sits below it
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0 if HANG else -MAT_T))
floor = bpy.context.active_object
mat = bpy.data.materials.new("Floor")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.012, 0.012, 0.017, 1)
bsdf.inputs["Roughness"].default_value = 0.85
floor.data.materials.append(mat)

if not HANG:  # exercise mat under the whole movement, so the body visibly rests on something
    long_x = FRONT  # body length runs along X in the front view, along Y in the side view
    span = (hi_all.x - lo_all.x) if long_x else (hi_all.y - lo_all.y)
    length, width = max(1.8, span + 0.35), 0.75
    mid = (lo_all + hi_all) / 2
    bpy.ops.mesh.primitive_cube_add(size=1, location=(mid.x, mid.y, -MAT_T / 2))
    yoga = bpy.context.active_object
    yoga.scale = (length, width, MAT_T) if long_x else (width, length, MAT_T)
    bpy.ops.object.transform_apply(scale=True)
    bev = yoga.modifiers.new("round", "BEVEL")
    bev.width, bev.segments = 0.006, 3
    mm = bpy.data.materials.new("Mat")
    mm.use_nodes = True
    mb = mm.node_tree.nodes["Principled BSDF"]
    mb.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1)  # darker than the floor so it reads as a mat
    mb.inputs["Roughness"].default_value = 0.95
    yoga.data.materials.append(mm)

# Soft contact shadows / ambient occlusion where the body touches the mat (Eevee options vary by version).
for attr, val in (("use_raytracing", True), ("use_gtao", True), ("use_shadows", True)):
    if hasattr(scene.eevee, attr):
        setattr(scene.eevee, attr, val)

center = (lo_all + hi_all) / 2
# Camera: side (or front) view, optionally swung round by `cam: [azimuth, elevation]` degrees.
CAM = demo.get("cam", [0, 16.7])
az, el = math.radians(CAM[0]), math.radians(CAM[1])
ZOOM = CAM[2] if len(CAM) > 2 else 1.0  # >1 moves closer, for views where auto-framing leaves the body small
UP = Vector((0, 0, 1))
h = Quaternion(UP, az) @ TOWARD_CAM  # horizontal direction from the body toward the camera
r = (-h).cross(UP)  # screen right
to_cam = h * math.cos(el) + UP * math.sin(el)
cam_up = UP * math.cos(el) - h * math.sin(el)

# Key light overhead so the shadow lands under the body (a back light's shadow toward the camera reads as floating).
for name, (ah, ar, z), power, size, shadow in [("Key", (0.0, 0.0, 3.2), 450, 1.5, True),  # straight overhead: shadows land under the contact points
                                               ("Fill", (3, -2.0, 1.2), 120, 4, False),
                                               ("Rim", (-2.5, -0.5, 2.0), 500, 2, False)]:
    light = bpy.data.lights.new(name, "AREA")
    light.energy, light.size, light.use_shadow = power, size, shadow
    obj = bpy.data.objects.new(name, light)
    obj.location = Vector((center.x, center.y, 0)) + h * ah + r * ar + UP * z
    obj.rotation_euler = (center - obj.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(obj)

if HANG:  # pull-up bar through the grip, on two posts
    metal = bpy.data.materials.new("Bar")
    metal.use_nodes = True
    mb = metal.node_tree.nodes["Principled BSDF"]
    mb.inputs["Base Color"].default_value, mb.inputs["Metallic"].default_value, mb.inputs["Roughness"].default_value = (0.6, 0.6, 0.62, 1), 1.0, 0.3
    for loc, rot, depth, rad in [(grip, (0, math.pi / 2, 0), 1.4, 0.018),
                                 (Vector((grip.x - 0.7, grip.y, grip.z / 2)), (0, 0, 0), grip.z, 0.03),
                                 (Vector((grip.x + 0.7, grip.y, grip.z / 2)), (0, 0, 0), grip.z, 0.03)]:
        bpy.ops.mesh.primitive_cylinder_add(radius=rad, depth=depth, location=loc, rotation=rot)
        bpy.context.active_object.data.materials.append(metal)

cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 60
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
W, H = 1000, 600
scene.render.resolution_x, scene.render.resolution_y = W, H
half_h = math.atan(cam_data.sensor_width / 2 / cam_data.lens)
half_v = math.atan(math.tan(half_h) * H / W)
corners = [Vector((x, y, z)) for x in (lo_all.x, hi_all.x) for y in (lo_all.y, hi_all.y) for z in (lo_all.z, hi_all.z)]
extent = lambda v: max(c.dot(v) for c in corners) - min(c.dot(v) for c in corners)
span_w, span_h = extent(r) * 1.07, extent(cam_up) * 1.15 + 0.08
dist = max(span_w / 2 / math.tan(half_h), span_h / 2 / math.tan(half_v))
target = Vector((center.x, center.y, lo_all.z + (hi_all.z - lo_all.z) * 0.5))
cam.location = target + to_cam * dist * 1.04 / ZOOM
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

# --- render ---
engines = [e.bl_rna.properties["engine"].enum_items for e in [scene.render]][0].keys()
scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"
scene.view_settings.view_transform = "AgX"
for look in ("AgX - Punchy", "Punchy"):  # keeps the accent glow saturated instead of bleaching
    try:
        scene.view_settings.look = look
        break
    except TypeError:
        pass
try:  # bloom around the glowing muscle (compositor API moved in Blender 5)
    tree = bpy.data.node_groups.new("Bloom", "CompositorNodeTree")
    scene.compositing_node_group = tree
    rl, glare, out_ = tree.nodes.new("CompositorNodeRLayers"), tree.nodes.new("CompositorNodeGlare"), tree.nodes.new("NodeGroupOutput")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    for k, v in {"Type": "Bloom", "Quality": "High"}.items():
        if k in glare.inputs:
            glare.inputs[k].default_value = v
    if "Threshold" in glare.inputs:
        glare.inputs["Threshold"].default_value = 3.0  # only the emissive muscles bloom; brightly lit white skin stays crisp
    if "Size" in glare.inputs:
        glare.inputs["Size"].default_value = 0.4
    tree.links.new(rl.outputs["Image"], glare.inputs["Image"])
    tree.links.new(glare.outputs["Image"], out_.inputs[0])
except Exception as e:
    print("NO BLOOM", e)
if still:
    frame = next((int(f.split("=")[1]) for f in flags if f.startswith("--frame=")), per)
    scene.frame_set(frame)
    if "--debug" in flags:
        for fr in (0, per // 2, per):
            scene.frame_set(fr)
            hb = rig.pose.bones["head"]
            print("DEBUG", fr, "spine01", [round(x, 3) for x in rig.pose.bones["spine01"].rotation_quaternion],
                  "head world", [round(x, 3) for x in rig.matrix_world @ hb.head], "rig", [round(x, 3) for x in rig.location],
                  "baked spine01", [round(x, 3) for x in baked[fr][1]["spine01"][1]])
        scene.frame_set(frame)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
else:
    if hasattr(scene.render.image_settings, "media_type"):  # Blender 5+: pick video before the container
        scene.render.image_settings.media_type = "VIDEO"
    scene.render.image_settings.file_format = "FFMPEG"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.constant_rate_factor = "HIGH"
    scene.render.filepath = out
    bpy.ops.render.render(animation=True)
print("RENDERED", out, "frames", total)
