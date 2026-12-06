# Every sound effect + ambience bed of the Ever Given short as a cue list timed to the
# narration (timeline.py / words.json), rendered into one stereo SFX stem.
# Levels follow the user's standard mix: each EVENT has a "naive" level (LU relative
# to the voice stem, measured as the event's max momentary loudness) and is placed
# SFX_DB = -6 dB under it; ambience BEDS (integrated loudness) are not reduced.
# All sound is original: synthesized in numpy/scipy by sfx_gen.py / instruments.py.
import math
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal)
import instruments as I
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, group=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.cut = kind, p, extra, lpf, send, cut
        self.group = group or name
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _cut(gen, dur, fin, fout):
    def g():
        x, a = gen()
        return fades(x, fin, fout), a
    return g


def _env(gen, dur, fin, fout):
    return _cut(gen, dur, fin, fout)


def _pad(x, dur):
    """pad (or trim) a mono clip to exactly dur seconds so `+` never broadcasts wrong"""
    n = ns(dur)
    x = np.asarray(x, float)
    if len(x) >= n:
        return x[:n]
    return np.pad(x, (0, n - len(x)))


def _street(dur, r):
    """Boston street day air: breeze + birds (hook-setting)."""
    x = G.breeze(dur, r, 0.9, 0.15, 850) * 0.5  # breeze is already stereo
    x += pan(G.bird_chirps(dur, r, 0.4, "sparrow") * 0.07, 0.5)
    x += pan(G.bird_chirps(dur, r, 0.25, "sparrow") * 0.05, -0.6)
    return x


def _burstbed(dur, r):
    """the burst and the wave: deep rumble + groaning steel that swells, then settles."""
    n = ns(dur)
    t = np.arange(n) / SR
    rum = modal(dur, [(38, 1.0, 0.5), (55, 0.8, 0.4), (82, 0.5, 0.25)], r) * 1.0
    gro = G.creak(dur, r, 40, 90, G.CHAIN, [(0, 0), (0.5, 1), (1, 0.6)], 0.25, 0.05) * 0.5
    env = np.interp(t, [0, dur * 0.3, dur], [0.5, 1.0, 0.8])
    return st(rum) * env[None, :] + st(gro) * env[None, :]


def _horn(r, dur=1.8, midi=41):
    """a container ship's horn: low brass, slow attack, two notes a fifth apart"""
    y = I.brass(I.m2f(midi), dur, 0.75, r, "horn", scoop=-10)
    y += I.brass(I.m2f(midi + 7), dur, 0.45, r, "horn", scoop=-10) * 0.7
    return y


def _groan(r, dur=1.8):
    """steel groaning as the tank twists: chain creak + low modal strain"""
    y = G.creak(dur, r, 40, 90, G.CHAIN, [(0, 0), (0.5, 1), (1, 0.6)], 0.25, 0.05) * 0.9
    y = st(y) + st(modal(dur, [(55, 1.0, 0.35), (110, 0.5, 0.2)], r) * 0.7)
    return y


def _thud(r, big=1.0):
    """soft earth thud: low modal thump + dirt rustle"""
    y = modal(0.4, [(70, 1.0, 0.12), (140, 0.6, 0.07), (260, 0.3, 0.04)], r) * big
    y += bp(r.standard_normal(ns(0.4)), 500, 2500, 1) * np.exp(-tt(0.4) / 0.06) * 0.3 * big
    return y


def _crash(r):
    """the tank rips open / the wave hits: deep boom + big splash + grinding earth"""
    y = G.splash_big(r) * 0.9
    boom = modal(1.6, [(42, 1.0, 0.5), (84, 0.6, 0.32), (168, 0.3, 0.16)], r)
    y = np.pad(y, (0, max(0, ns(1.6) - len(y))))[: ns(1.6)] + boom
    y += G.whoosh(1.6, r, 0.5, 120, 800, 1.0, 0.4, 0.1)
    return y


