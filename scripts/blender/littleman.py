"""The opening of the Q&A Short (owner 2026-12-29): the little man who will answer is put together in Blender's own window from the kingdom's
own pieces (export-villager.js), and it must look like a person at work. So nothing is moved from here: this script is the hand. It sends the
window the mouse and the keys of somebody who works (event_simulate), and Blender does the rest: selection, header, axis lines, menus, lists.
The work is filmed at 15 pictures a second and shown faster, as people show it, up to the lines of the voice; then, in real time, the mouse
asks for the rendered view. He stands still in it for a moment; from there the page (scene/qa.js) shows the kingdom round him, and he moves.
  blender --factory-startup --enable-event-simulate --python scripts/blender/littleman.py -- PLAN.json VILLAGER.json OUT_DIR
PLAN.json: { shots: [{ id, t0, t1, says }] } as src/howto.js plans them; OUT_DIR gets f00000.png... and cursor.json (where the mouse is, and
its shape; a screenshot has no mouse in it)."""
import bpy, ctypes, json, math, os, random, shutil, sys
from ctypes import wintypes
from mathutils import Vector, Euler
from bpy_extras.view3d_utils import location_3d_to_region_2d as flat

PLAN, MAN, OUT = sys.argv[sys.argv.index('--') + 1:][:3]
FPS, W, H, DT = 30, 1080, 1920, 1 / 30
os.makedirs(OUT, exist_ok=True)
rnd = random.Random(29)
shot = next(s for s in json.load(open(PLAN))['shots'] if s['id'] == 'ask')
def at(line, k=0.0):
    a, b = shot['says'][line][:2]
    return a + (b - a) * k
legs, alive, click = at(1, 0.42), at(2, 0.0), at(2, 0.6)
SETTLE = 4  # frames he stands in the rendered view before the kingdom is there

pref = bpy.context.preferences
pref.view.show_splash = False; pref.view.ui_scale = 1.25; pref.view.smooth_view = 0
pref.filepaths.temporary_directory = OUT  # (the owner's own quit.blend stays as it is)
for o in list(bpy.data.objects):
    if o.type != 'LIGHT': bpy.data.objects.remove(o)

# ------------------------------------------------ the pieces, as somebody has them ready beside him
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(min(1, 1.8 * (x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4)) for x in c) + (1.0,)  # (as light as the kingdom's sun makes them)
PIECES = {p['name']: p for p in json.load(open(MAN))}
MATS = {}
for name, col in (('hat', '#4a3526'), ('leather', '#4a3526'), ('skin', '#e0b48f'), ('tunic', next(c for c in PIECES['Tunic']['colors'] if c != '#4a3526'))):
    m = bpy.data.materials.new(name); m.diffuse_color = srgb(col); m.use_nodes = True; next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = srgb(col); MATS.setdefault(col if name != 'hat' else 'hat', m)
def mesh(name, bare=False):
    p = PIECES[name]; me = bpy.data.meshes.new(name); me.from_pydata(p['verts'], [], p['faces']); me.update()
    if not bare:
        for c in p['colors']: me.materials.append(MATS[c])
        for f, k in zip(me.polygons, p['mats']): f.material_index = k
    for f in me.polygons: f.use_smooth = True
    me.normals_split_custom_set([p['normals'][l.vertex_index] for l in me.loops])
    return me
def put(name, label, loc, rot=0.0, bare=False):
    o = bpy.data.objects.new(label, mesh(name, bare)); bpy.context.scene.collection.children[0].objects.link(o); o.location = loc; o.rotation_euler = (0, rot, 0); return o
home = lambda n: Vector(PIECES[n]['at'])
tunic = put('Tunic', 'body', home('Tunic'))
head = put('Head', 'Sphere', home('Head') + Vector((0.42, 0, 0.3)))
arm = put('Arm.R', 'arm', (1.06, 0, 0.62), math.radians(90))
hat = put('Cap', 'Cone', (0.72, 0, 0.16), bare=True)
leg = put('Leg.R', 'leg', (-0.68, 0, 0.72))
for o in (tunic, arm, hat, leg): o.select_set(False)
head.select_set(True); bpy.context.view_layer.objects.active = head

