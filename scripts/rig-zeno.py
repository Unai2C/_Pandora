# Rigs and animates a static Meshy humanoid (Zeno) and exports a GLB with Idle / Walk / Attack / Hit / Die clips.
#   blender -b <model>.blend --python scripts/rig-zeno.py -- <role: soldier|shooter|brute|warlord> <out.glb> [preview_dir|-] [weapons_dir]
# weapons_dir defaults to the model's own folder (the Warlord blend is delivered apart from the weapon blends).
# The Warlord is a piloted mech: it uses its own joint heights, rigid (one bone per vertex) weights and a cockpit that follows
# the chest, plus two telegraphed attacks: Slam (impact at frame 48) and Cast (release at frame 54).
# The Meshy meshes are unrigged single meshes, so the skeleton is placed from body proportions and the skin weights are
# computed by distance to bone segments (each limb only affects its own side). Clip timings are the contract with game code:
# Attack's hit moment is HIT_FRAME (30 fps).
import bpy, sys, math, os, mathutils
import numpy as np
from mathutils import Vector, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:]
ROLE, OUT = argv[0], argv[1]
PREVIEW = argv[2] if len(argv) > 2 and argv[2] != '-' else None
WEAPON_DIR = argv[3] if len(argv) > 3 else None
BOSS = ROLE == 'warlord'
FPS = 30
HIT_FRAME = {'soldier': 12, 'shooter': 12, 'brute': 16, 'warlord': 16}[ROLE]

scene = bpy.context.scene
scene.render.fps = FPS
mesh_obj = [o for o in bpy.data.objects if o.type == 'MESH'][0]
mesh_obj.name = 'Zeno_' + ROLE
me = mesh_obj.data
if BOSS:  # the delivered mech is under 1 m tall: bake it to 2.4 m with its feet on the ground
    zs = [v.co.z for v in me.vertices]
    me.transform(mathutils.Matrix.Scale(2.4 / (max(zs) - min(zs)), 4) @ mathutils.Matrix.Translation((0, 0, -min(zs))))
n = len(me.vertices)
co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
H = co[:, 2].max() - co[:, 2].min(); Z0 = co[:, 2].min(); HW = max(abs(co[:, 0].min()), co[:, 0].max())
# Leg centre: median |x| of the lower body.
low = co[(co[:, 2] > Z0 + .08 * H) & (co[:, 2] < Z0 + .30 * H)]
LEGX = float(np.median(np.abs(low[:, 0])))

def P(x, zf, y=0.0): return Vector((x, y, Z0 + zf * H))
# Joint heights as fractions of the body height, and sideways offsets as fractions of the half width.
J = {'hips': .50, 'knee': .27, 'ankle': .07, 'shoulder': .78, 'elbow': .55, 'wrist': .43, 'hand': .36, 'sx': .58, 'ax': .74, 'hx': .74}
if BOSS:
    J = {'hips': .50, 'knee': .35, 'ankle': .11, 'shoulder': .79, 'elbow': .61, 'wrist': .47, 'hand': .35, 'sx': .66, 'ax': .85, 'hx': .80}
    LEGX = .36 * HW
bones = {}  # name -> (head, tail, parent, radius, side)
def add(name, head, tail, parent, radius, side=0): bones[name] = (head, tail, parent, radius, side)
add('Root', P(0, 0), P(0, .08), None, 0)
add('Hips', P(0, .50), P(0, .58), 'Root', .42 * HW)
add('Spine', P(0, .58), P(0, .68), 'Hips', .40 * HW)
add('Chest', P(0, .68), P(0, .80), 'Spine', .46 * HW)
add('Neck', P(0, .80), P(0, .86), 'Chest', .22 * HW)
add('Head', P(0, .86), P(0, 1.0), 'Neck', .30 * HW)
for s, sg in (('L', 1), ('R', -1)):
    knee = LEGX * (1.2 if BOSS else 1.0); ankle = LEGX * (1.5 if BOSS else 1.0)
    add('UpperArm.' + s, P(sg * J['sx'] * HW, J['shoulder']), P(sg * J['ax'] * HW, J['elbow']), 'Chest', .17 * HW, sg)
    add('LowerArm.' + s, P(sg * J['ax'] * HW, J['elbow']), P(sg * J['hx'] * HW, J['wrist']), 'UpperArm.' + s, .16 * HW, sg)
    add('Hand.' + s, P(sg * J['hx'] * HW, J['wrist']), P(sg * J['hx'] * HW, J['hand']), 'LowerArm.' + s, .17 * HW, sg)
    add('UpperLeg.' + s, P(sg * LEGX, J['hips']), P(sg * knee, J['knee']), 'Hips', .22 * HW, sg)
    add('LowerLeg.' + s, P(sg * knee, J['knee']), P(sg * ankle, J['ankle']), 'UpperLeg.' + s, .20 * HW, sg)
    add('Foot.' + s, P(sg * ankle, J['ankle']), P(sg * ankle, .0, -.22 * H * .5), 'LowerLeg.' + s, .22 * HW, sg)

