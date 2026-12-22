#!/usr/bin/env python3
"""ORIGINS — dà scheletro, pesi e camminata umana registrata (CMU mocap) a un corpo intero in A-pose.

Uso: python3 tools/rig_human.py <ingresso.glb> <uscita.glb>
Il corpo guarda +z, y in alto, metri. Il passo viene da data/mocap/cmu_07_01.bvh: per ogni osso si copia la rotazione globale
rispetto alla T-pose della registrazione, così le direzioni degli arti sono quelle della persona ripresa.
"""
import json, struct, sys
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as R

ROOT = Path(__file__).resolve().parent.parent
PALM = 90.0          # gradi: dal palmo in avanti (A-pose) al palmo in giù (T-pose della registrazione)
HEAD = 9.0           # gradi: sguardo all'orizzonte (la testa della registrazione guarda un po' in alto)
CURL = 38.0          # gradi: dita rilassate
TWIST = {"Arm": 0.35, "ForeArm": 0.7, "Hand": 1.0, "Fingers": 1.0}
SRC = {"Hips": "Hips", "Spine": "LowerBack", "Chest": "Spine", "Chest2": "Spine1", "Neck": "Neck1", "Head": "Head"}
for s, S in (("L", "Left"), ("R", "Right")):
    SRC.update({f"Arm.{s}": f"{S}Arm", f"ForeArm.{s}": f"{S}ForeArm", f"Hand.{s}": f"{S}Hand", f"Fingers.{s}": f"{S}Hand",
                f"UpLeg.{s}": f"{S}UpLeg", f"Leg.{s}": f"{S}Leg", f"Foot.{s}": f"{S}Foot", f"Toe.{s}": f"{S}ToeBase"})

def read_glb(p):
    b = Path(p).read_bytes(); n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + n]); bn = b[28 + n:]
    def acc(i):
        a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]
        dt = np.dtype({5126: "f4", 5125: "u4", 5123: "u2"}[a["componentType"]]); k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
        st = v.get("byteStride") or k * dt.itemsize; o = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        raw = np.frombuffer(bn, np.uint8, (a["count"] - 1) * st + k * dt.itemsize, o)
        return raw[np.arange(a["count"])[:, None] * st + np.arange(k * dt.itemsize)].reshape(a["count"], -1).view(dt)
    return j, acc

def joints(P):
    """articolazioni dal corpo: centri delle sezioni orizzontali, altezze in proporzione alla statura"""
    H = P[:, 1].max()
    def leg(y): m = (abs(P[:, 1] - y * H) < 0.012 * H) & (P[:, 0] > 0.005) & (P[:, 0] < 0.17); q = P[m]; return np.r_[(q[:, 0].min() + q[:, 0].max()) / 2, y * H, (q[:, 2].min() + q[:, 2].max()) / 2]
    def arm(y): m = (abs(P[:, 1] - y * H) < 0.010 * H) & (P[:, 0] > 0.165 + (0.84 * H - y * H) * 0.25); q = P[m]; return np.r_[(q[:, 0].min() + q[:, 0].max()) / 2, y * H, (q[:, 2].min() + q[:, 2].max()) / 2]
    def mid(y, d=0): m = (abs(P[:, 1] - y * H) < 0.012 * H) & (abs(P[:, 0]) < 0.05); q = P[m]; return np.r_[0, y * H, (q[:, 2].min() + q[:, 2].max()) / 2 + d]
    J = {"Hips": mid(0.585), "Spine": mid(0.64, -0.02), "Chest": mid(0.72, -0.03), "Chest2": mid(0.80, -0.03), "Neck": mid(0.875, -0.01), "Head": mid(0.915, -0.02)}
    J["Head"][2] = J["Neck"][2] + 0.01
    hip, knee, ank = leg(0.50), leg(0.295), leg(0.055)
    hip[1] = 0.545 * H; hip[0] = min(hip[0], 0.085)
    sh = np.r_[0.172, 0.838 * H, mid(0.835)[2] - 0.01]; el, wr = arm(0.655), arm(0.50)
    fin = arm(0.462); toe = np.r_[ank[0], 0.018, 0.0]
    f = P[(P[:, 1] < 0.03) & (P[:, 0] > 0)]; toe[2] = f[:, 2].min() + 0.70 * np.ptp(f[:, 2]); toe[0] = f[f[:, 2] > toe[2]][:, 0].mean()
    for n, p in (("UpLeg", hip), ("Leg", knee), ("Foot", ank), ("Toe", toe), ("Arm", sh), ("ForeArm", el), ("Hand", wr), ("Fingers", fin)):
        J[n + ".L"] = p; J[n + ".R"] = p * [-1, 1, 1]
    return J

