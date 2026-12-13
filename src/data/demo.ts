const catalog = [
  ['Signal Archive', ['How a MiniDisc Works', 'The Forgotten Sound of Dial-Up', 'A Tour of the Teletext Lab', 'Inside an Early MP3 Player']],
  ['Night Transit', ['Last train out of Shinjuku', 'Blue Line, after midnight', 'A rainy tram ride through Helsinki']],
  ['Pixel Workshop', ['Making a Game Boy shader', 'Repairing a translucent controller', 'How CRT phosphors work', 'Drawing pixel skies']],
  ['Field Notes', ['Every bird in a city park', 'Along the North Sea coast', 'A field guide to clouds']],
  ['Tape Library', ['Late night FM, volume 03', 'Digital Static (live session)', 'Soft Focus / Morning Edit']],
  ['Kitchen Table', ['Hand-pulled noodles at home', 'A better breakfast sandwich']],
  ['Open Circuit', ['Fixing a 1986 synthesizer', 'The strange history of the sound card']],
  ['Public Domain TV', ['A television studio in 1979', 'Weather graphics through the decades']],
  ['Paper Signal', ['Little magazines from 1998', 'Photocopier zines']],
  ['Soft Focus', ['Building a pinhole camera', 'Scanning old slides']],
  ['Rooftop Maps', ['Reading a city from above', 'Subway maps and negative space']],
  ['The Long Walk', ['An afternoon in Reykjavík', 'Walking the low tide']],
] as const

const topics = [
  ['shortwave radio', 'portable CD players', 'compact cameras', 'teletext', 'DAT recorders', 'handheld TVs', 'mini stereos', 'early sound cards'],
  ['night buses', 'station clocks', 'airport shuttles', 'river ferries', 'local trains', 'cycling routes', 'funiculars', 'night trams'],
  ['LCD contrast', 'CRT scanlines', 'sprite animation', 'palette swaps', 'pixel fonts', 'handheld speakers', 'D-pad contacts', 'cartridge shells'],
  ['winter clouds', 'small city parks', 'pocket gardens', 'shore birds', 'urban moss', 'morning tides', 'woodland paths', 'night skies'],
  ['ambient tapes', 'FM ident reels', 'field recordings', 'late-night jazz', 'demo discs', 'tape loops', 'studio rehearsals', 'synth sessions'],
  ['fresh noodles', 'lemon rice', 'ginger broth', 'chili oil', 'toasted sesame', 'pickled onions', 'sourdough rolls', 'roasted peppers'],
  ['patch bays', 'mixing desks', 'portable amps', 'MIDI clocks', 'reverb units', 'guitar pedals', 'spring tanks', 'small mixers'],
  ['weather maps', 'station IDs', 'local forecasts', 'test cards', 'news intros', 'station sign-offs', 'satellite feeds', 'studio cameras'],
  ['folded zines', 'letterpress flyers', 'photo spreads', 'music newsletters', 'library stamps', 'tiny comics', 'rubber stamps', 'type samples'],
  ['slide film', 'light meters', 'wide lenses', 'pinhole cameras', 'film scanners', 'contact sheets', 'street photos', 'silver prints'],
  ['river crossings', 'train interchanges', 'harbor maps', 'street names', 'elevation maps', 'neighborhood plans', 'tram diagrams', 'station wayfinding'],
  ['boardwalks', 'coastal paths', 'quiet plazas', 'canal bridges', 'market streets', 'seaside towns', 'snowy parks', 'pedestrian tunnels'],
]
const treatments = ['Notes on', 'A weekend with', 'A closer look at', 'An introduction to', 'In the archive:', 'In the field:', 'A practical guide to', 'Revisiting']
const guests = [
  ['Quiet Frame', 'The changing light on a single street'],
  ['Second Shelf', 'Finding used travel guides from 2002'],
  ['Sound Check', 'One microphone, three rooms'],
  ['The Print Room', 'Registration marks explained'],
  ['Lens Bench', 'Cleaning an old viewfinder'],
  ['City Frequency', 'An hour at a community radio station'],
] as const

export function demoHistory() {
  let state = 1401
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const records = []
  for (const year of [2023, 2024, 2025]) {
    const max = year === 2024 ? 366 : 365
    for (let day = 1; day < max - 1; day++) {
      const month = new Date(Date.UTC(year, 0, day + 1)).getUTCMonth()
      if (random() > (year === 2025 ? .62 : .48) && (day < 170 || day > 186)) continue
      const sessions = 2 + Math.floor(random() * (month >= 8 && month <= 10 ? 16 : 9)) + (day === 287 ? 32 : 0)
      for (let i = 0; i < sessions; i++) {
        const guest = i === 0 && (day === 175 || day === 180) ? (year - 2023) * 2 + (day === 175 ? 0 : 1) : -1
        const base = Math.floor(random() ** 2.2 * (year === 2023 ? 8 : year === 2024 ? 10 : 12))
        const channel = guest < 0 ? base : catalog.length + guest
        const [name, titles] = guest < 0 ? catalog[base] : [guests[guest][0], [guests[guest][1]]]
        const longTail = guest < 0 && random() < .61
        const video = longTail ? 5 + Math.floor(random() * 64) : Math.floor(random() ** 1.4 * titles.length)
        const title = longTail ? treatments[Math.floor((video - 5) / 8)] + ' ' + topics[base][(video - 5) % 8] : titles[video]
        const id = 'REPLAY' + String(channel * 100 + video).padStart(5, '0')
        const music = channel === 4
        const hour = random() < .64 ? 16 + Math.floor(random() * 8) : Math.floor(random() * 24)
        const missing = random() < .025
        records.push({
          header: music ? 'YouTube Music' : 'YouTube',
          title: missing ? 'Watched a deleted video' : 'Watched ' + title,
          titleUrl: missing ? undefined : 'https://' + (music ? 'music' : 'www') + '.youtube.com/watch?v=' + id,
          subtitles: missing || random() < .025 ? [] : [{ name, url: 'https://www.youtube.com/channel/UC_REPLAY_DEMO_' + channel }],
          time: new Date(Date.UTC(year, 0, day + 1, hour, Math.floor(random() * 60))).toISOString(),
          products: [music ? 'YouTube Music' : 'YouTube'],
        })
      }
    }
  }
  return records
}
