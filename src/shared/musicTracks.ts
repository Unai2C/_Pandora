// Durations measured from the bundled MP3 frames.
export const MUSIC_TRACKS = [
  {
    "src": "assets/sounds/Pangea_music.mp3",
    "seconds": 142.848
  },
  {
    "src": "assets/sounds/Pangea_extra1.mp3",
    "seconds": 166.704
  },
  {
    "src": "assets/sounds/Pangea_extra2.mp3",
    "seconds": 160.008
  }
] as const
// Plays on a loop while a Zeno horde is on the field, in place of the playlist.
export const HORDE_TRACK = {"src":"assets/sounds/Zeno at the Gates (Heavy Mix) (1).mp3","seconds":76.848} as const
export const CELEBRATION_TRACK = {"src":"assets/sounds/Pangea_celebration.mp3","seconds":52.464} as const