# ------------------------------------------------ the window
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
def win(): return bpy.context.window_manager.windows[0]
def view3d():
    a = next(a for a in win().screen.areas if a.type == 'VIEW_3D')
    return a, next(r for r in a.regions if r.type == 'WINDOW'), a.spaces.active.region_3d
def spot(v):
    """Where a point of the world is in the window (pixels from the lower left corner, as events count them)."""
    a, r, r3 = view3d(); p = flat(r, r3, Vector(v)); return Vector((r.x + p.x, r.y + p.y))
END = dict(look=(0, 0, 1.0), dist=3.6, turn=-90, up=4)
def look(dist, up, persp):
    r3 = view3d()[2]; r3.view_location = END['look']; r3.view_distance = dist
    r3.view_rotation = Euler((math.radians(90 - up), 0, 0), 'XYZ').to_quaternion(); r3.view_perspective = 'PERSP' if persp else 'ORTHO'
def setup():
    a, r, r3 = view3d(); s = a.spaces.active
    s.shading.type = 'SOLID'; s.shading.light = 'STUDIO'; s.shading.color_type = 'MATERIAL'; s.shading.show_cavity = True; s.shading.cavity_type = 'BOTH'
    s.shading.show_shadows = True; s.shading.shadow_intensity = 0.4; s.lens = 42; s.clip_end = 200
    bpy.context.scene.display.light_direction = (-0.45, 0.35, 0.82)
    next(a for a in win().screen.areas if a.type == 'PROPERTIES').spaces.active.context = 'MATERIAL'
    look(2.5, 0, False)

# ------------------------------------------------ the hand
hand = dict(p=Vector((560, 1180)), kind='arrow')
def ev(t, v='PRESS', **k): win().event_simulate(type=t, value=v, x=round(hand['p'].x), y=round(hand['p'].y), **k)
def wait(s):
    """Nobody's hand is quite still."""
    for _ in range(max(1, round(s * rnd.uniform(0.8, 1.25) / DT))):
        if rnd.random() < 0.12: hand['p'] += Vector((rnd.uniform(-1.5, 1.5), rnd.uniform(-1.5, 1.5))); ev('MOUSEMOVE', 'NOTHING')
        yield
def tap(t, uni='', hold=0.06, kind=None, **k):
    keys = ['LEFT_' + m.upper() for m in k]  # (Ctrl, Alt and Shift go down before and up after, or the hints below stay theirs)
    for m in keys: ev(m, 'PRESS', **k)
    ev(t, 'PRESS', **({'unicode': uni} if uni else {}), **k); yield
    if kind: hand['kind'] = kind
    yield from wait(hold); ev(t, 'RELEASE', **k); yield
    for m in keys: ev(m, 'RELEASE')
    if keys: ev('MOUSEMOVE', 'NOTHING'); yield
def press(kind='arrow'): yield from tap('LEFTMOUSE', hold=0.07); hand['kind'] = kind
def to(goal, size=34, off=1.5, slow=1.0):
    """The mouse to `goal`: a quick bent stroke that stops short or goes past it, a look, a small correction."""
    a = hand['p'].copy(); goal = Vector(goal) + Vector((rnd.gauss(0, off), rnd.gauss(0, off))); d = goal - a; D = d.length
    if D < 1: return
    side = Vector((-d.y, d.x)).normalized() * D * rnd.uniform(0.03, 0.1) * rnd.choice((1, 1, -1))
    first = a + d * (1 if D < 60 else rnd.choice((rnd.uniform(0.9, 0.97), rnd.uniform(1.02, 1.06)))) + Vector((rnd.gauss(0, 1), rnd.gauss(0, 1))) * min(9, D * 0.03)
    n = max(3, round((0.1 + 0.12 * math.log2(D / size + 1)) * slow * rnd.uniform(0.85, 1.2) / DT)); peak = rnd.uniform(0.75, 1.0)
    for i in range(1, n + 1):
        u = (i / n) ** peak; e = u * u * u * (u * (6 * u - 15) + 10)
        hand['p'] = a.lerp(first, e) + side * 4 * e * (1 - e) * 0.6 + Vector((rnd.gauss(0, 0.7), rnd.gauss(0, 0.7))) * (1 - e); ev('MOUSEMOVE', 'NOTHING'); yield
    if D >= 60:
        yield from wait(rnd.uniform(0.03, 0.1)); b = hand['p'].copy(); n = max(2, round((goal - b).length / 5))
        for i in range(1, min(n, 7) + 1): u = i / min(n, 7); hand['p'] = b.lerp(goal, u * (2 - u)); ev('MOUSEMOVE', 'NOTHING'); yield
