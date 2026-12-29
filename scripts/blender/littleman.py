"""The opening of the Q&A Short (owner 2026-12-29): in Blender's own window, upright (1080x1920), the little man who will answer is put together
from the kingdom's own pieces (export-villager.js): tunic, head, arms, colours, cap, and the legs last. Then he comes alive, the mouse asks for
the rendered view, and the page (scene/qa.js) shows the kingdom round him as he stands.
Every frame is set from its time (nothing is recorded live), drawn by Blender and saved as a picture.
  blender --factory-startup --python scripts/blender/littleman.py -- PLAN.json VILLAGER.json OUT_DIR [t,t,...]
PLAN.json: { shots: [{ id, t0, t1, says }] } as src/howto.js plans them; OUT_DIR gets f00000.png... and cursor.json (where the mouse is).
Things move as a person's hand moves them: a late start, a little too far, back to the place, a pause to look."""
import bpy, ctypes, json, math, os, sys
from ctypes import wintypes
from mathutils import Vector, Euler

args = sys.argv[sys.argv.index('--') + 1:]
PLAN, MAN, OUT = args[:3]
ONLY = [float(x) for x in args[3].split(',')] if len(args) > 3 else None
FPS, W, H = 30, 1080, 1920
os.makedirs(OUT, exist_ok=True)
shot = next(s for s in json.load(open(PLAN))['shots'] if s['id'] == 'ask')
def at(line, k=0.0):
    a, b = shot['says'][line][:2]
    return a + (b - a) * k

pref = bpy.context.preferences
pref.view.show_splash = False
pref.view.ui_scale = 1.2
pref.view.smooth_view = 0
pref.filepaths.temporary_directory = OUT  # (the owner's own quit.blend stays as it is)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)
GREY = (0.62, 0.62, 0.62, 1.0)
paints = []  # (material, when, colour)

p1, p2, p3 = at(1, 0.02), at(1, 0.16), at(1, 0.3)  # the tunic's colour, the skin's, the leather's
WHEN = {'#e0b48f': p2, '#4a3526': p3}
PIECES = {p['name']: p for p in json.load(open(MAN))}
def made(name):
    """One piece of the kingdom's villager, grey until its colours are given."""
    p = PIECES[name]; me = bpy.data.meshes.new(name); me.from_pydata(p['verts'], [], p['faces']); me.update()
    for c in p['colors']:
        m = bpy.data.materials.new(name); m.diffuse_color = GREY; me.materials.append(m); paints.append((m, WHEN.get(c, p1), tuple(min(1, x * 1.8) for x in srgb(c)[:3]) + (1.0,)))  # (as light as the kingdom's sun makes them)
    for f, k in zip(me.polygons, p['mats']): f.material_index = k; f.use_smooth = True
    me.normals_split_custom_set([p['normals'][l.vertex_index] for l in me.loops])
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
DOWN = 0.53  # without legs he sits on the ground

class Thing:
    """keys: [(time, seconds it takes, {loc, rot, scale})], one after the other; between them it stands still."""
    def __init__(s, ob, on, loc, rot=(0, 0, 0), scale=(1, 1, 1)): s.ob, s.on, s.base, s.keys = ob, on, dict(loc=Vector(loc), rot=Vector(rot), scale=Vector(scale)), []
    def go(s, t, d, **to): s.keys.append((t, d, {k: Vector(v) for k, v in to.items()})); return s
    def pose(s, t):
        cur = {k: v.copy() for k, v in s.base.items()}
        for i, (a, d, to) in enumerate(s.keys):
            if t < a: break
            u = min(1, (t - a) / d); e = hand(u)
            for k, v in to.items(): cur[k] = cur[k].lerp(v, e) if u < 1 else v.copy()
            if u < 1: cur['loc'] += tremble(t, i + s.on) * 0.007 * math.sin(math.pi * u)
        return cur
def hand(u):
    if u < 0.72: x = u / 0.72; return 1.045 * (x * x * x * (x * (6 * x - 15) + 10))
    x = (u - 0.72) / 0.28; return 1.045 - 0.045 * x * x * (3 - 2 * x)
def tremble(t, s): return Vector((math.sin(t * 23 + s) + math.sin(t * 13.7 + 2 * s), math.sin(t * 19 + 3 * s), math.sin(t * 17 + s) + math.sin(t * 29 + s))) * 0.5