# ---- armature
arm_data = bpy.data.armatures.new('Armature')
arm = bpy.data.objects.new('Armature', arm_data)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for name, (h, t, parent, r, side) in bones.items():
    b = arm_data.edit_bones.new(name); b.head = h; b.tail = t
    if name.startswith('Foot'): b.roll = 0
for name, (h, t, parent, r, side) in bones.items():
    if parent: arm_data.edit_bones[name].parent = arm_data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')

# ---- weapons: appended from the shared Meshy blends and parented to a hand / forearm bone
V1 = os.path.join(WEAPON_DIR or os.path.dirname(bpy.data.filepath), '')
WEAPONS = {  # role: [(blend name, bone, kind)]
    'soldier': [('Arcblade_Aegis', 'Hand.R', 'axe'), ('Hexlight_Aegis', 'LowerArm.L', 'shield')],
    'shooter': [('Arc_Volt_Rifle', 'Hand.R', 'rifle')],
    'brute': [('Arcane_Thunderforge_Hammer', 'Hand.R', 'hammer')],
    'warlord': [('Arcane_Nexus_Hammer', 'Hand.R', 'maul')]}
KIND = {  # rotation, longest side as a fraction of the character height, grip band along the long axis
    'axe': (mathutils.Euler((math.radians(65), 0, 0)), .62), 'hammer': (mathutils.Euler((math.radians(65), 0, 0)), .66),
    'maul': (mathutils.Euler((math.radians(65), 0, 0)), .55),
    'rifle': (mathutils.Euler((0, math.radians(-90), math.radians(90))), .60), 'shield': (mathutils.Euler((0, 0, math.radians(90))), .50)}
weapon_objs = []
for wname, bone, kind in WEAPONS[ROLE]:
    path = [f for f in os.listdir(V1) if wname in f and f.endswith('.blend')][0]
    with bpy.data.libraries.load(os.path.join(V1, path), link=False) as (src, dst): dst.objects = [o for o in src.objects if o == 'geometry_0']
    w = dst.objects[0]; w.name = 'Weapon_' + wname; scene.collection.objects.link(w)
    if kind == 'maul':               # delivered lying along X with the head at -X: stand it up, head on top
        w.data.transform(mathutils.Matrix.Rotation(math.radians(90), 4, 'Y'))
    wv = np.empty(len(w.data.vertices) * 3); w.data.vertices.foreach_get('co', wv); wv = wv.reshape(-1, 3)
    rot_e, frac = KIND[kind]; ext = wv.max(0) - wv.min(0); f = frac * H / ext.max()
    if kind in ('axe', 'hammer', 'maul'):    # shaft grip: lower quarter of the upright weapon
        band = wv[wv[:, 2] < wv[:, 2].min() + .25 * ext[2]]; grip = band.mean(0)
    elif kind == 'rifle':            # pistol grip: rear 20 % of the barrel axis, lower half
        lo = wv[:, 0].min() + .76 * ext[0]; band = wv[(wv[:, 0] > lo) & (wv[:, 0] < lo + .1 * ext[0]) & (wv[:, 2] < wv[:, 2].min() + .45 * ext[2])]; grip = band.mean(0)
    else: grip = (wv.max(0) + wv.min(0)) / 2
    h, t = bones[bone][0], bones[bone][1]
    target = h + (t - h) * (.45 if bone.startswith('Hand') else .5)
    if kind == 'shield': target = target + Vector((.10 * H * .6, 0, 0))
    w.matrix_world = mathutils.Matrix.Translation(target) @ rot_e.to_matrix().to_4x4() @ mathutils.Matrix.Scale(f, 4) @ mathutils.Matrix.Translation(-Vector(grip))
    weapon_objs.append((w, bone))