def grab(o, dest, miss=(0, 0), axis=None, exact=True):
    """G, the mouse, a click: the piece goes as far as the mouse does."""
    yield from tap('G', 'g', kind='move'); yield
    if axis: yield from wait(0.08); yield from tap(axis, axis.lower())
    dest = Vector(dest); here = spot(o.matrix_world.translation); there = spot(dest + Vector((miss[0], 0, miss[1]))); start = hand['p'].copy()
    go = there - here
    if axis: go.y += rnd.uniform(8, 22)
    yield from to(start + go, off=0.6, slow=1.25); yield from wait(0.12); yield from press()
    if exact: o.location = dest
    yield
def pick(p): yield from to(spot(p), off=5); yield from wait(0.06); yield from press(); yield
LIST = (955, H - 582)  # the button that opens the list of materials
def work():
    # he has the head in his hand when the picture begins
    yield from grab(head, home('Head')); yield from wait(0.15)
    # the hat: a little beside the head, look, once more
    yield from pick((0.74, 0, 0.24)); yield from grab(hat, home('Cap'), miss=(0.055, 0.05), exact=False); yield from wait(0.25)
    yield from grab(hat, home('Cap')); yield from wait(0.1)
    # its colour, from the list
    yield from to(LIST, off=3); yield from wait(0.08); yield from press(); yield from wait(0.3)
    yield from to((LIST[0] - 130, LIST[1] - 38), off=3); yield from wait(0.15); yield from press(); yield from wait(0.15)
    # the arm: a quarter turn, to the shoulder, and its brother on the other side
    yield from pick((0.72, 0, 0.62)); yield from tap('R', 'r', kind='none'); yield from tap('NINE', '9'); yield from tap('ZERO', '0'); yield from wait(0.1); yield from tap('RET'); hand['kind'] = 'arrow'; yield from wait(0.35)
    # (the wrong way up: again)
    yield from tap('R', 'r', kind='none'); yield from tap('ONE', '1'); yield from tap('EIGHT', '8'); yield from tap('ZERO', '0'); yield from wait(0.12); yield from tap('RET'); hand['kind'] = 'arrow'; arm.rotation_euler = (0, 0, 0); yield
    yield from grab(arm, home('Arm.R')); yield from wait(0.12)
    yield from twin(arm, 'Arm.L'); yield from wait(0.2)
    # round him, to see
    yield from turn([(95, 14), (70, -12), (-38, 9)]); yield from tap('NUMPAD_1'); look(2.5, 0, False); yield from wait(0.7)
    yield 'legs'
    yield from pick((-0.68, 0, 0.4)); yield from grab(leg, home('Leg.R')); yield from wait(0.1); yield from twin(leg, 'Leg.L'); yield from wait(0.15)
    # the whole window for him
    yield from to(spot((0.75, 0, 0.9)), off=12); yield from tap('SPACE', ' ', ctrl=True); yield; yield
    yield from tap('A', alt=True); yield from wait(0.1)
    for _ in range(2): yield from tap('WHEELDOWNMOUSE', hold=0.03); yield from wait(0.05)
    # a little from above: his own stroke ends at END's view (0.4 degrees a pixel), so that nothing jumps after it
    ev('MIDDLEMOUSE', 'PRESS'); hand['kind'] = 'move'; yield; a = hand['p'].copy(); a = Vector((round(a.x), round(a.y)))
    for x, y in ((1, -2), (3, -5), (4, -9), (3, -12), (1, -14), (0, -13), (0, -12)): hand['p'] = a + Vector((x, y)); ev('MOUSEMOVE', 'NOTHING'); yield
    ev('MIDDLEMOUSE', 'RELEASE'); hand['kind'] = 'arrow'; yield
    r3 = view3d()[2]; e = r3.view_rotation.to_euler(); print('VIEW up', 90 - math.degrees(e.x), 'turn', math.degrees(e.z), 'dist', r3.view_distance, r3.view_perspective); look(END['dist'], END['up'], True); yield