PAR = {"Hips": None, "Spine": "Hips", "Chest": "Spine", "Chest2": "Chest", "Neck": "Chest2", "Head": "Neck"}
for s in "LR":
    PAR.update({f"Arm.{s}": "Chest2", f"ForeArm.{s}": f"Arm.{s}", f"Hand.{s}": f"ForeArm.{s}", f"Fingers.{s}": f"Hand.{s}",
                f"UpLeg.{s}": "Hips", f"Leg.{s}": f"UpLeg.{s}", f"Foot.{s}": f"Leg.{s}", f"Toe.{s}": f"Foot.{s}"})
NAMES = list(PAR)

def weights(P, I, J):
    """osso più vicino lungo la catena, poi diffusione sulla superficie per avere giunture morbide"""
    key, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); n = len(key)
    H = P[:, 1].max(); x, y, z = key.T; ax = abs(x)
    lab = np.empty(n, object)
    d_sh = J["Arm.L"]; d_el = J["ForeArm.L"]
    u = (d_el - d_sh) / np.linalg.norm(d_el - d_sh)
    for i in range(n):
        s = "L" if x[i] >= 0 else "R"; p = np.r_[ax[i], y[i], z[i]]
        axis_x = d_sh[0] + (d_sh[1] - y[i]) * (d_el[0] - d_sh[0]) / (d_sh[1] - d_el[1])
        inner = axis_x - 0.052 if y[i] < d_sh[1] - 0.06 else 0.150
        if y[i] < J["Head"][1] and y[i] > 0.41 * H and ax[i] > max(inner, 0.15):
            t = [np.dot(p - J[k + ".L"], v) for k, v in (("ForeArm", J["Hand.L"] - J["ForeArm.L"]), ("Hand", J["Fingers.L"] - J["Hand.L"]), ("Fingers", J["Fingers.L"] - J["Hand.L"]))]
            lab[i] = ("Fingers" if t[2] > 0 else "Hand" if t[1] > 0 else "ForeArm" if t[0] > 0 else "Arm") + "." + s
        elif y[i] < J["UpLeg.L"][1] - 0.03 + 0.55 * max(0, ax[i] - 0.03):
            lab[i] = ("Toe" if (y[i] < 0.05 and z[i] > J["Toe.L"][2]) else "Foot" if y[i] < J["Foot.L"][1] + 0.0 else "Leg" if y[i] < J["Leg.L"][1] else "UpLeg") + "." + s
        else:
            # la testa parte dalla linea mandibola-nuca, inclinata in avanti
            hy = J["Head"][1] - 0.35 * (z[i] - J["Head"][2])
            lab[i] = "Head" if y[i] > hy else next(k for k in ("Neck", "Chest2", "Chest", "Spine", "Hips") if y[i] >= J[k][1] or k == "Hips")
    W = np.zeros((n, len(NAMES)));  W[np.arange(n), [NAMES.index(l) for l in lab]] = 1
    T = inv[I]; e = np.unique(np.sort(np.r_[T[:, :2], T[:, 1:], T[:, ::2]], axis=1), axis=0); e = e[e[:, 0] != e[:, 1]]
    ln = 1 / (np.linalg.norm(key[e[:, 0]] - key[e[:, 1]], axis=1) + 1e-3)
    A = coo_matrix((np.r_[ln, ln], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
    S = diags(1 / np.maximum(1e-9, np.asarray(A.sum(1)).ravel())) @ A
    # molta diffusione su tronco e anche, poca su mani, piedi e volto
    big = np.clip((y - 0.12) / 0.2, 0.12, 1) * np.where((ax > 0.3) & (y < 0.56 * H), 0.3, 1) * np.where(y > 0.905 * H, 0.35, 1)
    for _ in range(45): W = W + (0.5 * big)[:, None] * (S @ W - W)
    return key, W

def top4(W):
    top = np.argsort(-W, axis=1)[:, :4]; w4 = np.take_along_axis(W, top, 1); w4 /= w4.sum(1, keepdims=True)
    return top.astype("u2"), w4.astype("f4")

def weld(P, I):
    key, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); T = inv.ravel()[I]
    return key, T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]

