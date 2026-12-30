import math
import os

OUT_DIR = r"C:\Users\LE HONG ANH\.gemini\antigravity\scratch\nha-cap-4-3d"
DXF_PATH = os.path.join(OUT_DIR, "so-do-bo-tri-tong-the.dxf")
HTML_PATH = os.path.join(OUT_DIR, "ho-so-mat-bang-thong-so.html")

# Exact origin shift matching Drawing1.dwg (mm)
CX0 = 8.914625
CZ0 = 7.22491
HOUSE_CENTER = (0.7866, -0.7073)
HOUSE_ROT_Y = math.atan2(-0.792427, -0.609967)  # -127.586 deg


def three_to_cad(x, z):
    """Three.js meters (x, z) -> AutoCAD Drawing1.dwg millimeters (X, Y)."""
    return ((x + CX0) * 1000.0, (CZ0 - z) * 1000.0)


def house_local_to_three(lx, lz):
    c = math.cos(HOUSE_ROT_Y)
    s = math.sin(HOUSE_ROT_Y)
    wx = HOUSE_CENTER[0] + lx * c + lz * s
    wz = HOUSE_CENTER[1] - lx * s + lz * c
    return (wx, wz)


def house_local_to_cad(lx, lz):
    return three_to_cad(*house_local_to_three(lx, lz))


def rect_three_to_cad(x1, z1, x2, z2):
    return [
        three_to_cad(x1, z1),
        three_to_cad(x2, z1),
        three_to_cad(x2, z2),
        three_to_cad(x1, z2),
    ]


def catmull_rom(pts, segs=12):
    out = []
    n = len(pts)
    for i in range(n - 1):
        p0 = pts[max(0, i - 1)]
        p1 = pts[i]
        p2 = pts[i + 1]
        p3 = pts[min(n - 1, i + 2)]
        for s in range(segs):
            t = s / segs
            t2 = t * t
            t3 = t2 * t
            x = 0.5 * (
                (2 * p1[0])
                + (-p0[0] + p2[0]) * t
                + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
                + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
            )
            y = 0.5 * (
                (2 * p1[1])
                + (-p0[1] + p2[1]) * t
                + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
            )
            out.append((x, y))
    out.append(pts[-1])
    return out


# ==============================================================================
# COLLECT EXACT GEOMETRY IN AUTOCAD MILLIMETERS
# ==============================================================================
yard_pts = rect_three_to_cad(-7.5212, -9.7382, 7.5212, 9.7382)
gate_x1, gate_x2, gate_z = -6.7667, -3.0600, -9.7382
gate_pL = rect_three_to_cad(gate_x1 - 0.22, gate_z - 0.22, gate_x1 + 0.22, gate_z + 0.22)
gate_pR = rect_three_to_cad(gate_x2 - 0.22, gate_z - 0.22, gate_x2 + 0.22, gate_z + 0.22)
gate_leaf_L = rect_three_to_cad(gate_x1 + 0.22, gate_z - 0.04, (gate_x1 + gate_x2) / 2 - 0.02, gate_z + 0.04)
gate_leaf_R = rect_three_to_cad((gate_x1 + gate_x2) / 2 + 0.02, gate_z - 0.04, gate_x2 - 0.22, gate_z + 0.04)

# Main house (5000 x 10000 mm, exact Drawing1.dwg orientation)
house_pts = [
    house_local_to_cad( 2.50,  5.00),
    house_local_to_cad(-2.50,  5.00),
    house_local_to_cad(-2.50, -5.00),
    house_local_to_cad( 2.50, -5.00),
]
porch_deck = [
    house_local_to_cad(-2.45, 5.00),
    house_local_to_cad( 2.45, 5.00),
    house_local_to_cad( 2.45, 6.40),
    house_local_to_cad(-2.45, 6.40),
]
porch_step2 = [
    house_local_to_cad(-2.45, 5.00),
    house_local_to_cad( 2.75, 5.00),
    house_local_to_cad( 2.75, 6.70),
    house_local_to_cad(-2.45, 6.70),
]
porch_step1 = [
    house_local_to_cad(-2.45, 5.00),
    house_local_to_cad( 3.05, 5.00),
    house_local_to_cad( 3.05, 7.00),
    house_local_to_cad(-2.45, 7.00),
]
main_door_line = (
    house_local_to_cad(-1.52, 5.00),
    house_local_to_cad( 1.52, 5.00),
)
side_win_line = (
    house_local_to_cad(2.50, 0.75),
    house_local_to_cad(2.50, 3.15),
)
side_door_line = (
    house_local_to_cad(2.50, -4.05),
    house_local_to_cad(2.50, -2.75),
)
side_steps = [
    house_local_to_cad(2.50, -4.20),
    house_local_to_cad(2.90, -4.20),
    house_local_to_cad(2.90, -2.50),
    house_local_to_cad(2.50, -2.50),
]
side_steps_outer = [
    house_local_to_cad(2.50, -4.35),
    house_local_to_cad(3.22, -4.35),
    house_local_to_cad(3.22, -2.35),
    house_local_to_cad(2.50, -2.35),
]
# Suggested interior partition walls
int_part1 = (house_local_to_cad(-2.35, -0.35), house_local_to_cad(2.35, -0.35))
int_part2 = (house_local_to_cad(0.35, -0.35), house_local_to_cad(0.35, -4.85))

# Carport (6200 x 5000 mm)
cp_pts = rect_three_to_cad(1.10, -9.55, 7.30, -4.55)
cp_cols = [
    rect_three_to_cad(1.28 - 0.07, -9.37 - 0.07, 1.28 + 0.07, -9.37 + 0.07),
    rect_three_to_cad(7.12 - 0.07, -9.37 - 0.07, 7.12 + 0.07, -9.37 + 0.07),
    rect_three_to_cad(1.28 - 0.07, -4.73 - 0.07, 1.28 + 0.07, -4.73 + 0.07),
    rect_three_to_cad(7.12 - 0.07, -4.73 - 0.07, 7.12 + 0.07, -4.73 + 0.07),
]
# Ford Ranger Raptor (5360 x 2030 mm body) centered at (4.35, -7.85)
raptor_pts = rect_three_to_cad(4.35 - 2.68, -7.85 - 1.015, 4.35 + 2.68, -7.85 + 1.015)
raptor_bed = rect_three_to_cad(4.35 - 2.58, -7.85 - 0.92, 4.35 - 1.08, -7.85 + 0.92)
raptor_cab = rect_three_to_cad(4.35 - 1.00, -7.85 - 0.90, 4.35 + 0.92, -7.85 + 0.90)
# 2 motorbikes (1850 x 680 mm)
bike1_pts = rect_three_to_cad(5.65 - 0.925, -5.85 - 0.34, 5.65 + 0.925, -5.85 + 0.34)
bike2_pts = rect_three_to_cad(5.65 - 0.925, -5.05 - 0.34, 5.65 + 0.925, -5.05 + 0.34)

# Raptor drive-in curve (Three.js -> CAD mm)
drive_ctrl = [
    three_to_cad(-4.91, -12.60),
    three_to_cad(-4.91, -9.80),
    three_to_cad(-4.25, -8.52),
    three_to_cad(-2.15, -7.95),
    three_to_cad( 0.40, -7.85),
    three_to_cad( 1.45, -7.85),
]
drive_pts = catmull_rom(drive_ctrl, segs=12)