for w, bone in weapon_objs:
    bpy.ops.object.select_all(action='DESELECT'); w.select_set(True); arm.select_set(True)
    bpy.context.view_layer.objects.active = arm; arm_data.bones.active = arm_data.bones[bone]
    bpy.ops.object.parent_set(type='BONE', keep_transform=True)

# ---- skin weights: distance to bone segments, each limb restricted to its own side
def seg_dist(p, a, b):
    ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)
names = [k for k in bones if k != 'Root']
W = np.zeros((n, len(names)))
for j, name in enumerate(names):
    h, t, parent, r, side = bones[name]
    d = seg_dist(co, np.array(h), np.array(t))
    w = (r / np.maximum(d, 1e-4)) ** 4
    if side:  # keep each limb to its own side, with a small margin at the body centre line
        w = np.where(co[:, 0] * side > -.03 * HW, w, 0)
        if name.split('.')[0] in ('UpperLeg', 'LowerLeg', 'Foot'): w = np.where(co[:, 2] < Z0 + .55 * H, w, 0)
        if name.split('.')[0] in ('UpperArm', 'LowerArm', 'Hand'): w = np.where(np.abs(co[:, 0]) > .22 * HW, w, w * .05)
    W[:, j] = w
if BOSS:  # hard-surface mech: every vertex follows exactly one bone, so plates move as solid pieces
    ax, z = np.abs(co[:, 0]), (co[:, 2] - Z0) / H
    for j, name in enumerate(names):
        part = name.split('.')[0]
        if part in ('UpperArm', 'LowerArm', 'Hand'): W[:, j] = np.where((ax > .50 * HW) & (z > .30), W[:, j], 0)
        if part in ('UpperLeg', 'LowerLeg', 'Foot'): W[:, j] = np.where(z < .52, W[:, j], 0)
        if part in ('Neck', 'Head'): W[:, j] = 0
    cockpit = (ax < .50 * HW) & (z > .55)
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    W[cockpit] = 0; W[cockpit, names.index('Chest')] = 1
    # Vertices that share a position or an edge form one plate: the whole plate follows its dominant bone, so nothing stretches.
    keys = {}; ids = [keys.setdefault(tuple(np.round(p / 2e-5).astype(int)), len(keys)) for p in co]
    parent = list(range(len(keys)))
    def find(a):
        while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for e in me.edges: parent[find(ids[e.vertices[0]])] = find(ids[e.vertices[1]])
    plates = {}
    for i in range(n): plates.setdefault(find(ids[i]), []).append(i)
    rigid = np.zeros_like(W)
    for members in plates.values(): rigid[members, int(np.argmax(W[members].sum(0)))] = 1
    W = rigid
# keep the 4 strongest influences per vertex
order = np.argsort(-W, axis=1)
mask = np.zeros_like(W, dtype=bool)
for k in range(4): mask[np.arange(n), order[:, k]] = True
W = np.where(mask, W, 0); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
for name in names: mesh_obj.vertex_groups.new(name=name)
vg = {name: mesh_obj.vertex_groups[name] for name in names}
for i in range(n):
    for j, name in enumerate(names):
        if W[i, j] > 0.003: vg[name].add([i], float(W[i, j]), 'REPLACE')
mod = mesh_obj.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
mesh_obj.parent = arm

# ---- animation helpers: rotations are authored about WORLD axes and converted into each bone's rest frame
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='POSE')
pose = arm.pose.bones
for pb in pose: pb.rotation_mode = 'QUATERNION'
AX = {'x': Vector((1, 0, 0)), 'y': Vector((0, 1, 0)), 'z': Vector((0, 0, 1))}
def rest3(name): return arm_data.bones[name].matrix_local.to_3x3()
def rot(name, axis, deg):
    local = rest3(name).inverted() @ AX[axis]
    return Quaternion(local.normalized(), math.radians(deg))