here = lambda n, dx=0, dy=0, dz=0: tuple(Vector(PIECES[n]['at']) + Vector((dx, dy, dz)))
def bring(n, on, frm, t, d, rot=(0, 0, 0), **kw): return Thing(made(n), on, here(n, *frm), rot=rot, **kw).go(t, d, loc=here(n), rot=(0, 0, 0))
tunic = Thing(made('Tunic'), 0, here('Tunic'), scale=(1.55, 1.55, 0.7)).go(0.05, 0.45, scale=(1, 1, 1))
head = bring('Head', 0.3, (0.85, -0.1, -0.3), 0.42, 0.5)
armR = bring('Arm.R', 0.92, (-0.65, -0.1, -0.2), 1.0, 0.45, rot=(0, 0.9, 0))
armL = bring('Arm.L', 1.45, (-0.6, 0, 0), 1.5, 0.5)
hat = bring('Cap', at(1, -0.05), (0.75, -0.1, 0.45), at(1, 0.02), 0.5, rot=(0, 0.5, 0))
l1 = at(1, 0.5)
legR = bring('Leg.R', l1, (-0.7, -0.3, 0), l1 + 0.06, 0.42)
legL = bring('Leg.L', l1 + 0.55, (-0.18, 0, 0), l1 + 0.6, 0.32)
UPPER, ALL = [tunic, head, armR, armL, hat], [tunic, head, armR, armL, hat, legR, legL]
up0 = l1 - 0.15  # picked up, to put the legs under him
alive = at(2, 0.0)
click = at(2, 0.9)  # the mouse asks for the rendered view: from here on the page shows the kingdom
BUTTON = Vector((1030, 42))

# the view: (time, seconds, look at, distance, turn, height); it ends as the kingdom's camera stands (scene/qa.js)
V = [(0, 0.01, (0, 0, 0.75), 3.4, -62, 13), (0.25, 1.5, (0, 0, 0.8), 3.2, -98, 11), (1.75, 1.3, (0, 0, 0.9), 3.1, -72, 14), (l1 - 0.2, 1.2, (0, 0, 0.85), 3.4, -108, 8), (alive - 0.35, 1.0, (0, 0, 1.0), 3.6, -90, 4)]
def view(t):
    cur = [Vector(V[0][2]), *V[0][3:]]
    for (a, d, look, dist, turn, up) in V:
        if t < a: break
        u = min(1, (t - a) / d); e = u * u * (3 - 2 * u); e = e if u >= 1 else e + 0.014 * math.sin(u * 9) * (1 - u)
        cur = [cur[0].lerp(Vector(look), e), cur[1] + (dist - cur[1]) * e, cur[2] + (turn - cur[2]) * e, cur[3] + (up - cur[3]) * e]
    return cur

u32 = ctypes.windll.user32
u32.SetWindowLongPtrW.argtypes = [wintypes.HWND, ctypes.c_int, ctypes.c_ssize_t]
u32.SetWindowPos.argtypes = [wintypes.HWND, wintypes.HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_uint]
def upright():
    """The window without its frame may be taller than the screen."""
    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def cb(h, l):
        pid = wintypes.DWORD(); u32.GetWindowThreadProcessId(h, ctypes.byref(pid)); c = ctypes.create_unicode_buffer(64); u32.GetClassNameW(h, c, 64)
        if pid.value == os.getpid() and 'GHOST' in c.value and u32.IsWindowVisible(h):
            u32.SetWindowLongPtrW(h, -16, 0x90000000); u32.SetWindowPos(h, 0, 0, 0, W, H, 0x0030)
        return True
    u32.EnumWindows(cb, 0)

frames = [round(t * FPS) for t in ONLY] if ONLY else list(range(math.ceil(click * FPS) + 2))
cursor, seen, st = {}, {}, dict(k=0, stage=0, mouse=Vector((620, 900)))
def area3d():
    w = bpy.context.window_manager.windows[0]
    return w, next(a for a in w.screen.areas if a.type == 'VIEW_3D')
def setup():
    s = area3d()[1].spaces.active
    s.shading.type = 'SOLID'; s.shading.light = 'STUDIO'; s.shading.color_type = 'MATERIAL'; s.shading.show_cavity = True; s.shading.cavity_type = 'BOTH'
    s.shading.show_shadows = True; s.shading.shadow_intensity = 0.4; s.lens = 42; s.clip_end = 200; s.show_region_tool_header = False
    bpy.context.scene.display.light_direction = (-0.45, 0.35, 0.82)