def _murmur(dur, r, voices, early=False):
    n = ns(dur)
    out = np.zeros((2, n))
    for v in range(voices):
        kind = r.uniform()
        base, scale = ((r.uniform(95, 140), r.uniform(0.95, 1.05)) if kind < 0.45 else
                       (r.uniform(175, 235), r.uniform(1.12, 1.2)) if kind < 0.85 else (r.uniform(260, 330), r.uniform(1.25, 1.35)))
        y = G.babble(dur, r, base, scale, r.uniform(3.6, 4.8), r.uniform(0.55, 0.8), fmax=3400)
        y = lp(y, r.uniform(2200, 3600), 1) * r.uniform(0.3, 1.0)
        out += pan(y, r.uniform(-0.85, 0.85))
    if early:
        for k in range(4):
            h = G.hurrah(r, r.uniform(110, 230), r.uniform(1.0, 1.18))
            place(out, pan(lp(h, 3000, 1) * 0.5, r.uniform(-0.8, 0.8)), r.uniform(0.2, 1.6))
    return fades(out, 0.25, 0.8)


def _groans(r, parts):
    out = np.zeros((2, ns(0.9)))
    for tm, kd, g in parts:
        o = G.oof(r, kd, base=r.uniform(90, 125), scale=r.uniform(0.95, 1.05))
        place(out, pan(o * g, r.uniform(-0.6, 0.6)), tm)
    return out


def _honey(dur, r):
    """a kid tips a giant jar of honey: slow sticky pour + glugs"""
    x = G.water_bed(dur, r, close=1.2, slosh_rate=0.8) * 0.6
    x += st(G.bubbles(dur, r, 80, 200, 1800)) * 0.7
    return x