def twin(o, name):
    yield from tap('D', 'D', shift=True, kind='move'); yield from tap('X', 'x'); yield
    new = bpy.context.view_layer.objects.active; start = hand['p'].copy(); go = spot(home(name)) - spot(new.matrix_world.translation)
    yield from to(start + go + Vector((0, rnd.uniform(-20, 20))), off=0.6, slow=1.2); yield from wait(0.1); yield from press(); new.location = home(name); new.data = mesh(name); yield
def turn(strokes):
    ev('MIDDLEMOUSE', 'PRESS'); hand['kind'] = 'move'; yield
    for x, y in strokes: yield from to(hand['p'] + Vector((x, y)), off=1, slow=1.3)
    ev('MIDDLEMOUSE', 'RELEASE'); hand['kind'] = 'arrow'; yield

# ------------------------------------------------ the film
film, marks = [], {}  # film: [(picture, mouse, shape)], one for every second step
def picture(path):
    a, r, r3 = view3d()
    with bpy.context.temp_override(window=win(), area=a, region=r):
        bpy.ops.wm.redraw_timer(type='DRAW_WIN_SWAP', iterations=1); bpy.ops.screen.screenshot(filepath=path, check_existing=False)
def mouse(): return [round(min(W - 2, max(2, hand['p'].x)), 1), round(min(H - 2, max(2, H - hand['p'].y)), 1)]
def shown(f):
    """Which picture of the work stands in the video's frame f: as fast as the voice asks."""
    t = f / FPS; a, b = (0, marks['legs']) if t < legs else (marks['legs'], len(film)); u = t / legs if t < legs else (t - legs) / (alive - 0.05 - legs)
    return min(b - 1, a + int(u * (b - a)))
hands, step, st = work(), 0, dict(stage=0, f=0)
def finish():
    a, r, r3 = view3d(); s = a.spaces.active
    seen = dict(region=[r.x, H - r.y - r.height, r.width, r.height], tan=1 / r3.window_matrix[1][1], look=list(r3.view_location), dist=r3.view_distance, turn=END['turn'], up=END['up'])
    # the rendered view he asked for, with nothing in it: laid over the kingdom
    f = os.path.join(OUT, 'empty.png'); picture(f)
    img = bpy.data.images.load(f); i = (img.size[0] * int(img.size[1] * 0.8) + int(img.size[0] * 0.3)) * 4
    grey = ''.join('%02x' % round(c * 255) for c in img.pixels[i:i + 3])
    json.dump(dict(mouse=cursor, view=seen, press=click, click=click + SETTLE / FPS, alive=click + SETTLE / FPS, grey=grey, speed=[marks['legs'] / 15 / legs, (len(film) - marks['legs']) / 15 / (alive - legs)]), open(os.path.join(OUT, 'cursor.json'), 'w'))
    print('DONE', len(film), 'pictures,', st['f'], 'frames,', grey); sys.stdout.flush(); os._exit(0)
cursor = {}
def last():
    """From the last piece to the click, in real time: he looks, throws the mouse up to the buttons, misses, corrects, presses."""
    n = round((click - alive) * FPS); a, goal = hand['p'].copy(), Vector((1032, H - 48)); miss = goal + Vector((-26, -31)); d = miss - a; side = Vector((-d.y, d.x)).normalized() * -58
    # a throw that dies too soon, and a second one before the first is over
    v = [48, 105, 131, 118, 79, 52, 66, 97, 84, 61, 27, 12]; v = [x * rnd.uniform(0.85, 1.15) for x in v]; throw = len(v)
    go = [a + d * e + side * 4 * e * (1 - e) for e in (sum(v[:i + 1]) / sum(v) for i in range(throw))]
    fix = [miss + Vector((1, -2)), miss + Vector((15, 12)), miss + Vector((21, 27)), goal + Vector((-1, 2)), goal]
    p, i = a.copy(), 0
    for k in range(n):
        j = k - (n - throw - len(fix) - 5)
        if j < 0 or j >= throw + len(fix):  # nobody's hand is quite still
            p = (p if j < 0 else p) + (Vector((rnd.choice((-1, 0, 1)), rnd.choice((-1, 0, 1)))) if rnd.random() < 0.13 else Vector((0, 0)))
            if k == n - throw - len(fix) - 6: go = [g + (p - a) * (1 - (q + 1) / throw) for q, g in enumerate(go)]
        else: p = (go[j] + Vector((rnd.gauss(0, 1.2), rnd.gauss(0, 1.2))) if j < throw else fix[j - throw]).copy()
        hand['p'] = p; ev('MOUSEMOVE', 'NOTHING'); yield
    while True: yield