def normals(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, T[:, k], f)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)

def laplacian(P, T):
    n = len(P); e = np.unique(np.sort(np.r_[T[:, :2], T[:, 1:], T[:, ::2]], axis=1), axis=0)
    A = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
    return diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A

def subdivide(P, T, W, pick):
    """divide in quattro i triangoli scelti; pesi interpolati nei punti medi"""
    S = T[pick]; E = np.sort(np.r_[S[:, [0, 1]], S[:, [1, 2]], S[:, [2, 0]]], axis=1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel() + len(P); m = len(S)
    a, b, c = inv[:m], inv[m:2 * m], inv[2 * m:]
    N = np.r_[np.c_[S[:, 0], a, c], np.c_[a, S[:, 1], b], np.c_[c, b, S[:, 2]], np.c_[a, b, c]]
    return np.r_[P, (P[u[:, 0]] + P[u[:, 1]]) / 2], np.r_[T[~pick], N], np.r_[W, (W[u[:, 0]] + W[u[:, 1]]) / 2]

def sculpt(P, T, W):
    """volto di Homo erectus: arcata sopraorbitaria, palpebre, zigomi, naso largo, labbra, solchi e rughe (metri, posa di riposo)"""
    face = lambda P, T, z, y0: (P[T][:, :, 1].min(1) > y0) & (P[T][:, :, 2].min(1) > z)
    P, T, W = subdivide(P, T, W, face(P, T, -0.2, 1.38)); P, T, W = subdivide(P, T, W, face(P, T, -0.03, 1.395)); P, T, W = subdivide(P, T, W, face(P, T, 0.0, 1.42) & (P[T][:, :, 1].max(1) < 1.55))
    # bordi aperti (palpebre) fermi, il resto si liscia per togliere le sfaccettature
    e = np.sort(np.r_[T[:, :2], T[:, 1:], T[:, ::2]], axis=1); u, c = np.unique(e, axis=0, return_counts=True); rim = np.unique(u[c == 1]); rim = rim[(P[rim, 1] > 1.49) & (P[rim, 2] > 0.005) & (abs(P[rim, 0]) > 0.012)]
    L = laplacian(P, T); m = np.clip((P[:, 1] - 1.385) / 0.02, 0, 1); m[np.unique(u[c == 1])] = 0
    for k in range(6): P = P + (0.55 if k % 2 == 0 else -0.56)*m[:, None] * (L @ P - P)
    # sguardo rilassato: la palpebra superiore scende e copre parte dell'iride
    q0 = cKDTree(P[rim]).query(P)[0]; lid = np.exp(-(q0 / 0.0035) ** 2) * np.clip((P[:, 1] - 1.5095) / 0.0035, 0, 1); lid[q0 > 0.012] = 0
    P = P.copy(); P[:, 1] -= 0.0034 * lid; P[:, 2] += 0.0012 * lid
    N = normals(P, T); ax, y, z = abs(P[:, 0]), P[:, 1], P[:, 2]; g = lambda d, s: np.exp(-(d / s) ** 2); st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    front = st(-0.02, 0.01, z); d = np.zeros(len(P))
    def seg(a, b):
        a, b = np.array(a), np.array(b); q = np.c_[ax, y]; t = np.clip(((q - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); c = a + t[:, None] * (b - a); return np.linalg.norm(q - c, axis=1), ((q - c) @ np.array([b[1] - a[1], a[0] - b[0]])) , t
    arch = 1.5295 + 0.0035 * (1 - ((ax - 0.030) / 0.028) ** 2)
    d += 0.0056 * g(y - arch, 0.0058) * st(0.060, 0.048, ax) * front * (1 - 0.35 * g(ax, 0.007))
    d -= 0.0022 * g(y - 1.5445, 0.006) * st(0.055, 0.03, ax) * front
    # orbita e palpebre
    dr = cKDTree(P[rim]).query(P)[0]; up = st(1.508, 1.514, y)
    d -= 0.0030 * g(y - 1.5195, 0.0035) * g(ax - 0.030, 0.016) * front
    d += 0.0014 * np.exp(-(dr / 0.0022) ** 2) * (0.6 + 0.6 * up)
    d -= 0.0013 * np.exp(-((dr - 0.0050) / 0.0011) ** 2) * (0.35 + 0.65 * up)
    d += 0.0011 * g(y - (1.5015 + 0.12 * abs(ax - 0.030)), 0.0022) * g(ax - 0.030, 0.012) * front
    d -= 0.0015 * g(y - (1.4968 + 0.16 * abs(ax - 0.028)), 0.0017) * g(ax - 0.027, 0.013) * front
    d -= 0.0022 * g(ax - 0.0165, 0.0035) * g(y - 1.512, 0.006) * front
    # zigomi e guance scavate
    d += 0.0042 * g(ax - 0.048, 0.013) * g(y - 1.4925, 0.0085) * front
    d -= 0.0040 * g(ax - 0.046, 0.012) * g(y - 1.4625, 0.012) * front
    # naso: ali larghe, solco attorno, dorso
    wing = np.hypot(ax - 0.0150, (y - 1.4745)); d += 0.0032 * g(wing, 0.0055) * front; d -= 0.0019 * g(wing - 0.0095, 0.0016) * st(0.012, 0.018, ax) * front
    d += 0.0014 * g(ax, 0.0045) * g(y - 1.500, 0.012) * front
    # pieghe naso-labiali, sotto la bocca, filtro
    q, side, t = seg([0.0185, 1.4800], [0.0365, 1.4395]); d -= 0.0021 * g(q, 0.0017) * (1 - 0.5 * t) * front; q2, _, t2 = seg([0.0235, 1.4820], [0.0425, 1.4400]); d += 0.0017 * g(q2, 0.0042) * front
    q, _, _ = seg([0.0340, 1.4350], [0.0370, 1.4180]); d -= 0.0013 * g(q, 0.0016) * front
    lipw = st(0.033, 0.018, ax); up_l, lo_l = g(y - (1.4462 - 0.10 * ax), 0.0030) * lipw * front, g(y - (1.4338 + 0.10 * ax), 0.0032) * lipw * front
    d += 0.0021 * up_l + 0.0026 * lo_l
    d -= 0.0011 * g(y - (1.4505 - 0.08 * ax), 0.0011) * lipw * front; d -= 0.0022 * g(y - 1.4268, 0.0030) * st(0.03, 0.012, ax) * front
    fy = st(1.449, 1.453, y) * st(1.470, 1.464, y) * front; d += 0.0008 * g(ax - 0.0042, 0.0016) * fy - 0.0011 * g(ax, 0.0022) * fy
    # rughe: fronte, glabella, zampe di gallina
    for k, h in enumerate((1.5490, 1.5555, 1.5620)): d -= (0.00045 - 0.00005 * k) * g(y - h - 0.0014 * np.sin(P[:, 0] * 130 + k * 2) + 0.06 * ax, 0.0013) * st(0.045, 0.03, ax) * front
    d -= 0.0014 * g(ax - 0.0065 - 0.15 * (y - 1.525), 0.0011) * g(y - 1.527, 0.008) * front
    for a in (-0.5, -0.1, 0.3): q, _, t = seg([0.0445, 1.5105 + a * 0.004], [0.0560, 1.5105 + a * 0.016]); d -= 0.0008 * g(q, 0.0008) * front
    # mandibola
    d += 0.0020 * g(ax - 0.054, 0.010) * g(y - 1.440, 0.012) * st(-0.05, -0.01, z)
    d[rim] = 0.0004; P = P + N * d[:, None]
    N = normals(P, T); L2 = L @ L; cav = np.einsum("ij,ij->i", (L2 @ P - P), N) / 0.0004       # concavità locale: scurisce i solchi, schiarisce le creste
    cav = np.where(P[:, 1] > 1.40, np.clip(L @ cav, -1, 1), 0)
    beard = np.clip(st(1.452, 1.440, y) + st(0.030, 0.050, ax) * st(1.468, 1.452, y), 0, 1) * st(1.398, 1.410, y) * st(-0.035, -0.015, z) * (1 - lipw * st(1.4285, 1.4305, y)) * (1 - 0.0)
    beard = np.maximum(beard, 0.4 * st(1.4515, 1.4535, y) * st(1.4655, 1.4610, y) * st(0.034, 0.024, ax) * st(0.0025, 0.006, ax) * front)
    line = 1.556 - 0.5 * np.clip(0.02 - z, 0, None) - np.where(z < 0, 0.03, 0) - np.where(z < -0.045, 0.09, 0)
    scalp = st(-0.003, 0.006, y - line) * np.where((ax > 0.066) & (y < 1.535), 0, 1) * (y > 1.44)
    brow = g(y - arch - 0.0005, 0.0032) * st(0.009, 0.015, ax) * st(0.052, 0.044, ax) * front
    return P, T, W, cav, np.clip(np.maximum(np.maximum(0.8 * beard, scalp), 0.75 * brow), 0, 1), np.clip(up_l + lo_l, 0, 1)

def occlusion(P, I, N):
    """luce ambiente per vertice: quota di direzioni libere (mappe di profondità grossolane)"""
    g = np.random.default_rng(3); vis = np.zeros(len(P)); tot = np.zeros(len(P))
    b = g.random((60000, 2)); b[b.sum(1) > 1] = 1 - b[b.sum(1) > 1]
    ar = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1); t = g.choice(len(I), 60000, p=ar / ar.sum())
    Q = P[I[t, 0]] + (P[I[t, 1]] - P[I[t, 0]]) * b[:, :1] + (P[I[t, 2]] - P[I[t, 0]]) * b[:, 1:]
    for _ in range(140):
        d = g.normal(size=3); d /= np.linalg.norm(d); a = np.cross(d, [0.3, 1, 0.2]); a /= np.linalg.norm(a); c = np.cross(d, a)
        cell = lambda X: ((X @ a + 2) / 0.012).astype(int) * 400 + ((X @ c + 2) / 0.012).astype(int)
        D = np.full(400 * 400, -9.0); np.maximum.at(D, cell(Q), Q @ d)
        k = N @ d; f = k > 0.05; tot += np.where(f, k, 0); vis += np.where(f & (P @ d > D[cell(P)] - 0.02), k, 0)
    return vis / np.maximum(tot, 1e-6)

def bvh(path):
    lines = Path(path).read_text().split("\n"); names, par, off, ch, st, i = [], {}, {}, [], [], 0
    while not lines[i].startswith("MOTION"):
        w = lines[i].split(); i += 1
        if not w: continue
        if w[0] in ("ROOT", "JOINT"): cur = w[1]; names.append(cur); par[cur] = st[-1] if st else None; st.append(cur)
        elif w[0] == "End": st.append(None); cur = None
        elif w[0] == "OFFSET" and cur: off[cur] = np.array(w[1:], float)
        elif w[0] == "CHANNELS": ch.append((cur, w[2:]))
        elif w[0] == "}": st.pop(); cur = st[-1] if st else None
    ft = float(lines[i + 2].split()[2]); M = np.array([l.split() for l in lines[i + 3:] if l.strip()], float)
    G, X, k = {}, {}, 0
    for n, c in ch:
        v = M[:, k:k + len(c)]; k += len(c); pos = np.tile(off[n], (len(M), 1))
        if len(c) == 6: pos = pos + v[:, :3]; v = v[:, 3:]
        r = R.from_euler("ZYX", v, degrees=True)
        p = par[n]
        G[n] = r if p is None else G[p] * r; X[n] = pos if p is None else X[p] + G[p].apply(pos)
    return G, X, ft

def main(src, dst):
    j, acc = read_glb(src)
    prims = [m["primitives"][0] for m in j["meshes"][:2]]            # denti, corpo
    pt, pb = prims
    P, N, I = acc(pb["attributes"]["POSITION"]).astype(float), acc(pb["attributes"]["NORMAL"]).astype(float), acc(pb["indices"]).reshape(-1, 3).astype(int)
    J = joints(P); _, W = weights(P, I, J); P, I = weld(P, I)
    P, I, W, cav, hairy, lips = sculpt(P, I, W); N = normals(P, I); si, sw = top4(W); ao = np.clip(occlusion(P, I, N), 0, 1) * (1 - 0.55 * np.clip(cav, 0, 1)) + 0.18 * np.clip(-cav, 0, 1)
    print("vertici", len(P), "triangoli", len(I))
    TP, TN, TI = acc(pt["attributes"]["POSITION"]), acc(pt["attributes"]["NORMAL"]), acc(pt["indices"]).reshape(-1, 3)
    # ---- passo
    G, X, ft = bvh(ROOT / "data/mocap/cmu_07_01.bvh")
    T0 = {n: g[0] for n, g in G.items()}
    fwd = X["Hips"][-1] - X["Hips"][1]; yaw = -np.degrees(np.arctan2(fwd[0], fwd[2])); Y = R.from_euler("y", yaw, degrees=True)
    rel = (X["LeftFoot"] - X["RightFoot"]); s = Y.apply(rel)[:, 2]
    c = [i for i in range(5, len(s) - 1) if s[i] <= 0 < s[i + 1]]; print("passaggi del piede sinistro (fotogrammi):", c)
    a, b = c[0], c[1]; n = b - a
    legS = np.linalg.norm(X["LeftLeg"][0] - X["LeftUpLeg"][0]) + np.linalg.norm(X["LeftFoot"][0] - X["LeftLeg"][0])
    legT = np.linalg.norm(J["Leg.L"] - J["UpLeg.L"]) + np.linalg.norm(J["Foot.L"] - J["Leg.L"]); k = legT / legS
    stride = np.linalg.norm((X["Hips"][b] - X["Hips"][a])[[0, 2]]) * k
    CH = {"Spine": "Chest", "Chest": "Chest2", "Chest2": "Neck", "Neck": "Head"}
    for z in "LR": CH.update({f"Arm.{z}": f"ForeArm.{z}", f"ForeArm.{z}": f"Hand.{z}", f"Hand.{z}": f"Fingers.{z}", f"UpLeg.{z}": f"Leg.{z}", f"Leg.{z}": f"Foot.{z}"})
    srcdir = lambda q: np.array([1., 0, 0]) if q.endswith("L") else np.array([-1., 0, 0])
    F = 33; tt = np.linspace(0, 1, F); glob = {}
    for q in NAMES:
        A = R.identity(); base = q.split(".")[0]
        if base in TWIST:
            d = J["Hand" + q[-2:]] - J["Arm" + q[-2:]] if base in ("Hand", "Fingers") else J[CH[q]] - J[q]
            d = d / np.linalg.norm(d); e = srcdir(q); ax = np.cross(d, e); ang = np.arctan2(np.linalg.norm(ax), d @ e)
            A = R.from_rotvec(ax / np.linalg.norm(ax) * ang)
            A = R.from_rotvec(np.array([1., 0, 0]) * np.radians(PALM) * TWIST[base]) * A
            if base == "Fingers": A = R.from_euler("z", (-1 if q.endswith("L") else 1) * CURL, degrees=True) * A
        elif base in ("UpLeg", "Leg"):
            d = J[CH[q]] - J[q]; d /= np.linalg.norm(d)
            sq = SRC[q]; e = X[{"UpLeg": sq.replace("UpLeg", "Leg"), "Leg": sq.replace("Leg", "Foot")}[base]][0] - X[sq][0]; e /= np.linalg.norm(e)
            v = np.cross(d, e); A = R.from_rotvec(v / (np.linalg.norm(v) + 1e-9) * np.arcsin(min(1, np.linalg.norm(v))))
        if q == "Head": A = R.from_euler("x", HEAD, degrees=True)
        g = Y * G[SRC[q]] * T0[SRC[q]].inv()
        Q = [(g[a + int(round(t * n))]) * A for t in tt]
        # chiusura del ciclo: la differenza fra ultimo e primo fotogramma si distribuisce su tutto il passo
        dv = (Q[0] * Q[-1].inv()).as_rotvec(); glob[q] = [R.from_rotvec(dv * t) * r for t, r in zip(tt, Q)]
    hy = np.array([X["Hips"][a + int(round(t * n))] for t in tt]); hx = Y.apply(hy)
    lin = hx[0] + (hx[-1] - hx[0]) * tt[:, None]; dev = (hx - lin) * k; dev[:, 2] *= 1.0
    # appoggio: a ogni istante il piede più basso tocca terra (la quota del bacino si ricava dalle gambe)
    pos = {}
    for f in range(F):
        w = {"Hips": np.zeros(3)}
        for q in NAMES[1:]: w[q] = w[PAR[q]] + glob[PAR[q]][f].apply(J[q] - J[PAR[q]])
        pos[f] = w
    heel = lambda s: J[f"Foot.{s}"] * [1, 0, 1] - [0, 0, 0.045]
    low = [min(min((pos[f][f"Foot.{s}"] + glob[f"Foot.{s}"][f].apply(heel(s) - J[f"Foot.{s}"]))[1], (pos[f][f"Toe.{s}"] + glob[f"Toe.{s}"][f].apply([0, -J[f"Toe.{s}"][1], 0.0]))[1]) for s in "LR") for f in range(F)]
    hipy = -np.array(low); hipy = np.convolve(np.r_[hipy[-4:-1], hipy, hipy[1:4]], np.ones(3) / 3, "same")[3:-3]; hipy[-1] = hipy[0]
    root = np.c_[dev[:, 0], hipy, dev[:, 2]]
    dur = n * ft; print(f"ciclo {n} fotogrammi = {dur:.2f} s, falcata {stride:.2f} m, velocità {stride / dur:.2f} m/s, bacino {hipy.min():.3f}-{hipy.max():.3f} m (riposo {J['Hips'][1]:.3f})")
    # ---- uscita glTF
    buf, bv, ac = bytearray(), [], []
    def add(A, ty, target=None, mm=False):
        A = np.ascontiguousarray(A); 
        while len(buf) % 4: buf.append(0)
        bv.append({"buffer": 0, "byteOffset": len(buf), "byteLength": A.nbytes, **({"target": target} if target else {})}); buf.extend(A.tobytes())
        ac.append({"bufferView": len(bv) - 1, "componentType": {"f": 5126, "u": 5125 if A.dtype.itemsize == 4 else 5123}[A.dtype.kind], "count": len(A), "type": ty,
                   **({"min": A.reshape(len(A), -1).min(0).tolist(), "max": A.reshape(len(A), -1).max(0).tolist()} if mm else {})}); return len(ac) - 1
    f4 = lambda A: np.asarray(A, "f4")
    nodes = [{"name": q.replace(".", "_"), "translation": (J[q] - (J[PAR[q]] if PAR[q] else 0)).tolist(), "children": [NAMES.index(c) for c in NAMES if PAR[c] == q]} for q in NAMES]
    for nd in nodes:
        if not nd["children"]: del nd["children"]
    ibm = np.tile(np.eye(4), (len(NAMES), 1, 1)); ibm[:, 3, :3] = [-J[q] for q in NAMES]
    hi = NAMES.index("Head"); ti = np.zeros((len(TP), 4), "u2"); ti[:, 0] = hi; tw = np.zeros((len(TP), 4), "f4"); tw[:, 0] = 1
    col = f4(np.c_[np.clip(ao, 0, 1.2), hairy, lips])       # r luce ambiente, g pelo rasato, b labbra
    mesh = lambda P, N, I, si, sw, m, c=None: {"primitives": [{"attributes": {"POSITION": add(f4(P), "VEC3", 34962, True), "NORMAL": add(f4(N), "VEC3", 34962), "JOINTS_0": add(si, "VEC4", 34962), "WEIGHTS_0": add(sw, "VEC4", 34962), **({"COLOR_0": add(c, "VEC3", 34962)} if c is not None else {})}, "indices": add(I.astype("u4").ravel(), "SCALAR", 34963), "material": m}]}
    meshes = [dict(mesh(P, N, I, si, sw, 0, col), name="corpo"), dict(mesh(TP, TN, TI, ti, tw, 1), name="denti")]
    k0 = len(nodes); nodes += [{"name": "corpo", "mesh": 0, "skin": 0}, {"name": "denti", "mesh": 1, "skin": 0}]
    tin = add(f4(tt * dur), "SCALAR", mm=True); sam, chn = [], []
    for q in NAMES:
        L = [glob[q][f] if PAR[q] is None else glob[PAR[q]][f].inv() * glob[q][f] for f in range(F)]; Q = np.array([r.as_quat() for r in L])
        for f in range(1, F):
            if Q[f] @ Q[f - 1] < 0: Q[f] *= -1
        sam.append({"input": tin, "output": add(f4(Q), "VEC4")}); chn.append({"sampler": len(sam) - 1, "target": {"node": NAMES.index(q), "path": "rotation"}})
    sam.append({"input": tin, "output": add(f4(root), "VEC3")}); chn.append({"sampler": len(sam) - 1, "target": {"node": 0, "path": "translation"}})
    g = {"asset": {"version": "2.0", "generator": "ORIGINS rig_human", "extras": {**j["asset"].get("extras", {}), "mocap": "mocap.cs.cmu.edu 07_01", "stride_m": stride, "cycle_s": dur}},
         "scene": 0, "scenes": [{"nodes": [0, k0, k0 + 1]}], "nodes": nodes, "meshes": meshes, "skins": [{"joints": list(range(len(NAMES))), "inverseBindMatrices": add(f4(ibm.reshape(-1, 16)), "MAT4"), "skeleton": 0}],
         "materials": [{"name": "pelle", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.7}, "doubleSided": True}, {"name": "denti", "pbrMetallicRoughness": {"baseColorFactor": [0.75, 0.68, 0.5, 1], "metallicFactor": 0, "roughnessFactor": 0.4}}],
         "animations": [{"name": "Walk", "samplers": sam, "channels": chn}], "accessors": ac, "bufferViews": bv, "buffers": [{"byteLength": len(buf)}]}
    js = json.dumps(g).encode(); js += b" " * (-len(js) % 4); buf += b"\0" * (-len(buf) % 4)
    Path(dst).write_bytes(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(buf), 0x4E4942) + buf)
    for q in ("Hips", "UpLeg.L", "Leg.L", "Foot.L", "Toe.L", "Arm.L", "ForeArm.L", "Hand.L", "Fingers.L", "Neck", "Head"): print(q, np.round(J[q], 3))

main(*sys.argv[1:3])
