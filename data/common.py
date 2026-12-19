"""Utilità condivise tra i capitoli (note musicali, geometria)."""
import math

NOTE_INDEX = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6,
              "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}

def hz(note: str) -> float:
    """'D2' -> frequenza in Hz (A4 = 440, temperamento equabile)."""
    name, octave = (note[:-1], int(note[-1]))
    midi = 12 * (octave + 1) + NOTE_INDEX[name]
    return round(440.0 * 2 ** ((midi - 69) / 12), 3)

def chord(*notes):
    return [hz(n) for n in notes]

# Leitmotiv della vita: tornerà nei capitoli successivi (nota, battito d'inizio, durata in battiti)
LEITMOTIF = [("D4", 0, 1.5), ("A4", 1.5, 1.5), ("F4", 3, 1), ("E4", 4, 1), ("D4", 5, 2),
             ("A3", 7, 1), ("D4", 8, 1), ("E4", 9, 1), ("F4", 10, 3)]

def melody(notes, bpm):
    beat = 60.0 / bpm
    return [[hz(n), round(b * beat, 3), round(d * beat, 3)] for n, b, d in notes]

# ---- vettori
def v_add(*vs): return [sum(c) for c in zip(*vs)]
def v_scale(v, k): return [c * k for c in v]
def v_norm(v):
    l = math.sqrt(sum(c * c for c in v)); return [c / l for c in v]
def v_cross(a, b): return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
def r3(v): return [round(c, 4) for c in v]

def latlon_to_vec(lat, lon):
    """Normale unitaria sulla sfera, convenzione Three.js (y verso il nord)."""
    la, lo = math.radians(lat), math.radians(lon)
    return [math.cos(la) * math.sin(lo), math.sin(la), math.cos(la) * math.cos(lo)]

def enu(normal):
    """Base locale est-nord-su in un punto della sfera."""
    up = v_norm(normal)
    east = v_norm(v_cross([0, 1, 0], up))
    north = v_cross(up, east)
    return east, north, up
