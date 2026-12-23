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
