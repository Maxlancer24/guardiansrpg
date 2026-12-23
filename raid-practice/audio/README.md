# Raid practice audio

The three full-length loops match the boss selection in the portal's combat_web/music.js.
They are project-supplied recordings, copied unchanged.

| Boss | Project source |
|---|---|
| Vareth | combat_web/vareth-demonic.mp3 |
| Eirwen | assets/boss-raids/eirwen/battle-bloody-crescent.mp3 |
| Mordane | assets/boss-raids/mordane/the-last-judgement.mp3 |

Garrick’s swing uses two filtered noise sweeps. His contact layers slowed
weapon-punch and weapon-sword recordings with a short low-frequency transient.
Zoe’s throw uses a descending filtered air sweep. Her contact layers the trimmed
weapon-arrow and weapon-sword transients with a higher pitch and shorter decay.
The source MP3 samples are from combat_web and described in WEAPON_AUDIO.txt.
The four processed cues are mono PCM at 44.1 kHz. The recordings retain their
original rights.

The movement and impact cues run on separate animation markers. A dodge skips
contact and a full block replaces it with the existing shared parry clip.
Music loops independently of turn speed. The two volume controls persist on
this browser. Setting either slider to zero mutes that channel.

## Boss attacks

The short mono WAVs in `boss/` combine trimmed transients with pitch shifts,
envelopes, low impact tones and crystal harmonics. The dragon growl uses a
modulated harmonic layer. The mixer follows the sprite's release and contact
markers. Melee swings lead their contact by 190 ms (sabre) or 305 ms (chain).
These times use the animation clock, including at 2× and 4×.

Sources from the project's audio_lab/audio-v2 collection, all CC0 1.0

- [StarNinjas — sword swings and clashes](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes)
- [artisticdude — Summoning Wars swishes](https://opengameart.org/content/swishes-sound-pack)
- [lentikula — Basic Spell Impacts](https://lentikula.itch.io/freecc0-basic-spell-impacts-sfx) for fire, ice and water
- [Still North Media — weapon impacts](https://opengameart.org/node/146863) for wood contact

Additional project recordings include Vareth's fireball and breath, Mordane's
fleet broadside, combat_web/weapon-punch.mp3 and combat_web/boss-centinel-sword.mp3.
These retain their original rights. The CC0 attribution above applies only to
the listed library sources.

Run `node scripts/check-raid-boss-audio.cjs` to check the decoded cues against
the combat timeline for all three speeds, including dodges, blocks and skips.