def draw(f):
    from bpy_extras.view3d_utils import location_3d_to_region_2d as flat
    t = f / FPS; w, a = area3d(); s = a.spaces.active; r3 = s.region_3d; region = next(r for r in a.regions if r.type == 'WINDOW')
    look, dist, turn, up = view(t)
    r3.view_perspective = 'PERSP'; r3.view_location = look; r3.view_distance = dist
    r3.view_rotation = Euler((math.radians(90 - up), 0, math.radians(turn + 90)), 'XYZ').to_quaternion()
    for m, when, col in paints: m.diffuse_color = col if t >= when else GREY
    lift = DOWN * (1 - hand(max(0, min(1, (t - up0) / 0.5))))
    # alive: a small hop on the new legs, then a wave
    j = t - alive; hop = 0.13 * math.sin(math.pi * j / 0.32) if 0 < j < 0.32 else 0
    act, best = None, -1
    for th in ALL:
        on = t >= th.on; th.ob.hide_viewport = not on; th.ob.select_set(False) if on else None
        if not on: continue
        p, o = th.pose(t), th.ob; o.location, o.rotation_euler, o.scale = p['loc'], Euler(p['rot']), p['scale']
        if th in UPPER: o.location.z -= lift
        o.location.z += hop
        last = max([th.on] + [k[0] for k in th.keys if k[0] <= t])
        if last > best: best, act = last, th
    if j > 0.4:
        q = hand(min(1, (j - 0.4) / 0.4)); armL.ob.rotation_euler = (0, -(2.6 * q + 0.24 * math.sin((j - 0.8) * 12) * (j > 0.8)), 0)
    if j > 0: act = None
    if act: act.ob.select_set(True); bpy.context.view_layer.objects.active = act.ob
    # the mouse: at the thing in hand; when he moves by himself it backs away
    bpy.context.view_layer.update()
    aim = act.ob.matrix_world.translation if act else Vector((1.0, 0, 0.7))
    p2 = flat(region, r3, aim) if t < alive + 0.3 else None; goal = Vector((region.x + p2.x + 26, H - (region.y + p2.y) + 20)) if p2 else BUTTON.copy()
    if p2: goal += Vector((14 * math.sin(t * 1.3), 10 * math.sin(t * 1.9 + 1)))
    if f == 0 or ONLY: st['mouse'] = goal.copy()
    st['mouse'] += (goal - st['mouse']) * (0.2 if (goal - st['mouse']).length > 60 else 0.32) * (1 if p2 else 1.25)
    cursor[f] = [round(min(W - 40, max(20, st['mouse'].x)), 1), round(min(H - 60, max(30, st['mouse'].y)), 1)]
    seen.update(region=[region.x, H - region.y - region.height, region.width, region.height], tan=1 / r3.window_matrix[1][1], look=list(look), dist=dist, turn=turn, up=up)
    with bpy.context.temp_override(window=w, area=a, region=region):
        bpy.ops.wm.redraw_timer(type='DRAW_WIN_SWAP', iterations=1)
        bpy.ops.screen.screenshot(filepath=os.path.join(OUT, 'f%05d.png' % f), check_existing=False)
def tick():
    st['stage'] += 1
    if st['stage'] == 1: upright(); return 0.8
    if st['stage'] == 2:
        w, a = area3d()
        with bpy.context.temp_override(window=w, area=a): bpy.ops.screen.screen_full_area(use_hide_panels=False)
        return 0.6
    if st['stage'] == 3: setup(); return 0.4
    if st['stage'] == 4: draw(frames[0]); return 0.1  # (the first picture comes before the window has settled)
    for _ in range(12):
        if st['k'] >= len(frames):
            # the window with nothing in it, the fourth button pressed: laid over the kingdom
            w, a = area3d(); s = a.spaces.active
            for th in ALL: th.ob.hide_viewport = True
            for k in ('show_floor', 'show_axis_x', 'show_axis_y', 'show_cursor', 'show_text'): setattr(s.overlay, k, False)
            bpy.context.scene.world = None; s.shading.type = 'WIREFRAME'; s.shading.background_type = 'VIEWPORT'; s.shading.background_color = (0.05, 0.05, 0.05)
            f = os.path.join(OUT, 'empty.png')
            with bpy.context.temp_override(window=w, area=a):
                for _ in range(3): bpy.ops.wm.redraw_timer(type='DRAW_WIN_SWAP', iterations=1)
                bpy.ops.screen.screenshot(filepath=f, check_existing=False)
            img = bpy.data.images.load(f); i = (img.size[0] * (img.size[1] // 2) + img.size[0] // 2) * 4
            grey = ''.join('%02x' % round(c * 255) for c in img.pixels[i:i + 3])
            json.dump(dict(mouse=cursor, view=seen, click=click, alive=alive, grey=grey), open(os.path.join(OUT, 'cursor.json'), 'w')); print('DONE', len(frames), grey); sys.stdout.flush(); os._exit(0)
        draw(frames[st['k']]); st['k'] += 1
    return 0.001
bpy.app.timers.register(tick, first_interval=1.0)