# forward = -Y, so pitching a hanging limb forward is a negative rotation about X.
def fwd(name, deg): return rot(name, 'x', -deg)

class Pose:
    def __init__(self): self.q = {}; self.loc = {}
    def set(self, name, q): self.q[name] = (self.q[name] @ q) if name in self.q else q
    def move(self, name, v): self.loc[name] = v

def new_action(name):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = act
    for pb in pose: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    return act
def key(frame, p):
    for pb in pose:
        pb.rotation_quaternion = p.q.get(pb.name, Quaternion((1, 0, 0, 0)))
        pb.location = p.loc.get(pb.name, Vector((0, 0, 0)))
        pb.keyframe_insert('rotation_quaternion', frame=frame, group=pb.name)
        pb.keyframe_insert('location', frame=frame, group=pb.name)
def clip(name, frames, build, loop=False):
    new_action(name)
    for f in frames: key(f, build(f))
    act = arm.animation_data.action
    return act

S = math.sin
# Idle: 2 s breathing loop.
def idle(f):
    p = Pose(); ph = f / 60 * 2 * math.pi
    p.set('Chest', rot('Chest', 'x', 1.6 * S(ph))); p.set('Head', rot('Head', 'x', -1.0 * S(ph)))
    p.set('UpperArm.L', rot('UpperArm.L', 'y', -2 - 1.0 * S(ph))); p.set('UpperArm.R', rot('UpperArm.R', 'y', 2 + 1.0 * S(ph)))
    p.move('Hips', Vector((0, 0, .012 * S(ph * 2)))); return p
clip('Idle', [0, 15, 30, 45, 60], idle, True)
# Walk: 1 s loop, contralateral arms.
def walk(f):
    p = Pose(); ph = f / 30 * 2 * math.pi
    for s, o in (('L', 0), ('R', math.pi)):
        a = S(ph + o)
        p.set('UpperLeg.' + s, fwd('UpperLeg.' + s, 30 * a))
        p.set('LowerLeg.' + s, fwd('LowerLeg.' + s, -(8 + 30 * max(0, S(ph + o + math.pi / 2)))))
        p.set('UpperArm.' + s, fwd('UpperArm.' + s, -22 * a))
        p.set('LowerArm.' + s, fwd('LowerArm.' + s, 14 + 8 * max(0, -a)))
    p.set('Chest', rot('Chest', 'z', 5 * S(ph))); p.set('Hips', rot('Hips', 'z', -4 * S(ph)))
    p.move('Hips', Vector((0, 0, -.025 * abs(S(ph))))); return p
clip('Walk', [0, 5, 10, 15, 20, 25, 30], walk, True)

def ease(a, b, t): return a + (b - a) * t
def track(keys, f):  # piecewise-linear value over [(frame, value)]
    for (f0, v0), (f1, v1) in zip(keys, keys[1:]):
        if f0 <= f <= f1: return ease(v0, v1, (f - f0) / max(1, f1 - f0))
    return keys[-1][1]
