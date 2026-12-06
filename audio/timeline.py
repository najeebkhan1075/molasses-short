# Great Molasses Flood picture/sound timeline. DUR is the measured voice.wav duration; every
# beat is anchored to words.json (sentence-by-sentence estimated timings) and
# sentences.json (exact sentence starts).
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 66.891 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    """start time of the n-th occurrence of a word in words.json"""
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json) -- the reliable anchors
SENT = {0: 0.0, 1: 5.242, 2: 7.948, 3: 13.373, 4: 15.845, 5: 17.584,
        6: 19.873, 7: 22.658, 8: 24.476, 9: 26.059, 10: 27.72,
        11: 29.068, 12: 33.865, 13: 36.781, 14: 40.847, 15: 44.547,
        16: 46.339, 17: 52.077, 18: 54.235, 19: 57.098, 20: 61.53,
        21: 62.877}

# ---- anchors from the narration (words.json / sentences.json) ----
HOOK_END = SENT[1]                       # 5.242  hook -> setting ("Boston, Massachusetts...")
SETTING_END = SENT[4]                    # 15.845 action: the tank had leaked for years
LEAK = SENT[4]                           # 15.845 "The tank had leaked for years."
KID = SENT[5]                            # 17.584 "Children collected the syrup dripping down its sides."
WARM = SENT[6]                           # 19.873 "That day was warm, forty degrees after days of cold."
EXPAND = SENT[7]                         # 22.658 "The molasses inside expanded."
THIN = SENT[8]                           # 24.476 "The steel was too thin."
RIVET = SENT[9]                          # 26.059 "Rivets shot off like bullets."
RIP = SENT[10]                           # 27.72  "The tank ripped open."
SNAP = SENT[11]                          # 29.068 "A wave twenty-five feet high..." (the snap)
LUCKILY = SENT[12]                       # 33.865 deadpan: "Luckily, the tank was full of molasses..."
UNLUCKY = SENT[13]                       # 36.781
SLOW = SENT[14]                          # 40.847 "They say slow as molasses..."
STORED = SENT[15]                        # 44.547 "The problem was stored energy."
HONEY = SENT[16]                         # 46.339 honey-jar analogy ("Molasses held fifty feet up is a giant jar of honey...")
GRAV = SENT[17]                          # 52.077 "Gravity turned that height into speed."
STRONG = SENT[18]                        # 54.235 consequence ("After that, tanks had to be built stronger...")
STAND = SENT[19]                         # 57.098 "The disaster led to stricter construction standards..."
CLEAN = SENT[20]                         # 61.53  callback: "Cleanup took two weeks."
SMELL = SENT[21]                         # 62.877 "And people said the North End still smelled of molasses..."
END = DUR

# aliases used by mix.py (same contract as Hindenburg/Mississippi/Ever Given)
SAND = RIVET                            # music dead stop: the rivets cut (dropout start)
FLAME = RIVET
DROPOUT_START = RIVET
RETURN = LUCKILY
CRASH = SNAP
POOL = HONEY
POP = HONEY
BALLOON = HONEY                          # honey-jar analogy section (mix.py REPORT uses "pool")
WIDEN = STRONG
AFTER = STRONG
TIDE = CLEAN
FLEW = CLEAN
SAILON = SMELL

# music dropout: silent from the rivets through the burst, the wave and the snap
SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", 24.059, RIVET),
    ("dropout", RIVET, RETURN),
    ("return", RETURN, POOL),
    ("pool", POOL, WIDEN),
    ("consequence", WIDEN, TIDE),
    ("callback", TIDE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