# Relaxation Zone (SW corner)
deck_pts = rect_three_to_cad(-6.70, 4.95, -0.90, 9.15)
pergola_pts = rect_three_to_cad(-6.50, 5.35, -2.50, 8.75)
pond_outer = rect_three_to_cad(-0.85, 5.45, 1.55, 8.85)
pond_water = rect_three_to_cad(-0.67, 5.63, 1.37, 8.67)
sofa_main = rect_three_to_cad(-6.02, 7.64, -3.48, 8.46)
sofa_side = rect_three_to_cad(-6.33, 6.16, -5.51, 7.64)
coffee_tbl = rect_three_to_cad(-4.92, 6.41, -3.78, 7.09)
chair1 = rect_three_to_cad(-2.00, 5.77, -1.36, 6.39)
chair2 = rect_three_to_cad(-2.00, 7.61, -1.36, 8.23)
planter_pts = rect_three_to_cad(-7.15, 5.55, -6.77, 8.55)
step_stones = [
    rect_three_to_cad(1.25 - 0.31, 3.85 - 0.22, 1.25 + 0.31, 3.85 + 0.22),
    rect_three_to_cad(0.15 - 0.31, 4.35 - 0.22, 0.15 + 0.31, 4.35 + 0.22),
    rect_three_to_cad(-0.95 - 0.31, 4.75 - 0.22, -0.95 + 0.31, 4.75 + 0.22),
]

# Key North road strip
road_pts = rect_three_to_cad(-9.50, -16.44, 9.50, -10.24)

# ==============================================================================
# 1. GENERATE AUTOCAD DXF R12 (AC1009) — 1:1 mm EXACT DRAWING1.DWG COORDINATES
# ==============================================================================
def write_dxf():
    layers = [
        ("0", 7, "CONTINUOUS"),
        ("01_KHUON_VIEN", 7, "CONTINUOUS"),
        ("02_CONG_LON", 30, "CONTINUOUS"),
        ("03_NHA_CHINH", 4, "CONTINUOUS"),
        ("04_MAI_CHE_XE", 6, "CONTINUOUS"),
        ("05_THU_GIAN", 3, "CONTINUOUS"),
        ("06_KICH_THUOC", 2, "CONTINUOUS"),
    ]
    out = []

    def p(k, v):
        out.append(str(k))
        out.append(str(v))

    # HEADER
    p(0, "SECTION"); p(2, "HEADER")
    p(9, "$ACADVER"); p(1, "AC1009")
    p(9, "$EXTMIN"); p(10, -2000.0); p(20, -4500.0); p(30, 0.0)
    p(9, "$EXTMAX"); p(10, 19500.0); p(20, 21500.0); p(30, 0.0)
    p(0, "ENDSEC")

    # TABLES
    p(0, "SECTION"); p(2, "TABLES")
    # LTYPE
    p(0, "TABLE"); p(2, "LTYPE"); p(70, 2)
    p(0, "LTYPE"); p(2, "CONTINUOUS"); p(70, 64); p(3, "Solid line"); p(72, 65); p(73, 0); p(40, 0.0)
    p(0, "LTYPE"); p(2, "DASHED"); p(70, 64); p(3, "Dashed __ __"); p(72, 65); p(73, 2); p(40, 650.0); p(49, 420.0); p(49, -230.0)
    p(0, "ENDTAB")
    # LAYER
    p(0, "TABLE"); p(2, "LAYER"); p(70, len(layers))
    for name, color, ltype in layers:
        p(0, "LAYER"); p(2, name); p(70, 0); p(62, color); p(6, ltype)
    p(0, "ENDTAB")
    p(0, "ENDSEC")

    # ENTITIES
    p(0, "SECTION"); p(2, "ENTITIES")

    def add_line(x1, y1, x2, y2, layer, ltype=None):
        p(0, "LINE"); p(8, layer)
        if ltype:
            p(6, ltype)
        p(10, f"{x1:.1f}"); p(20, f"{y1:.1f}"); p(30, 0.0)
        p(11, f"{x2:.1f}"); p(21, f"{y2:.1f}"); p(31, 0.0)

    def add_poly(pts, layer, closed=True, ltype=None):
        n = len(pts)
        for i in range(n if closed else n - 1):
            a = pts[i]
            b = pts[(i + 1) % n]
            add_line(a[0], a[1], b[0], b[1], layer, ltype)

    def add_text(x, y, text, height, layer, rot=0.0, center=True):
        p(0, "TEXT"); p(8, layer)
        p(10, f"{x:.1f}"); p(20, f"{y:.1f}"); p(30, 0.0)
        p(40, f"{height:.1f}")
        p(1, text)
        p(50, f"{rot:.2f}")
        if center:
            p(72, 1); p(73, 2)
            p(11, f"{x:.1f}"); p(21, f"{y:.1f}"); p(31, 0.0)

    def add_dim(p1, p2, text, offset=0.0, height=240.0):
        dx = p2[0] - p1[0]
        dy = p2[1] - p1[1]
        length = math.hypot(dx, dy)
        if length < 1e-3:
            return
        ux, uy = dx / length, dy / length
        nx, ny = -uy, ux
        a = (p1[0] + nx * offset, p1[1] + ny * offset)
        b = (p2[0] + nx * offset, p2[1] + ny * offset)
        # Extension lines
        if abs(offset) > 1:
            add_line(p1[0], p1[1], a[0] + nx * 160 * (1 if offset > 0 else -1), a[1] + ny * 160 * (1 if offset > 0 else -1), "06_KICH_THUOC")
            add_line(p2[0], p2[1], b[0] + nx * 160 * (1 if offset > 0 else -1), b[1] + ny * 160 * (1 if offset > 0 else -1), "06_KICH_THUOC")
        add_line(a[0], a[1], b[0], b[1], "06_KICH_THUOC")
        # 45-degree tick marks
        tk = 160.0
        for pt in (a, b):
            add_line(pt[0] - (ux + nx) * tk * 0.7, pt[1] - (uy + ny) * tk * 0.7,
                     pt[0] + (ux + nx) * tk * 0.7, pt[1] + (uy + ny) * tk * 0.7, "06_KICH_THUOC")
        mid = ((a[0] + b[0]) / 2 + nx * 240, (a[1] + b[1]) / 2 + ny * 240)
        rot = math.degrees(math.atan2(dy, dx))
        if rot > 90:
            rot -= 180
        elif rot < -90:
            rot += 180
        add_text(mid[0], mid[1], text, height, "06_KICH_THUOC", rot=rot)

    # Layer 01: Khuôn viên & North road
    add_poly(yard_pts, "01_KHUON_VIEN")
    add_poly(road_pts, "01_KHUON_VIEN", ltype="DASHED")
    add_text(8915, 19800, "DUONG BAC (NORTH ROAD)", 280, "01_KHUON_VIEN")

    # Layer 02: Cổng lớn
    add_poly(gate_pL, "02_CONG_LON")
    add_poly(gate_pR, "02_CONG_LON")
    add_poly(gate_leaf_L, "02_CONG_LON")
    add_poly(gate_leaf_R, "02_CONG_LON")
    gc = three_to_cad((gate_x1 + gate_x2) / 2, gate_z)
    add_text(gc[0], gc[1] + 950, "CONG LON 3707 (LOT LONG 3267)", 240, "02_CONG_LON")

    # Layer 03: Nhà chính + hiên trước + cửa
    add_poly(house_pts, "03_NHA_CHINH")
    add_poly(porch_deck, "03_NHA_CHINH")
    add_poly(porch_step2, "03_NHA_CHINH")
    add_poly(porch_step1, "03_NHA_CHINH")
    add_line(*main_door_line[0], *main_door_line[1], "03_NHA_CHINH")
    add_line(*side_win_line[0], *side_win_line[1], "03_NHA_CHINH")
    add_line(*side_door_line[0], *side_door_line[1], "03_NHA_CHINH")
    add_poly(side_steps, "03_NHA_CHINH")
    add_poly(side_steps_outer, "03_NHA_CHINH")
    add_line(*int_part1[0], *int_part1[1], "03_NHA_CHINH", ltype="DASHED")
    add_line(*int_part2[0], *int_part2[1], "03_NHA_CHINH", ltype="DASHED")
    hc = house_local_to_cad(0, 0)
    add_text(hc[0], hc[1], "NHA CHINH 5000 x 10000 x H5100", 260, "03_NHA_CHINH")
    fp = house_local_to_cad(0, 5.75)
    add_text(fp[0], fp[1], "HIEN 2000 | CUA CHINH 3040x2380", 200, "03_NHA_CHINH")

    # Layer 04: Mái che Raptor & xe máy + lộ trình
    add_poly(cp_pts, "04_MAI_CHE_XE")
    for col in cp_cols:
        add_poly(col, "04_MAI_CHE_XE")
    add_poly(raptor_pts, "04_MAI_CHE_XE")
    add_poly(raptor_bed, "04_MAI_CHE_XE")
    add_poly(raptor_cab, "04_MAI_CHE_XE")
    add_poly(bike1_pts, "04_MAI_CHE_XE")
    add_poly(bike2_pts, "04_MAI_CHE_XE")
    add_poly(drive_pts, "04_MAI_CHE_XE", closed=False, ltype="DASHED")
    cp_c = three_to_cad(4.20, -7.05)
    add_text(cp_c[0], cp_c[1] + 2800, "MAI CHE XE 6200 x 5000 (H3100-2750)", 210, "04_MAI_CHE_XE")
    rp_c = three_to_cad(4.35, -7.85)
    add_text(rp_c[0], rp_c[1], "RAPTOR 5360x2030", 180, "04_MAI_CHE_XE")
    b_c = three_to_cad(5.65, -5.45)
    add_text(b_c[0], b_c[1], "2 XE MAY", 150, "04_MAI_CHE_XE")

    # Layer 05: Không gian thư giãn & hồ cá koi
    add_poly(deck_pts, "05_THU_GIAN")
    add_poly(pergola_pts, "05_THU_GIAN", ltype="DASHED")
    add_poly(pond_outer, "05_THU_GIAN")
    add_poly(pond_water, "05_THU_GIAN")
    add_poly(sofa_main, "05_THU_GIAN")
    add_poly(sofa_side, "05_THU_GIAN")
    add_poly(coffee_tbl, "05_THU_GIAN")
    add_poly(chair1, "05_THU_GIAN")
    add_poly(chair2, "05_THU_GIAN")
    add_poly(planter_pts, "05_THU_GIAN")
    for st in step_stones:
        add_poly(st, "05_THU_GIAN")
    lg_c = three_to_cad(-4.50, 7.05)
    add_text(lg_c[0], lg_c[1], "PERGOLA 4000x3400", 190, "05_THU_GIAN")
    pd_c = three_to_cad(0.35, 7.15)
    add_text(pd_c[0], pd_c[1], "HO CA 2400x3400", 170, "05_THU_GIAN")

    # Layer 06: Key dimensions (mm)
    add_dim(yard_pts[3], yard_pts[2], "15042", offset=-900)  # South width
    add_dim(yard_pts[1], yard_pts[2], "19476", offset=900)   # East depth
    add_dim(house_pts[1], house_pts[0], "5000", offset=-650) # House front width
    add_dim(house_pts[1], house_pts[2], "10000", offset=650) # House length
    p_b = house_local_to_cad(-2.50, 5.00)
    p_north = (p_b[0], yard_pts[0][1])
    add_dim(p_b, p_north, "4000", offset=550)                # North setback
    add_dim(cp_pts[3], cp_pts[2], "6200", offset=-450)       # Carport width
    add_dim(cp_pts[0], cp_pts[3], "5000", offset=-550)       # Carport depth
    add_dim(deck_pts[0], deck_pts[1], "5800", offset=450)    # Deck width
    add_dim(deck_pts[0], deck_pts[3], "4200", offset=-480)   # Deck depth
    add_dim(three_to_cad(gate_x1, gate_z), three_to_cad(gate_x2, gate_z), "3707", offset=550)

    # North Arrow
    na_x, na_y = 18000.0, 15500.0
    add_line(na_x, na_y - 1200, na_x, na_y + 1200, "06_KICH_THUOC")
    add_line(na_x, na_y + 1200, na_x - 320, na_y + 520, "06_KICH_THUOC")
    add_line(na_x, na_y + 1200, na_x + 320, na_y + 520, "06_KICH_THUOC")
    add_text(na_x, na_y + 1650, "N (BAC)", 280, "06_KICH_THUOC")

    # Title block text
    add_text(8915, -3500, "HO SO BO TRI TONG THE - NHA CAP 4 (5.0x10.0x5.1m) - DON VI: mm", 320, "06_KICH_THUOC")

    p(0, "ENDSEC")
    p(0, "EOF")

    with open(DXF_PATH, "w", encoding="ascii", errors="replace") as f:
        f.write("\n".join(out) + "\n")
    print(f"Wrote DXF: {DXF_PATH} ({os.path.getsize(DXF_PATH)} bytes)")