# Attack: role-specific, hit moment at HIT_FRAME.
def attack(f):
    p = Pose()
    if BOSS:                # heavy one-armed hammer swing
        p.set('UpperArm.R', fwd('UpperArm.R', track([(0, 0), (10, -45), (HIT_FRAME, 80), (22, 70), (32, 0)], f)))
        p.set('LowerArm.R', fwd('LowerArm.R', track([(0, 0), (10, 55), (HIT_FRAME, 10), (32, 0)], f)))
        p.set('UpperArm.L', fwd('UpperArm.L', track([(0, 0), (HIT_FRAME, -20), (32, 0)], f)))
        p.set('Chest', fwd('Chest', track([(0, 0), (10, -6), (HIT_FRAME, 16), (22, 12), (32, 0)], f)))
        p.set('Spine', rot('Spine', 'z', track([(0, 0), (10, 16), (HIT_FRAME, -20), (32, 0)], f)))
    elif ROLE == 'soldier':   # one-armed overhead slash
        arm_r = track([(0, 0), (6, -80), (HIT_FRAME, 95), (18, 85), (24, 0)], f)
        lean = track([(0, 0), (6, -6), (HIT_FRAME, 16), (18, 12), (24, 0)], f)
        p.set('UpperArm.R', fwd('UpperArm.R', arm_r)); p.set('LowerArm.R', fwd('LowerArm.R', track([(0, 0), (6, 50), (HIT_FRAME, 10), (24, 0)], f)))
        p.set('UpperArm.L', fwd('UpperArm.L', track([(0, 0), (HIT_FRAME, -25), (24, 0)], f)))
        p.set('Chest', fwd('Chest', lean)); p.set('Spine', rot('Spine', 'z', track([(0, 0), (6, 12), (HIT_FRAME, -18), (24, 0)], f)))
    elif ROLE == 'shooter': # two-handed aim with recoil at HIT_FRAME
        up = track([(0, 0), (8, 85), (HIT_FRAME, 92), (14, 80), (22, 85), (30, 0)], f)
        for s in 'LR': p.set('UpperArm.' + s, fwd('UpperArm.' + s, up)); p.set('LowerArm.' + s, fwd('LowerArm.' + s, 10))
        p.set('Chest', fwd('Chest', track([(0, 0), (HIT_FRAME, -6), (14, 3), (30, 0)], f)))
        p.set('Head', fwd('Head', track([(0, 0), (8, 5), (30, 0)], f)))
    else:                   # brute: two-handed overhead slam
        up = track([(0, 0), (10, 160), (HIT_FRAME, 20), (22, 15), (32, 0)], f)
        for s in 'LR': p.set('UpperArm.' + s, fwd('UpperArm.' + s, up)); p.set('LowerArm.' + s, fwd('LowerArm.' + s, track([(0, 0), (10, 25), (HIT_FRAME, 5), (32, 0)], f)))
        p.set('Chest', fwd('Chest', track([(0, 0), (10, -14), (HIT_FRAME, 28), (22, 22), (32, 0)], f)))
        p.move('Hips', Vector((0, 0, track([(0, 0), (HIT_FRAME, -.12), (22, -.08), (32, 0)], f))))
    return p
clip('Attack', {'soldier': [0, 6, 12, 18, 24], 'shooter': [0, 8, 12, 14, 22, 30], 'brute': [0, 10, 16, 22, 32], 'warlord': [0, 10, 16, 22, 32]}[ROLE], attack)
if BOSS:
    # Slam: both arms rise and hold (the warning), then crash down at frame 48.
    def slam(f):
        p = Pose()
        up = track([(0, 0), (22, 135), (40, 150), (48, 25), (56, 20), (70, 0)], f)
        for s in 'LR':
            p.set('UpperArm.' + s, fwd('UpperArm.' + s, up)); p.set('LowerArm.' + s, fwd('LowerArm.' + s, track([(0, 0), (40, 30), (48, 5), (70, 0)], f)))
            p.set('UpperLeg.' + s, fwd('UpperLeg.' + s, track([(0, 0), (40, 0), (48, 28), (56, 24), (70, 0)], f)))
            p.set('LowerLeg.' + s, fwd('LowerLeg.' + s, track([(0, 0), (40, 0), (48, -50), (56, -44), (70, 0)], f)))
        p.set('Chest', fwd('Chest', track([(0, 0), (40, -16), (48, 28), (56, 24), (70, 0)], f)))
        p.move('Hips', Vector((0, 0, track([(0, 0), (40, .05), (48, -.2), (56, -.17), (70, 0)], f))))
        return p
    clip('Slam', [0, 11, 22, 31, 40, 44, 48, 56, 63, 70], slam)
    # Cast: the left arm aims at the marked ground while the mech charges, and releases at frame 54.
    def cast(f):
        p = Pose()
        p.set('UpperArm.L', fwd('UpperArm.L', track([(0, 0), (18, 85), (46, 100), (54, 55), (66, 50), (76, 0)], f)))
        p.set('LowerArm.L', fwd('LowerArm.L', track([(0, 0), (18, 15), (54, 5), (76, 0)], f)))
        p.set('UpperArm.R', fwd('UpperArm.R', track([(0, 0), (18, -25), (54, -15), (76, 0)], f)))
        p.set('Chest', fwd('Chest', track([(0, 0), (46, -10), (54, 14), (66, 10), (76, 0)], f)))
        p.set('Spine', rot('Spine', 'z', track([(0, 0), (18, -14), (46, -18), (54, 8), (76, 0)], f)))
        return p
    clip('Cast', [0, 9, 18, 32, 46, 50, 54, 66, 76], cast)