def cues():
    C = []
    R = rng(1919)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ------------------------------------------------ ambience beds (not reduced by the -6 dB event rule)
    add(Cue(0.0, "amb_street", "Boston street day air: breeze, birds (hook-setting)",
            _cut(lambda: (_street(T.RIVET, rng(1)), 0.0), T.RIVET, 0.4, 0.5), -29, "bed", send=0.0))
    add(Cue(T.RIVET, "amb_burst", "burst bed: deep rumble + groaning steel through the wave and the snap (rivets through deadpan)",
            _env(lambda: (_burstbed(T.RETURN - T.RIVET, rng(41)), 0.0), T.RETURN - T.RIVET, 0.2, 0.6),
            -18, "bed", send=0.0))
    add(Cue(T.RETURN, "amb_street2", "quiet street returns: breeze, faint birds (deadpan-honey-callback)",
            _cut(lambda: (_street(T.DUR - T.RETURN, rng(52)), 0.0), T.DUR - T.RETURN, 0.5, 0.05), -30, "bed", send=0.0))

    # ------------------------------------------------ street watchers (setting)
    add(Cue(T.HOOK_END, "street_murmur", "watchers on Commercial Street: murmur of ~18 voices",
            lambda: (_murmur(8.0, rng(21), 18, early=False), 0.0), -10, lpf=3600, send=0.35))

    # ------------------------------------------------ the tank leaks (action)
    add(Cue(T.LEAK, "leak_drips", "the tank had leaked for years: slow sticky drips + a faint slosh",
            lambda: (st(G.bubbles(2.4, rng(22), 40, 300, 2500)) * 0.5
                     + G.water_bed(2.4, rng(23), close=1.2, slosh_rate=0.5) * 0.4, 0.0), -13, send=0.1))
    add(Cue(T.KID, "jar_clink", "children collected the syrup: a glass jar set down on the cobbles",
            lambda: (G.clink(rng(24), 1900, 0.12) * 0.6, 0.0), -14, p=0.3, send=0.15))

    # ------------------------------------------------ the tank strains, then bursts
    add(Cue(T.EXPAND, "expand_groan", "the molasses inside expanded: steel groan + bolt strain",
            lambda: (_groan(rng(25), 1.6)
                     + _pad(G.bolt_strain(rng(26), 1.0, 0.32), 1.6) * 0.8, 0.0), -8, send=0.15))
    add(Cue(T.THIN, "thin_creak", "the steel was too thin: a long metal creak",
            lambda: (_groan(rng(27), 1.4), 0.0), -9, send=0.15))
    add(Cue(T.RIVET, "rivet_pops", "rivets shot off like bullets: three sharp bolt snaps",
            lambda: (_pad(G.bolt_snap(rng(28)), 1.2)
                     + _pad(G.bolt_snap(rng(29)), 1.2) * 0.8
                     + _pad(G.bolt_snap(rng(30)), 1.2) * 0.6, 0.0), -5, send=0.2))
    add(Cue(T.RIP, "tank_rip", "BIG BURST as the tank rips open: tearing steel + deep boom + molasses splash",
            lambda: (_pad(G.timber_tear(rng(31), 0.8) * 0.9, 1.6)
                     + _crash(rng(32)), 0.0), -3, send=0.15))

    # ------------------------------------------------ the snap: the wave sweeps down the street
    add(Cue(T.SNAP, "snap_wave", "the snap: deep boom + a crowd gasp as the 25 ft wave sweeps down the street",
            lambda: (_crash(rng(33)) * 0.9 + _pad(G.whoa(rng(34)), 1.6) * 0.7, 0.0), -3, send=0.15))
    add(Cue(T.SNAP + 1.5, "wave_rush", "the wave rushes on: low roar + sticky splashes",
            lambda: (G.whoosh(2.0, rng(35), 0.5, 120, 700, 1.0, 0.4, 0.1)
                     + _pad(G.splash_big(rng(36)) * 0.5, 2.0), 0.0), -6, send=0.15))

    # ------------------------------------------------ deadpan: groans on "Unluckily..."
    add(Cue(T.UNLUCKY + 0.2, "groans", "a few quiet groans from the sidewalk on 'Unluckily...'",
            lambda: (_groans(rng(37), [(0.0, "ugh", 1.0), (0.15, "ow", 0.6)]), 0.0), -14, lpf=5000, send=0.2, group="groans"))

    # ------------------------------------------------ explanation: slow as molasses, stored energy
    add(Cue(T.SLOW, "sticky_ooze", "slow as molasses: the wave slows and sticks, low ooze + bubbles",
            lambda: (st(G.bubbles(2.0, rng(38), 60, 200, 1200)) * 0.8
                     + G.whoosh(2.0, rng(39), 0.4, 150, 600, 0.9, 0.3, 0.1), 0.0), -10, send=0.15))
    add(Cue(T.STORED, "stored_groan", "the problem was stored energy: a low steel groan",
            lambda: (_groan(rng(40), 1.8), 0.0), -9, send=0.15))

    # ------------------------------------------------ honey-jar analogy
    add(Cue(T.HONEY, "honey_pour", "a giant jar of honey tipped over: slow sticky pour + glugs",
            lambda: (_honey(3.4, rng(41)), 0.0), -10, send=0.1))
    add(Cue(T.GRAV, "gravity_thud", "gravity turned that height into speed: a soft thud as the jar lands",
            lambda: (_thud(rng(42), 0.8), 0.0), -11, send=0.15))

    # ------------------------------------------------ consequence: the sign is hammered in
    for k, tm in enumerate([58.05, 58.46, 60.27]):
        add(Cue(tm, "sign_hammer", f"hammer blow {k + 1}/3 on the tank-safety sign ('stricter' / 'construction' / 'longest')",
                (lambda r=rr(): (G.hammer_hit(r, 1.0), 0.0)), -8, p=0.2, send=0.2, group="sign_hammer"))

    # ------------------------------------------------ callback: cleanup, the smell on hot days
    add(Cue(T.CLEAN, "cleanup", "cleanup took two weeks: scrubbing rattle + water",
            lambda: (G.rattle(2.0, rng(43), density=20, heavy=False) * 0.5
                     + G.water_bed(2.0, rng(44), close=0.8, slosh_rate=0.6) * 0.6, 0.0), -11, send=0.1))
    add(Cue(T.SMELL, "summer_smell", "the North End still smelled of molasses on hot days: warm breeze, birds, crickets",
            lambda: (G.breeze(3.0, rng(45), 0.8, 0.15, 900) * 0.5
                     + pan(G.bird_chirps(3.0, rng(46), 0.4, "sparrow") * 0.07, 0.4)
                     + st(G.crickets(3.0, rng(47), 3)) * 0.4, 0.0), -12, send=0.1))
    add(Cue(65.9, "final_chime", "soft triangle chime on the final chord",
            lambda: (G.clink(rng(48), 2600, 0.5) * 0.7, 0.0), -12, p=0.3, send=0.25))
    return C


# ================================================================ render
def render(v_ref, on_event=None):
    """v_ref = integrated loudness of the voice stem (stereo). Returns (stereo stem, cue list with measured levels)."""
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.02)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    field = make_ir(1.1, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.55 * convolve_st(send, field)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