def tick():
    global step
    st['stage'] += 1; n = st['stage']
    if n == 1: upright(); return 0.8
    if n == 2: setup(); return 0.4
    if n == 3: picture(os.path.join(OUT, 'warm.png')); ev('MOUSEMOVE', 'NOTHING'); ev('NUMPAD_1'); ev('NUMPAD_1', 'RELEASE'); return 0.3  # (the first picture comes before the window has settled)
    if st['f'] == 0:
        try:
            got = next(hands)
            if got: marks[got] = len(film)
            step += 1
            if step % 2 == 0:
                p = os.path.join(OUT, 'w%05d.png' % len(film)); picture(p); film.append((p, mouse(), hand['kind']))
            return 0.0
        except StopIteration:
            while st['f'] / FPS < alive - 0.03:
                p, m, k = film[shown(st['f'])]; shutil.copyfile(p, os.path.join(OUT, 'f%05d.png' % st['f'])); cursor[st['f']] = m + [k]; st['f'] += 1
            for p, *_ in film:
                if not os.environ.get('KEEP'): os.remove(p)
            st['last'] = last(); return 0.0
    t = st['f'] / FPS
    if t < click:
        next(st['last']); picture(os.path.join(OUT, 'f%05d.png' % st['f'])); cursor[st['f']] = mouse() + [hand['kind']]; st['f'] += 1
        return 0.0
    # the click. Blender works out its first rendered pictures as long as it needs; in the film the finished one stands for a moment
    st['end'] = e = st.get('end', 0) + 1; still = os.path.join(OUT, 'still.png'); s = view3d()[0].spaces.active
    if e == 1: ev('LEFTMOUSE', 'PRESS'); return 0.1
    if e == 2: ev('LEFTMOUSE', 'RELEASE'); return 0.2
    if e in (3, 4): hand['p'] = Vector((900 - 20 * e, 900)); ev('MOUSEMOVE', 'NOTHING'); return 0.2  # (the button's hint closes as it does under a real click)
    if e < 12: picture(still); return 0.5
    if e == 12:
        at_, drift = cursor[st['f'] - 1], Vector((0, 0))
        for k in range(45):  # the film ends with him in the rendered view; the hand comes down from the button when the kingdom is there
            if k < SETTLE + 2: shutil.copyfile(still, os.path.join(OUT, 'f%05d.png' % (st['f'] + k)))
            u = max(0, min(1, (k - 7) / 13)); drift = Vector((-64, 88)) * u * u * (3 - 2 * u) + Vector((-14, 0)) * math.sin(math.pi * u)
            cursor[st['f'] + k] = [round(at_[0] + drift.x, 1), round(at_[1] + drift.y, 1), 'arrow']
        s.overlay.show_floor = s.overlay.show_axis_x = s.overlay.show_axis_y = s.overlay.show_cursor = False
        for o in bpy.data.objects: o.hide_viewport = True
        for n in bpy.context.scene.world.node_tree.nodes:
            if n.type == 'BACKGROUND': n.inputs[0].default_value = (0.2, 0.2, 0.2, 1)
        return 0.3
    if e < 16: picture(os.path.join(OUT, 'empty.png')); return 0.3
    finish()
    return 0.0
def safe():
    try: return tick()
    except Exception:
        import traceback; traceback.print_exc(); sys.stdout.flush(); sys.stderr.flush(); os._exit(3)
bpy.app.timers.register(safe, first_interval=1.0)
