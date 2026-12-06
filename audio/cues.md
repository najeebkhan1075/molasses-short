# Great Molasses Flood - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,210,762 samples = 66.891 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.3 LU, max momentary -9.0 LUFS, max short-term -12.0 LUFS
- Stems: voice -13.8 LUFS, music -24.4 LUFS, sfx -31.2 LUFS (voice gain +6.78 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 5.56 dB, active (>0.1 dB) on 17.05 % of samples, >0.5 dB on 8.38 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         2.3 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.2 LUFS
    LRA high:  -13.0 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-5.24 | -12.4 | -21.7 | -43.5 | -21.7 | 9.3 | 8.9 | 5.3 |
| setting | 5.24-15.85 | -13.4 | -24.2 | -31.6 | -23.5 | 10.1 | 8.6 | 3.5 |
| action | 24.06-26.06 | -12.8 | -22.8 | -32.8 | -22.5 | 9.7 | 9.7 | 6.1 |
| rivets+wave (dropout) | 26.06-33.87 | -13.8 | -48.8 | -26.8 | -26.8 | 13.1 | 17.8 | 9.5 |
| return | 33.87-46.34 | -13.9 | -25.9 | -36.5 | -25.5 | 11.7 | 11.4 | 6.2 |
| pool | 46.34-54.23 | -15.1 | -26.6 | -31.2 | -25.9 | 10.8 | 17.1 | 7.6 |
| consequence | 54.23-61.53 | -13.5 | -24.0 | -34.3 | -24.1 | 10.6 | 12.3 | 6.9 |
| callback | 61.53-66.89 | -15.6 | -27.0 | -31.7 | -25.8 | 10.2 | 10.7 | 5.6 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, pool -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -10.3, setting -8.9, action -10.9, return -8.6, pool -11.8, consequence -8.2, callback -13.0, dropout -10.9.

Rides (music only, dB): 4.60-5.10 s -3.0, 14.90-15.70 s -4.0, 65.90-66.80 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 4.2-5.24 under 'killed twenty-one people.' |
| 5.24 | 157 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 9.50 | 285 | full band: theme A3-A4 (cymbal) under the fifty-foot steel tank on Commercial Street |
| 13.50 | 405 | action: theme A5-A8 light then full under the leaking tank, the kid, the warm day |
| 24.06 | 722 | action: snare roll crescendo into the dead stop |
| 26.06 | 782 | DEAD STOP on the rivets - music silent through the burst, the wave and the snap |
| 33.87 | 1016 | warm return: pad Bb - Eb/Bb - Bb - F7, soft low brass, vibes on 'Luckily, the tank was full of molasses...' |
| 46.40 | 1392 | honey: music-box theme A1-A2 over the giant jar of honey analogy |
| 54.40 | 1632 | consequence: march returns soft, 6 whistlers, theme A1-A2 |
| 61.70 | 1851 | callback: relaxed swung version, laid-back vibes melody, walking pizzicato bass, brushes |
| 66.20 | 1986 | final Bb chord on 'for decades', rings out, faded to silence at 66.89 |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.8 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_street (bed, integrated) | Boston street day air: breeze, birds (hook-setting) | -29 | -29.0 | -42.8 | +0.00 |
| 2 | 5.242 | 157.3 | street_murmur | watchers on Commercial Street: murmur of ~18 voices | -10 | -16.0 | -29.9 | +0.00 |
| 3 | 15.845 | 475.4 | leak_drips | the tank had leaked for years: slow sticky drips + a faint slosh | -13 | -19.0 | -32.8 | +0.00 |
| 4 | 17.584 | 527.5 | jar_clink | children collected the syrup: a glass jar set down on the cobbles | -14 | -20.0 | -33.8 | +0.30 |
| 5 | 22.658 | 679.7 | expand_groan | the molasses inside expanded: steel groan + bolt strain | -8 | -14.0 | -27.8 | +0.00 |
| 6 | 24.476 | 734.3 | thin_creak | the steel was too thin: a long metal creak | -9 | -15.0 | -28.8 | +0.00 |
| 7 | 26.059 | 781.8 | amb_burst (bed, integrated) | burst bed: deep rumble + groaning steel through the wave and the snap (rivets through deadpan) | -18 | -18.0 | -31.8 | +0.00 |
| 8 | 26.059 | 781.8 | rivet_pops | rivets shot off like bullets: three sharp bolt snaps | -5 | -11.0 | -24.8 | +0.00 |
| 9 | 27.720 | 831.6 | tank_rip | BIG BURST as the tank rips open: tearing steel + deep boom + molasses splash | -3 | -9.0 | -22.8 | +0.00 |
| 10 | 29.068 | 872.0 | snap_wave | the snap: deep boom + a crowd gasp as the 25 ft wave sweeps down the street | -3 | -9.0 | -22.8 | +0.00 |
| 11 | 30.568 | 917.0 | wave_rush | the wave rushes on: low roar + sticky splashes | -6 | -12.0 | -25.8 | +0.00 |
| 12 | 33.865 | 1016.0 | amb_street2 (bed, integrated) | quiet street returns: breeze, faint birds (deadpan-honey-callback) | -30 | -30.0 | -43.8 | +0.00 |
| 13 | 36.981 | 1109.4 | groans | a few quiet groans from the sidewalk on 'Unluckily...' | -14 | -20.0 | -34.1 | +0.00 |
| 14 | 40.847 | 1225.4 | sticky_ooze | slow as molasses: the wave slows and sticks, low ooze + bubbles | -10 | -16.0 | -29.8 | +0.00 |
| 15 | 44.547 | 1336.4 | stored_groan | the problem was stored energy: a low steel groan | -9 | -15.0 | -28.8 | +0.00 |
| 16 | 46.339 | 1390.2 | honey_pour | a giant jar of honey tipped over: slow sticky pour + glugs | -10 | -16.0 | -29.8 | +0.00 |
| 17 | 52.077 | 1562.3 | gravity_thud | gravity turned that height into speed: a soft thud as the jar lands | -11 | -17.0 | -30.8 | +0.00 |
| 18 | 58.050 | 1741.5 | sign_hammer | hammer blow 1/3 on the tank-safety sign ('stricter' / 'construction' / 'longest') | -8 | -14.0 | -27.8 | +0.20 |
| 19 | 58.460 | 1753.8 | sign_hammer | hammer blow 2/3 on the tank-safety sign ('stricter' / 'construction' / 'longest') | -8 | -14.0 | -27.8 | +0.20 |
| 20 | 60.270 | 1808.1 | sign_hammer | hammer blow 3/3 on the tank-safety sign ('stricter' / 'construction' / 'longest') | -8 | -14.0 | -27.8 | +0.20 |
| 21 | 61.530 | 1845.9 | cleanup | cleanup took two weeks: scrubbing rattle + water | -11 | -17.0 | -30.8 | +0.00 |
| 22 | 62.877 | 1886.3 | summer_smell | the North End still smelled of molasses on hot days: warm breeze, birds, crickets | -12 | -18.0 | -31.8 | +0.00 |
| 23 | 65.900 | 1977.0 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.8 | +0.30 |