# ==============================================================================
# 2. GENERATE PRINTABLE A4/A3 HTML SPEC SHEET WITH EXACT 2D SVG MASTER PLAN
# ==============================================================================
def svg_pts(pts, sy_top=19500.0):
    """Map CAD (X, Y) mm to SVG (x, y) where North (high Y_cad) is at the top."""
    return " ".join(f"{x:.1f},{(sy_top - y):.1f}" for x, y in pts)


def svg_pt(pt, sy_top=19500.0):
    return (pt[0], sy_top - pt[1])


def write_html():
    # SVG coordinates: CAD X in [-1600, 19600], svg_y = 19500 - CAD_Y => [-1000, 23200]
    drive_svg = " ".join(f"{x:.1f},{(19500.0 - y):.1f}" for x, y in drive_pts)
    gc = svg_pt(three_to_cad((gate_x1 + gate_x2) / 2, gate_z))
    hc = svg_pt(house_local_to_cad(0, 0))
    fc = svg_pt(house_local_to_cad(0, 5.7))
    cpc = svg_pt(three_to_cad(4.20, -7.05))
    rpc = svg_pt(three_to_cad(4.35, -7.85))
    bkc = svg_pt(three_to_cad(5.65, -5.45))
    lgc = svg_pt(three_to_cad(-4.50, 7.05))
    pdc = svg_pt(three_to_cad(0.35, 7.15))
    nb_p = svg_pt(house_local_to_cad(-2.50, 5.00))
    north_y_svg = 19500.0 - yard_pts[0][1]
    hs_front_a = svg_pt(house_pts[0])
    hs_front_b = svg_pt(house_pts[1])
    hs_back_c = svg_pt(house_pts[2])
    yd_nw = svg_pt(yard_pts[0])
    yd_ne = svg_pt(yard_pts[1])
    yd_se = svg_pt(yard_pts[2])
    yd_sw = svg_pt(yard_pts[3])
    cp_nw = svg_pt(cp_pts[0])
    cp_ne = svg_pt(cp_pts[1])
    cp_se = svg_pt(cp_pts[2])
    cp_sw = svg_pt(cp_pts[3])
    dk_nw = svg_pt(deck_pts[0])
    dk_ne = svg_pt(deck_pts[1])
    dk_sw = svg_pt(deck_pts[3])

    step_polys = "\n".join(
        f'<polygon points="{svg_pts(st)}" fill="#64748b" stroke="#334155" stroke-width="30"/>'
        for st in step_stones
    )
    col_polys = "\n".join(
        f'<polygon points="{svg_pts(c)}" fill="#1e293b"/>'
        for c in cp_cols
    )

    html = f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Hồ sơ Mặt bằng &amp; Thông số Kỹ thuật — Nhà cấp 4 (5.0×10.0×5.1m)</title>
  <style>
    :root {{
      --ink: #0f172a;
      --muted: #475569;
      --line: #cbd5e1;
      --accent: #0284c7;
      --bg: #f1f5f9;
    }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      color: var(--ink);
      background: var(--bg);
      padding: 20px;
      line-height: 1.45;
    }}
    .toolbar {{
      max-width: 1080px;
      margin: 0 auto 14px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
    }}
    .toolbar .actions {{ display: flex; gap: 10px; flex-wrap: wrap; }}
    .btn {{
      appearance: none;
      border: 1px solid #94a3b8;
      background: #fff;
      color: var(--ink);
      font-weight: 600;
      font-size: 13px;
      padding: 8px 14px;
      border-radius: 8px;
      cursor: pointer;
      text-decoration: none;
    }}
    .btn-primary {{
      background: #0284c7;
      color: #fff;
      border-color: #0284c7;
    }}
    .btn:hover {{ opacity: 0.92; }}
    .sheet {{
      max-width: 1080px;
      margin: 0 auto;
      background: #fff;
      padding: 26px 30px;
      border-radius: 12px;
      box-shadow: 0 8px 30px rgba(15,23,42,0.08);
    }}
    header {{
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid var(--ink);
      padding-bottom: 12px;
      margin-bottom: 18px;
      gap: 16px;
    }}
    header h1 {{ font-size: 20px; letter-spacing: 0.2px; }}
    header p {{ font-size: 12.5px; color: var(--muted); margin-top: 3px; }}
    .meta-box {{
      text-align: right;
      font-size: 12px;
      color: var(--muted);
      line-height: 1.55;
      flex-shrink: 0;
    }}
    .meta-box div {{ white-space: nowrap; }}
    .meta-box strong {{ color: var(--ink); }}
    .plan-wrap {{
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 10px;
      background: #fafbfc;
      margin-bottom: 18px;
    }}
    .plan-wrap svg {{
      width: 100%;
      height: auto;
      display: block;
    }}
    .legend {{
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      font-size: 12px;
      color: var(--muted);
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed var(--line);
    }}
    .legend span {{ display: inline-flex; align-items: center; gap: 6px; }}
    .swatch {{ width: 13px; height: 13px; border-radius: 3px; display: inline-block; border: 1px solid rgba(15,23,42,0.25); }}
    h2 {{
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--accent);
      margin: 18px 0 8px;
      border-left: 4px solid var(--accent);
      padding-left: 9px;
    }}
    table {{
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
      margin-bottom: 8px;
    }}
    th, td {{
      border: 1px solid var(--line);
      padding: 7px 10px;
      text-align: left;
      vertical-align: top;
    }}
    th {{
      background: #e2e8f0;
      font-weight: 700;
      color: var(--ink);
    }}
    td.num {{ text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }}
    tr.total td {{ background: #f1f5f9; font-weight: 700; }}
    .note {{
      font-size: 12px;
      color: var(--muted);
      background: #f8fafc;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 10px 14px;
      margin-top: 12px;
    }}
    .note ul {{ padding-left: 18px; margin-top: 4px; }}
    .grid-2 {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }}
    @media (max-width: 780px) {{
      .grid-2 {{ grid-template-columns: 1fr; }}
      header {{ flex-direction: column; }}
      .meta-box {{ text-align: left; }}
    }}
    @media print {{
      body {{ background: #fff; padding: 0; }}
      .toolbar {{ display: none; }}
      .sheet {{ box-shadow: none; padding: 10px 14px; max-width: 100%; }}
      h2 {{ break-after: avoid; }}
      table, .plan-wrap {{ break-inside: avoid; }}
    }}
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>Hồ sơ kỹ thuật sơ bộ</strong> — đồng bộ tọa độ 1:1 với <code>Drawing1.dwg</code></div>
    <div class="actions">
      <button class="btn btn-primary" onclick="window.print()">In / Lưu PDF</button>
      <a class="btn" href="./so-do-bo-tri-tong-the.dxf" download="so-do-bo-tri-tong-the.dxf">Tải file CAD (.DXF)</a>
      <a class="btn" href="./index.html">Mở lại mô hình 3D</a>
    </div>
  </div>

  <div class="sheet">
    <header>
      <div>
        <h1>SƠ ĐỒ BỐ TRÍ TỔNG THỂ &amp; BẢNG THÔNG SỐ KỸ THUẬT</h1>
        <p>Công trình: Nhà cấp 4 hiện đại (5.00 × 10.00 × 5.10 m) — Sân bê tông trắng — Mái che Ford Ranger Raptor — Góc thư giãn &amp; hồ cá koi</p>
      </div>
      <div class="meta-box">
        <div>Nguồn tọa độ: <strong>Drawing1.dwg</strong> (mm)</div>
        <div>Khuôn viên: <strong>15.04 m × 19.48 m</strong> (~293 m²)</div>
        <div>Đơn vị bản vẽ: <strong>mm / m</strong> • Hướng Bắc lên trên</div>
      </div>
    </header>

    <div class="plan-wrap">
      <svg viewBox="-1200 -400 20800 25300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sơ đồ bố trí tổng thể 2D tỷ lệ chuẩn CAD">
        <defs>
          <marker id="arrowAmber" markerWidth="10" markerHeight="10" refX="7" refY="3.5" orient="auto">
            <polygon points="0 0, 8 3.5, 0 7" fill="#d97706"/>
          </marker>
        </defs>

        <!-- North Road -->
        <polygon points="{svg_pts(road_pts)}" fill="#e2e8f0" stroke="#94a3b8" stroke-width="35" stroke-dasharray="220 140"/>
        <text x="8915" y="1050" text-anchor="middle" font-size="360" font-weight="700" fill="#475569">ĐƯỜNG BẮC (LỐI VÀO CHÍNH)</text>

        <!-- Compound white concrete yard -->
        <polygon points="{svg_pts(yard_pts)}" fill="#f8fafc" stroke="#0f172a" stroke-width="110"/>

        <!-- Main Gate -->
        <polygon points="{svg_pts(gate_pL)}" fill="#ea580c" stroke="#7c2d12" stroke-width="35"/>
        <polygon points="{svg_pts(gate_pR)}" fill="#ea580c" stroke="#7c2d12" stroke-width="35"/>
        <polygon points="{svg_pts(gate_leaf_L)}" fill="#334155"/>
        <polygon points="{svg_pts(gate_leaf_R)}" fill="#334155"/>

        <!-- Carport & Raptor -->
        <polygon points="{svg_pts(cp_pts)}" fill="#ede9fe" fill-opacity="0.78" stroke="#6d28d9" stroke-width="65"/>
        {col_polys}
        <polygon points="{svg_pts(raptor_pts)}" fill="#1e293b" stroke="#0f172a" stroke-width="40"/>
        <polygon points="{svg_pts(raptor_bed)}" fill="#334155" stroke="#64748b" stroke-width="25"/>
        <polygon points="{svg_pts(raptor_cab)}" fill="#0f172a" stroke="#94a3b8" stroke-width="25"/>
        <text x="{rpc[0]:.1f}" y="{rpc[1]+95:.1f}" text-anchor="middle" font-size="270" font-weight="700" fill="#f8fafc">RAPTOR 5.36×2.03m</text>
        <polygon points="{svg_pts(bike1_pts)}" fill="#b91c1c"/>
        <polygon points="{svg_pts(bike2_pts)}" fill="#1d4ed8"/>
        <text x="{bkc[0]:.1f}" y="{bkc[1]+1080:.1f}" text-anchor="middle" font-size="240" font-weight="700" fill="#4c1d95" paint-order="stroke" stroke="#ede9fe" stroke-width="90">2 XE MÁY</text>
        <text x="{cpc[0]:.1f}" y="{cp_nw[1]+520:.1f}" text-anchor="middle" font-size="300" font-weight="700" fill="#5b21b6">MÁI CHE XE 6.20 × 5.00 m</text>

        <!-- Raptor drive-in curve -->
        <polyline points="{drive_svg}" fill="none" stroke="#d97706" stroke-width="95" stroke-dasharray="360 220" marker-end="url(#arrowAmber)"/>
        <text x="7200" y="3920" text-anchor="middle" font-size="265" font-weight="700" fill="#b45309" paint-order="stroke" stroke="#f8fafc" stroke-width="110">Lộ trình Raptor vào chuồng</text>
        <text x="{gc[0]:.1f}" y="{gc[1]-680:.1f}" text-anchor="middle" font-size="320" font-weight="700" fill="#c2410c" paint-order="stroke" stroke="#e2e8f0" stroke-width="150">CỔNG LỚN: 3.71 m (lọt lòng 3.27 m)</text>

        <!-- Main House (5.00 x 10.00 m) -->
        <polygon points="{svg_pts(porch_step1)}" fill="#cbd5e1" stroke="#334155" stroke-width="35"/>
        <polygon points="{svg_pts(porch_step2)}" fill="#94a3b8" stroke="#334155" stroke-width="30"/>
        <polygon points="{svg_pts(porch_deck)}" fill="#64748b" stroke="#0f172a" stroke-width="40"/>
        <polygon points="{svg_pts(side_steps_outer)}" fill="#cbd5e1" stroke="#334155" stroke-width="30"/>
        <polygon points="{svg_pts(side_steps)}" fill="#94a3b8" stroke="#334155" stroke-width="30"/>
        <polygon points="{svg_pts(house_pts)}" fill="#e0f2fe" stroke="#0369a1" stroke-width="80"/>
        <line x1="{svg_pt(int_part1[0])[0]:.1f}" y1="{svg_pt(int_part1[0])[1]:.1f}" x2="{svg_pt(int_part1[1])[0]:.1f}" y2="{svg_pt(int_part1[1])[1]:.1f}" stroke="#0284c7" stroke-width="45" stroke-dasharray="180 120"/>
        <line x1="{svg_pt(int_part2[0])[0]:.1f}" y1="{svg_pt(int_part2[0])[1]:.1f}" x2="{svg_pt(int_part2[1])[0]:.1f}" y2="{svg_pt(int_part2[1])[1]:.1f}" stroke="#0284c7" stroke-width="45" stroke-dasharray="180 120"/>
        <line x1="{svg_pt(main_door_line[0])[0]:.1f}" y1="{svg_pt(main_door_line[0])[1]:.1f}" x2="{svg_pt(main_door_line[1])[0]:.1f}" y2="{svg_pt(main_door_line[1])[1]:.1f}" stroke="#dc2626" stroke-width="115"/>
        <line x1="{svg_pt(side_win_line[0])[0]:.1f}" y1="{svg_pt(side_win_line[0])[1]:.1f}" x2="{svg_pt(side_win_line[1])[0]:.1f}" y2="{svg_pt(side_win_line[1])[1]:.1f}" stroke="#0284c7" stroke-width="105"/>
        <line x1="{svg_pt(side_door_line[0])[0]:.1f}" y1="{svg_pt(side_door_line[0])[1]:.1f}" x2="{svg_pt(side_door_line[1])[0]:.1f}" y2="{svg_pt(side_door_line[1])[1]:.1f}" stroke="#dc2626" stroke-width="105"/>
        <text x="{hc[0]:.1f}" y="{hc[1]-80:.1f}" text-anchor="middle" font-size="370" font-weight="700" fill="#0c4a6e" paint-order="stroke" stroke="#e0f2fe" stroke-width="170">NHÀ CHÍNH</text>
        <text x="{hc[0]:.1f}" y="{hc[1]+380:.1f}" text-anchor="middle" font-size="320" font-weight="700" fill="#0369a1" paint-order="stroke" stroke="#e0f2fe" stroke-width="170">5.00 × 10.00 × H5.10 m</text>
        <text x="{fc[0]-1050:.1f}" y="{fc[1]+420:.1f}" text-anchor="middle" font-size="235" font-weight="700" fill="#0f172a" paint-order="stroke" stroke="#f8fafc" stroke-width="130">HIÊN 2.00 m | CỬA 3.04×2.38m</text>

        <!-- Relaxation Zone & Koi Pond -->
        <polygon points="{svg_pts(deck_pts)}" fill="#d6b28f" stroke="#78350f" stroke-width="55"/>
        <polygon points="{svg_pts(pergola_pts)}" fill="none" stroke="#1e293b" stroke-width="55" stroke-dasharray="220 120"/>
        <polygon points="{svg_pts(sofa_main)}" fill="#f8fafc" stroke="#334155" stroke-width="35"/>
        <polygon points="{svg_pts(sofa_side)}" fill="#f8fafc" stroke="#334155" stroke-width="35"/>
        <polygon points="{svg_pts(coffee_tbl)}" fill="#92400e" stroke="#451a03" stroke-width="25"/>
        <polygon points="{svg_pts(chair1)}" fill="#f8fafc" stroke="#334155" stroke-width="30"/>
        <polygon points="{svg_pts(chair2)}" fill="#f8fafc" stroke="#334155" stroke-width="30"/>
        <polygon points="{svg_pts(planter_pts)}" fill="#166534"/>
        {step_polys}
        <polygon points="{svg_pts(pond_outer)}" fill="#475569" stroke="#0f172a" stroke-width="40"/>
        <polygon points="{svg_pts(pond_water)}" fill="#38bdf8" fill-opacity="0.72" stroke="#0284c7" stroke-width="30"/>
        <text x="{lgc[0]:.1f}" y="{lgc[1]-1000:.1f}" text-anchor="middle" font-size="255" font-weight="700" fill="#0f172a" paint-order="stroke" stroke="#d6b28f" stroke-width="140">PERGOLA 4.00×3.40m</text>
        <text x="{lgc[0]+820:.1f}" y="{dk_nw[1]-260:.1f}" text-anchor="middle" font-size="245" font-weight="700" fill="#451a03" paint-order="stroke" stroke="#f8fafc" stroke-width="120">SÀN GỖ 5.80×4.20m</text>
        <text x="{pdc[0]:.1f}" y="{pdc[1]-80:.1f}" text-anchor="middle" font-size="240" font-weight="700" fill="#0c4a6e" paint-order="stroke" stroke="#bae6fd" stroke-width="100">HỒ CÁ</text>
        <text x="{pdc[0]:.1f}" y="{pdc[1]+260:.1f}" text-anchor="middle" font-size="230" font-weight="700" fill="#0c4a6e" paint-order="stroke" stroke="#bae6fd" stroke-width="100">2.40×3.40m</text>

        <!-- Key Dimension Lines -->
        <!-- Yard South Width -->
        <line x1="{yd_sw[0]:.1f}" y1="{yd_sw[1]+850:.1f}" x2="{yd_se[0]:.1f}" y2="{yd_se[1]+850:.1f}" stroke="#0f172a" stroke-width="45"/>
        <line x1="{yd_sw[0]:.1f}" y1="{yd_sw[1]:.1f}" x2="{yd_sw[0]:.1f}" y2="{yd_sw[1]+1050:.1f}" stroke="#64748b" stroke-width="30"/>
        <line x1="{yd_se[0]:.1f}" y1="{yd_se[1]:.1f}" x2="{yd_se[0]:.1f}" y2="{yd_se[1]+1050:.1f}" stroke="#64748b" stroke-width="30"/>
        <text x="{(yd_sw[0]+yd_se[0])/2:.1f}" y="{yd_sw[1]+1380:.1f}" text-anchor="middle" font-size="380" font-weight="700" fill="#0f172a">15.04 m (15 042 mm)</text>

        <!-- Yard East Depth -->
        <line x1="{yd_ne[0]+850:.1f}" y1="{yd_ne[1]:.1f}" x2="{yd_se[0]+850:.1f}" y2="{yd_se[1]:.1f}" stroke="#0f172a" stroke-width="45"/>
        <line x1="{yd_ne[0]:.1f}" y1="{yd_ne[1]:.1f}" x2="{yd_ne[0]+1050:.1f}" y2="{yd_ne[1]:.1f}" stroke="#64748b" stroke-width="30"/>
        <line x1="{yd_se[0]:.1f}" y1="{yd_se[1]:.1f}" x2="{yd_se[0]+1050:.1f}" y2="{yd_se[1]:.1f}" stroke="#64748b" stroke-width="30"/>
        <text x="{yd_ne[0]+1350:.1f}" y="{(yd_ne[1]+yd_se[1])/2:.1f}" text-anchor="middle" font-size="380" font-weight="700" fill="#0f172a" transform="rotate(90 {yd_ne[0]+1350:.1f} {(yd_ne[1]+yd_se[1])/2:.1f})">19.48 m (19 476 mm)</text>

        <!-- North Setback 4.00m -->
        <line x1="{nb_p[0]+400:.1f}" y1="{north_y_svg:.1f}" x2="{nb_p[0]+400:.1f}" y2="{nb_p[1]:.1f}" stroke="#0284c7" stroke-width="50"/>
        <text x="{nb_p[0]+820:.1f}" y="{(north_y_svg+nb_p[1])/2+120:.1f}" font-size="330" font-weight="700" fill="#0284c7" paint-order="stroke" stroke="#f8fafc" stroke-width="110">4.00 m</text>

        <!-- House front 5.00m & side 10.00m -->
        <line x1="{hs_front_a[0]:.1f}" y1="{hs_front_a[1]:.1f}" x2="{hs_front_b[0]:.1f}" y2="{hs_front_b[1]:.1f}" stroke="#0f172a" stroke-width="40"/>
        <text x="{(hs_front_a[0]+hs_front_b[0])/2-550:.1f}" y="{(hs_front_a[1]+hs_front_b[1])/2-520:.1f}" text-anchor="middle" font-size="320" font-weight="700" fill="#0369a1" paint-order="stroke" stroke="#f8fafc" stroke-width="120">5.00 m</text>
        <text x="{(hs_front_b[0]+hs_back_c[0])/2+500:.1f}" y="{(hs_front_b[1]+hs_back_c[1])/2-480:.1f}" text-anchor="middle" font-size="320" font-weight="700" fill="#0369a1" paint-order="stroke" stroke="#f8fafc" stroke-width="120">10.00 m</text>

        <!-- Scale Bar (5 m, cleanly below 15.04 m dimension line) -->
        <g transform="translate(1500, 24050)">
          <line x1="0" y1="0" x2="5000" y2="0" stroke="#0f172a" stroke-width="60"/>
          <rect x="0" y="-140" width="2000" height="140" fill="#0f172a"/>
          <rect x="2000" y="-140" width="3000" height="140" fill="#fff" stroke="#0f172a" stroke-width="40"/>
          <text x="0" y="380" font-size="280" fill="#334155">0</text>
          <text x="2000" y="380" text-anchor="middle" font-size="280" fill="#334155">2 m</text>
          <text x="5000" y="380" text-anchor="end" font-size="280" fill="#334155">5 m</text>
        </g>

        <!-- North Compass -->
        <g transform="translate(18100, 2900)">
          <circle cx="0" cy="0" r="820" fill="#fff" stroke="#0f172a" stroke-width="50"/>
          <polygon points="0,-640 260,120 0,-60 -260,120" fill="#ea580c"/>
          <polygon points="0,640 260,120 0,300 -260,120" fill="#94a3b8"/>
          <text x="0" y="-920" text-anchor="middle" font-size="360" font-weight="700" fill="#0f172a">BẮC</text>
        </g>
      </svg>
      <div class="legend">
        <span><i class="swatch" style="background:#e0f2fe;border-color:#0369a1"></i> Nhà chính (5×10×5.1m)</span>
        <span><i class="swatch" style="background:#ea580c"></i> Cổng lớn (3.71m)</span>
        <span><i class="swatch" style="background:#ede9fe;border-color:#6d28d9"></i> Mái che Raptor (6.2×5.0m)</span>
        <span><i class="swatch" style="background:#d6b28f;border-color:#78350f"></i> Sàn gỗ &amp; Pergola</span>
        <span><i class="swatch" style="background:#38bdf8;border-color:#0284c7"></i> Hồ cá tiểu cảnh</span>
        <span><i class="swatch" style="background:#dc2626"></i> Vị trí cửa đi chính/phụ</span>
      </div>
    </div>

    <h2>1. Bảng thống kê kích thước &amp; diện tích các hạng mục</h2>
    <table>
      <thead>
        <tr>
          <th style="width:24%">Hạng mục</th>
          <th style="width:23%">Kích thước (m / mm)</th>
          <th style="width:12%;text-align:right">Diện tích</th>
          <th>Ghi chú kỹ thuật &amp; vị trí</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Khuôn viên đất</strong></td>
          <td>15.04 × 19.48 m<br><small>(15 042 × 19 476 mm)</small></td>
          <td class="num">293.0 m²</td>
          <td>Đúng nguyên bản <code>Drawing1.dwg</code>; sân đổ bê tông trắng dày 10–12 cm có lưới thép chịu tải Raptor.</td>
        </tr>
        <tr>
          <td><strong>Tường rào bao quanh</strong></td>
          <td>Chu vi trừ cổng: ~65.3 m dài</td>
          <td class="num">Cao 1.80 m</td>
          <td>Chân xây gạch 0.90 m + khung sắt hộp đứng 0.90 m, trụ cách ~3.2 m.</td>
        </tr>
        <tr>
          <td><strong>Cổng chính (cổng lớn)</strong></td>
          <td>Phủ bì <strong>3.71 m</strong> (3 707 mm)<br>Lọt lòng <strong>3.27 m</strong></td>
          <td class="num">H<sub>cánh</sub> 1.96 m</td>
          <td>Trụ 440×440 mm, lọt lòng dưới dầm 2.23 m. Khuyến nghị làm <strong>cổng trượt ngang</strong> hoặc mở rộng lên 3.8–4.0 m để Raptor ôm cua thoải mái.</td>
        </tr>
        <tr>
          <td><strong>Nhà chính</strong></td>
          <td><strong>5.00 × 10.00 m</strong><br>Cao mái <strong>5.10 m → 3.55 m</strong></td>
          <td class="num">50.0 m²</td>
          <td>Xoay chéo -127.59° theo CAD; góc trước-trái cách tường Bắc đúng <strong>4.00 m</strong>. Mái lệch lợp tôn sóng xám đậm, vươn diềm 0.48 m.</td>
        </tr>
        <tr>
          <td><strong>Hiên trước &amp; 3 bậc</strong></td>
          <td>Rộng 4.90 m × vươn <strong>2.00 m</strong></td>
          <td class="num">~7.0 m²</td>
          <td>Nền cao +0.45 m, 3 bậc granite ôm góc; đã thu gọn từ 2.40 m để nới rộng góc cua cho xe Raptor.</td>
        </tr>
        <tr>
          <td><strong>Cửa chính (mặt tiền)</strong></td>
          <td><strong>3.04 × 2.38 m</strong> (ảnh mẫu)<br><small>Ô CAD 35F: 1.57 × 1.25 m</small></td>
          <td class="num">7.24 m²</td>
          <td>Cửa nhôm kính 4 cánh lùa ở giữa mặt tiền 5.00 m; hai bên còn mỗi bên 0.98 m lam sóng xám đậm.</td>
        </tr>
        <tr>
          <td><strong>Cửa sổ &amp; cửa hông (Tây-Nam)</strong></td>
          <td>Sổ 3 cánh: <strong>2.40 × 1.50 m</strong><br>Cửa phụ 2 cánh: <strong>1.30 × 2.15 m</strong></td>
          <td class="num">6.40 m²</td>
          <td>Hướng nhìn thẳng ra góc thư giãn &amp; hồ cá tiểu cảnh; có 2 bậc granite phía cửa phụ.</td>
        </tr>
        <tr>
          <td><strong>Mái che Raptor &amp; xe máy</strong></td>
          <td><strong>6.20 × 5.00 m</strong><br>Cao <strong>3.10 m → 2.75 m</strong></td>
          <td class="num">31.0 m²</td>
          <td>Góc Đông-Bắc; khẩu độ vào 4.70 m. Đủ chứa <strong>Ford Ranger Raptor (5.36×2.21×1.93 m)</strong> + 2 xe máy.</td>
        </tr>
        <tr>
          <td><strong>Sàn gỗ &amp; Pergola</strong></td>
          <td>Sàn: <strong>5.80 × 4.20 m</strong><br>Pergola: <strong>4.00 × 3.40 m</strong> (H 2.75 m)</td>
          <td class="num">24.4 m²</td>
          <td>Góc Tây-Nam; gỗ nhựa ngoài trời, 13 thanh lam gỗ, 2 đèn thả, sofa chữ L + bàn trà + 2 ghế đơn.</td>
        </tr>
        <tr>
          <td><strong>Hồ cá tiểu cảnh</strong></td>
          <td><strong>2.40 × 3.40 m</strong> (H thành 0.32 m)</td>
          <td class="num">8.2 m²</td>
          <td>Thành granite xám, mực nước sâu 0.25 m, nối đá bước dạo về phía cửa hông nhà chính.</td>
        </tr>
      </tbody>
    </table>

    <h2>2. Bảng dự trù vật tư tạm thời (khối lượng sơ bộ)</h2>
    <table>
          <thead>
            <tr>
              <th style="width:28%">Hạng mục / Vật tư chính</th>
              <th style="width:21%">Quy cách đề xuất</th>
              <th style="width:18%;text-align:right">Khối lượng</th>
              <th>Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colspan="4" style="background:#f8fafc;font-weight:700;color:#0369a1">A. Nhà chính (5.0 × 10.0 × H5.1 m + hiên trước ~7 m²) — Phương án lắp ghép</td>
            </tr>
            <tr><td>Thép hộp khung chính, kèo, xà gồ</td><td>100×100, 50×100, 40×80 mạ kẽm</td><td class="num">1.3 – 1.6 tấn</td><td>Cột, dầm mái, khung hiên</td></tr>
            <tr><td>Tấm panel cách nhiệt / Cemboard</td><td>Dày 50–75 mm / 12–16 mm</td><td class="num">~130 m²</td><td>Vách bao &amp; vách ngăn</td></tr>
            <tr><td>Tấm ốp ngang trắng ngoài trời</td><td>Xi măng giả gỗ / Smartwood</td><td class="num">~88 m²</td><td>Phủ chính mặt ngoài</td></tr>
            <tr><td>Tấm ốp lam sóng xám đậm</td><td>Nhựa WPC / thép sơn tĩnh điện</td><td class="num">~32 m²</td><td>Điểm nhấn mặt tiền &amp; cửa</td></tr>
            <tr><td>Tấm ốp chân tường xám đậm</td><td>Nhựa/Cemboard rãnh ngang</td><td class="num">~24 m²</td><td>Cao 0.73 m quanh chân nhà</td></tr>
            <tr><td>Tôn lạnh chống nóng mái lệch</td><td>PU 3 lớp, sóng vuông xám</td><td class="num">~82 m²</td><td>Gồm diềm vươn 0.48 m + mái hiên</td></tr>
            <tr><td>Cửa nhôm kính Xingfa (hệ 55/93)</td><td>Kính cường lực 8 mm</td><td class="num">~21 m²</td><td>Cửa chính, cửa hông, các cửa sổ</td></tr>
            <tr><td>Đá granite mặt hiên &amp; bậc tam cấp</td><td>Granite xám đậm khò nhám</td><td class="num">~16 m²</td><td>3 bậc trước + 2 bậc hông</td></tr>
            <tr><td>Gạch lát nền trong nhà</td><td>Porcelain 60×60 hoặc 80×80</td><td class="num">~54 m²</td><td>Tính dư ~8% hao hụt</td></tr>

            <tr>
              <td colspan="4" style="background:#f8fafc;font-weight:700;color:#0369a1">B. Nếu đổi sang xây tường gạch kiên cố (tham khảo)</td>
            </tr>
            <tr><td>Gạch tuynel xây tường</td><td>Gạch 4 lỗ / 2 lỗ</td><td class="num">9 500 – 11 500 viên</td><td>Bao gồm tường ngăn</td></tr>
            <tr><td>Xi măng PCB40</td><td>Bao 50 kg</td><td class="num">85 – 110 bao</td><td>Móng, giằng, xây, tô</td></tr>
            <tr><td>Cát xây/tô &amp; đá 1×2</td><td>Cát sạch, đá xanh</td><td class="num">18–22 m³ / 8–10 m³</td><td>Móng đơn đất cứng</td></tr>
            <tr><td>Thép xây dựng (D6–D16)</td><td>CB300 / CB400</td><td class="num">1.1 – 1.4 tấn</td><td>Móng, cột, đà kiềng, lanh tô</td></tr>

            <tr>
              <td colspan="4" style="background:#f8fafc;font-weight:700;color:#0369a1">C. Sân bê tông trắng chịu tải Ford Ranger Raptor (~210 m²)</td>
            </tr>
            <tr><td>Bê tông tươi mác 250</td><td>Đổ dày 10–12 cm</td><td class="num">23 – 26 m³</td><td>Khu vực đường xe chạy dày 12 cm</td></tr>
            <tr><td>Lưới thép hàn D6 a200</td><td>Tấm/cuộn mạ kẽm</td><td class="num">~220 m²</td><td>Chống nứt do tải xe 2.4 tấn</td></tr>
            <tr><td>Bạt lót + bột tăng cứng / sơn trắng</td><td>Nilon chống mất nước + xoa mặt</td><td class="num">~215 m²</td><td>Cắt khe co giãn 2×2 m</td></tr>

            <tr>
              <td colspan="4" style="background:#f8fafc;font-weight:700;color:#0369a1">D. Tường rào (~65.3 m) &amp; Cổng chính (3.71 m)</td>
            </tr>
            <tr><td>Gạch xây chân rào (cao 0.90 m)</td><td>Gạch tuynel / gạch block</td><td class="num">3 800 – 4 200 viên</td><td>Chu vi trừ lỗ mở cổng</td></tr>
            <tr><td>Xi măng + cát tô tường rào</td><td>Bao 50 kg + cát xây/tô</td><td class="num">45–55 bao / 8 m³</td><td>Gồm cả 2 trụ cổng 440×440</td></tr>
            <tr><td>Thép hộp khung rào &amp; cánh cổng</td><td>Hộp 40×80, 20×40 sơn tĩnh điện</td><td class="num">850 – 1 050 kg</td><td>Tùy chọn thêm mô-tơ cổng trượt</td></tr>

            <tr>
              <td colspan="4" style="background:#f8fafc;font-weight:700;color:#0369a1">E. Mái che Raptor (6.20 × 5.00 m = 31 m²)</td>
            </tr>
            <tr><td>Thép hộp cột, dầm &amp; xà gồ</td><td>100×100, 50×100, 40×80 mạ kẽm</td><td class="num">420 – 520 kg</td><td>4 cột, khẩu độ vào 4.70 m</td></tr>
            <tr><td>Tấm polycarbonate đặc / tôn cách nhiệt</td><td>Poly 5–6 mm hoặc tôn PU xám</td><td class="num">~34 m²</td><td>Khuyến nghị tôn PU mát xe hơn</td></tr>
            <tr><td>Đèn LED ốp trần chống nước</td><td>18–24W, IP65 ánh sáng vàng</td><td class="num">2 bộ</td><td>Gắn dưới giàn mái che</td></tr>

            <tr>
              <td colspan="4" style="background:#f8fafc;font-weight:700;color:#0369a1">F. Không gian thư giãn &amp; Hồ cá tiểu cảnh (Tây-Nam)</td>
            </tr>
            <tr><td>Sàn gỗ nhựa WPC ngoài trời</td><td>Tấm rỗng/đặc 25×140 mm</td><td class="num">~27 m²</td><td>Sàn thực 24.4 m² + hao hụt 10%</td></tr>
            <tr><td>Khung xương thép sàn + Pergola</td><td>Hộp 40×40, 100×100 sơn xám</td><td class="num">~380 kg</td><td>Gồm 4 cột pergola H2.75 m</td></tr>
            <tr><td>Thanh lam gỗ nhựa Pergola</td><td>50×100 mm, dài 3.4 m</td><td class="num">13 thanh (~44 md)</td><td>Gắn phía trên tạo bóng sọc nắng</td></tr>
            <tr><td>Vật tư hồ cá (2.40 × 3.40 m)</td><td>Chống thấm + đá granite + lọc</td><td class="num">16 m² / 4.5 m² / 1 bộ</td><td>Gồm máy bơm tuần hoàn &amp; ống thoát</td></tr>

            <tr>
              <td colspan="4" style="background:#f8fafc;font-weight:700;color:#0369a1">G. Điện nước cơ bản (M&amp;E)</td>
            </tr>
            <tr><td>Tủ điện tổng, CB/RCBO &amp; dây dẫn</td><td>Dây Cadivi 2.5–6.0 mm², ống ruột gà</td><td class="num">1 hệ</td><td>Chia riêng tuyến nhà, cổng, sân</td></tr>
            <tr><td>Đèn ngoại thất &amp; nội thất</td><td>Đèn hắt tường 2 đầu, đèn trụ cổng, thả</td><td class="num">12 – 16 bộ</td><td>Đồng bộ phong cách ảnh mẫu</td></tr>
            <tr><td>Ống cấp/thoát, bể tự hoại &amp; bồn nước</td><td>Bể 1 500–2 000 L, bồn Inox 1 000–1 500 L</td><td class="num">1 bộ</td><td>Kèm hố ga thoát nước mưa sân</td></tr>
      </tbody>
    </table>

    <div class="grid-2">
      <div>
        <h2>3. Khái toán chi phí (tham khảo 2025–2026)</h2>
        <table>
          <thead>
            <tr>
              <th>Hạng mục</th>
              <th style="text-align:right">Ước tính</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Nhà chính — Phương án lắp ghép (50 m² + hiên)</td><td class="num">230 – 310 tr</td></tr>
            <tr><td>Nhà chính — Phương án xây gạch (quy đổi ~65 m²)</td><td class="num">350 – 440 tr</td></tr>
            <tr><td>Sân bê tông trắng chịu tải (~210 m²)</td><td class="num">75 – 100 tr</td></tr>
            <tr><td>Tường rào (~65.3 m) + Cổng chính 3.71 m</td><td class="num">105 – 150 tr</td></tr>
            <tr><td>Mái che Raptor 6.2×5.0 m (tôn/poly)</td><td class="num">40 – 60 tr</td></tr>
            <tr><td>Góc thư giãn (sàn + pergola + hồ cá + bàn ghế)</td><td class="num">100 – 148 tr</td></tr>
            <tr><td>Nội thất cơ bản trong nhà</td><td class="num">60 – 120 tr</td></tr>
            <tr class="total"><td>Tổng trọn gói (nhà lắp ghép)</td><td class="num">~610 – 880 tr</td></tr>
            <tr class="total"><td>Tổng trọn gói (nhà xây gạch)</td><td class="num">~730 tr – 1.0 tỷ</td></tr>
          </tbody>
        </table>
      </div>
      <div>
        <h2>4. Ghi chú thi công &amp; tối ưu</h2>
        <div class="note" style="margin-top:0">
          <ul>
            <li><strong>Cổng cho xe Raptor:</strong> dùng cổng trượt ngang (lùa ray) hoặc mở rộng lọt lòng từ <code>3.27 m</code> lên <code>3.8–4.0 m</code> để đánh lái vào thẳng một lượt.</li>
            <li><strong>Chiến lược đỗ xe:</strong> sân trước lọt lòng <code>4.00 m</code> nên xe Raptor đi theo phương án <strong>vào thẳng – lùi ra</strong> (hoặc lùi chuồng – ra thẳng).</li>
            <li><strong>Tiết kiệm chi phí (~150–250 tr):</strong> chỉ xây rào đẹp mặt Bắc, 3 mặt giáp vườn cà phê/tiêu/sầu riêng dùng trụ bê tông + lưới B40; mái che xe lợp tôn xốp cách nhiệt vừa mát vừa rẻ hơn poly.</li>
            <li><strong>Lưu ý số liệu vật tư:</strong> bảng trên là <strong>dự trù tạm thời</strong> bóc tách từ kích thước 3D &amp; CAD (chưa gồm mặt bằng chi tiết phòng ngủ/WC và khảo sát nền đất). Khi thi công cần bóc lại theo bản vẽ kết cấu chính thức.</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
"""
    with open(HTML_PATH, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Wrote HTML: {HTML_PATH} ({os.path.getsize(HTML_PATH)} bytes)")


if __name__ == "__main__":
    write_dxf()
    write_html()