# Hit: short flinch.
def hit(f):
    p = Pose(); a = track([(0, 0), (4, 1), (12, 0)], f)
    p.set('Chest', fwd('Chest', -14 * a)); p.set('Head', fwd('Head', -18 * a)); p.set('Hips', fwd('Hips', -5 * a))
    for s in 'LR': p.set('UpperArm.' + s, fwd('UpperArm.' + s, 20 * a))
    return p
clip('Hit', [0, 4, 12], hit)
# Die: knees buckle then fall backwards; the last frame is the resting pose.
def die(f):
    p = Pose()
    k = track([(0, 0), (14, 1), (36, 1)], f); fall = track([(0, 0), (10, 0), (30, 1), (36, 1)], f)
    for s in 'LR':
        p.set('UpperLeg.' + s, fwd('UpperLeg.' + s, 25 * k)); p.set('LowerLeg.' + s, fwd('LowerLeg.' + s, -50 * k))
        p.set('UpperArm.' + s, fwd('UpperArm.' + s, -30 * fall))
    p.set('Root', rot('Root', 'x', -90 * fall)); p.move('Root', Vector((0, 0, .16 * fall)))
    p.move('Hips', Vector((0, 0, -.12 * k))); return p
clip('Die', [0, 10, 20, 30, 36], die)
for pb in pose: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
arm.animation_data.action = bpy.data.actions['Idle']
bpy.ops.object.mode_set(mode='OBJECT')

# ---- textures: 1024 px keeps the file small for mobile
for img in bpy.data.images:
    if img.size[0] > 1024: img.scale(1024, 1024)
# The Meshy colours read dull in the scene: lift them (gamma < 1) and add a little saturation.
LIFT_GAMMA, SATURATION, EMISSION = 0.70, 1.18, 0.1
for img in bpy.data.images:
    if not img.size[0]: continue
    px = np.empty(len(img.pixels), dtype=np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4)
    rgb = np.clip(px[:, :3], 0, 1) ** LIFT_GAMMA
    lum = (rgb @ np.array([.2126, .7152, .0722]))[:, None]
    px[:, :3] = np.clip(lum + (rgb - lum) * SATURATION, 0, 1).astype(np.float32)
    img.pixels.foreach_set(px.ravel()); img.update()

# Emission driven by the colour texture keeps the armour readable in shade without washing it out.
for m in bpy.data.materials:
    if not m.use_nodes: continue
    bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    tex = next((n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE'), None)
    if bsdf and tex:
        m.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = EMISSION

# ---- optional preview renders (frames of each clip)
if PREVIEW:
    import os; os.makedirs(PREVIEW, exist_ok=True)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = H * 1.9
    c = Vector((0, 0, H * .5)); cam.location = c + Vector((H * 1.6, -H * 3, H * .3))
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.engine = 'BLENDER_WORKBENCH'; scene.display.shading.light = 'FLAT'; scene.display.shading.color_type = 'TEXTURE'
    scene.render.resolution_x = scene.render.resolution_y = 384
    for act_name, f in [('Idle', 0), ('Walk', 8), ('Attack', HIT_FRAME), ('Die', 36), ('Hit', 4)] + ([('Slam', 40), ('Cast', 46)] if BOSS else []):
        arm.animation_data.action = bpy.data.actions[act_name]; scene.frame_set(f)
        scene.render.filepath = os.path.join(PREVIEW, f'{ROLE}_{act_name}.png'); bpy.ops.render.render(write_still=True)
    arm.animation_data.action = bpy.data.actions['Idle']; scene.frame_set(0)

# ---- export
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); mesh_obj.select_set(True)
for w, _ in weapon_objs: w.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS',
                          export_image_format='JPEG', export_jpeg_quality=85, export_apply=False)
print('DONE', OUT)
