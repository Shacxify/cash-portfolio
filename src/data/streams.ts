// Streams shown on /earth. This is the only file to edit to add, remove, or
// reorder streams. The tiles, player, and share links all read from it. The
// write-up and map position for each stream live in stream-info.ts.
//
// Platforms:
//   youtube  videoId (exact stream; changes if the channel restarts it) or
//            channelId (whatever that channel is streaming right now)
//   twitch   channel login name
//   hls      direct .m3u8 URL, such as the Caltrans freeway cameras
//   link     anything that cannot be embedded; the card opens it in a new tab

type StreamBase = {
  /** Used in the share link: /earth?s=<slug> */
  slug: string;
  title: string;
  category: string;
  location: string;
  /** Hex color for the card glow and the page background. */
  accent: string;
  /** Short label drawn on the card when there is no thumbnail (route number, etc). */
  badge?: string;
  /** Optional thumbnail URL that overrides the platform default. */
  thumbnail?: string;
};

export type Stream = StreamBase &
  (
    | { platform: "youtube"; videoId?: string; channelId?: string }
    | { platform: "twitch"; channel: string }
    | { platform: "hls"; url: string }
    | { platform: "link"; url: string }
  );

const AQUARIUM = "Monterey Bay Aquarium";
const parks = (path: string) => `https://video.parks.ca.gov/${path}.stream/playlist.m3u8`;
const caltrans = (path: string) => `https://wzmedia.dot.ca.gov/${path}.stream/playlist.m3u8`;

export const streams: Stream[] = [
  // Monterey Bay Aquarium live cams (youtube.com/@MontereyBayAquarium/streams)
  {
    slug: "jelly-cam",
    title: "Jelly Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#F28C38",
    platform: "youtube",
    videoId: "eQ_foBERmzA",
  },
  {
    slug: "moon-jelly-cam",
    title: "Moon Jelly Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#9DB7FF",
    platform: "youtube",
    videoId: "zL68biE6wAs",
  },
  {
    slug: "kelp-forest-cam",
    title: "Kelp Forest Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#5FA777",
    platform: "youtube",
    videoId: "w3LjpFhySTg",
  },
  {
    slug: "open-sea-cam",
    title: "Open Sea Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#2F7FD1",
    platform: "youtube",
    videoId: "n_GpVsz4nHU",
  },
  {
    slug: "sea-otter-cam",
    title: "Sea Otter Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#C8A27A",
    platform: "youtube",
    videoId: "abbR-Ttd-cA",
  },
  {
    slug: "shark-cam",
    title: "Shark Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#7C93A8",
    platform: "youtube",
    videoId: "tEtg5Kg3voQ",
  },
  {
    slug: "coral-reef-cam",
    title: "Coral Reef Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#FF6F61",
    platform: "youtube",
    videoId: "1VBPxAkaNDU",
  },
  {
    slug: "monterey-bay-cam",
    title: "Monterey Bay Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#6FB7C9",
    platform: "youtube",
    videoId: "fVa6-zCBR7A",
  },
  {
    slug: "penguin-cam",
    title: "African Penguin Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#E8E3D9",
    platform: "youtube",
    videoId: "QWGYS9IOqYc",
  },
  {
    slug: "aviary-cam",
    title: "Aviary Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#D9B25F",
    platform: "youtube",
    videoId: "AWJi0LgyA28",
  },
  {
    slug: "spider-crab-cam",
    title: "Spider Crab Cam",
    category: "Aquarium",
    location: AQUARIUM,
    accent: "#D8553A",
    platform: "youtube",
    videoId: "dzmJXWmA2EM",
  },

  // Caltrans freeway cameras. These flip on and off, so a card can be dark for a while.
  {
    slug: "hwy-17-saratoga-rd",
    title: "HWY 17 at Saratoga Rd",
    category: "Highways",
    location: "Los Gatos",
    accent: "#E1B07E",
    badge: "SR-17",
    platform: "hls",
    url: caltrans("D4/N17_at_Saratoga_Rd"),
  },
  {
    slug: "hwy-17-summit",
    title: "HWY 17 South of the Summit",
    category: "Highways",
    location: "Santa Cruz Mountains",
    accent: "#86A397",
    badge: "SR-17",
    platform: "hls",
    url: caltrans("D5/17SouthoftheSummit"),
  },
  {
    slug: "hwy-17-laurel-curves",
    title: "HWY 17 Laurel Curves",
    category: "Highways",
    location: "Scotts Valley",
    accent: "#7FA66B",
    badge: "SR-17",
    platform: "hls",
    url: caltrans("D5/17atLaurelRd"),
  },
  {
    slug: "bay-bridge-tower",
    title: "Bay Bridge Tower",
    category: "Highways",
    location: "San Francisco",
    accent: "#B7C4D6",
    badge: "I-80",
    platform: "hls",
    url: caltrans("D4/W80_at_SAS_Tower"),
  },
  {
    slug: "hwy-1-half-moon-bay",
    title: "HWY 1 at Capistrano Rd",
    category: "Highways",
    location: "Half Moon Bay",
    accent: "#6FB7C9",
    badge: "SR-1",
    platform: "hls",
    url: caltrans("D4/N1_at_Capistrano_Rd"),
  },
  {
    slug: "hwy-1-moss-landing",
    title: "HWY 1 at Moss Landing",
    category: "Highways",
    location: "Moss Landing",
    accent: "#5E9FB8",
    badge: "SR-1",
    platform: "hls",
    url: caltrans("D5/1atMossLandingRd"),
  },
  {
    slug: "hwy-152-san-luis-reservoir",
    title: "HWY 152 at San Luis Reservoir",
    category: "Highways",
    location: "Pacheco Pass",
    accent: "#D9B25F",
    badge: "SR-152",
    platform: "hls",
    url: caltrans("D10/MER_EB152_SanLuisReservoir"),
  },

  // Wildlife, surf and coast cams from Point Reyes down to San Simeon. YouTube
  // IDs were checked on 2026-12-07; California State Parks streams use parks().
  {
    slug: "sj-falcons-ledge",
    title: "San José City Hall Falcons",
    category: "Wildlife",
    location: "Downtown San José",
    accent: "#E0A458",
    platform: "youtube",
    videoId: "-pp9TisLmLU",
  },
  {
    slug: "sj-falcons-roof",
    title: "City Hall Falcons, Roof",
    category: "Wildlife",
    location: "Downtown San José",
    accent: "#C98B4A",
    platform: "youtube",
    videoId: "RQLhmV6bP6o",
  },
  {
    slug: "calacademy-penguins",
    title: "Penguins, Golden Gate Park",
    category: "Wildlife",
    location: "California Academy of Sciences",
    accent: "#7FB4D6",
    platform: "youtube",
    videoId: "tkh8PmqHEdA",
  },
  {
    slug: "calacademy-penguins-underwater",
    title: "Penguins, Underwater",
    category: "Wildlife",
    location: "California Academy of Sciences",
    accent: "#4F8FC0",
    platform: "youtube",
    videoId: "eFak1bHw6Us",
  },
  {
    slug: "calacademy-coral-reef",
    title: "Philippine Coral Reef",
    category: "Aquarium",
    location: "California Academy of Sciences",
    accent: "#3FC1B0",
    platform: "youtube",
    videoId: "je7nCiZhEJE",
  },
  {
    slug: "farallon-islands",
    title: "Farallon Islands",
    category: "Wildlife",
    location: "30 miles off San Francisco",
    accent: "#8FA3B0",
    platform: "youtube",
    videoId: "fHb0eB9RUgA",
  },
  {
    slug: "pacifica-pier",
    title: "Pacifica Pier",
    category: "Surf",
    location: "Pacifica",
    accent: "#6FA8C7",
    platform: "youtube",
    videoId: "3vqiXAw1Km4",
  },
  {
    slug: "mori-point",
    title: "Mori Point",
    category: "Surf",
    location: "Pacifica",
    accent: "#5C8F7B",
    platform: "youtube",
    videoId: "iQ7XJDXYSMo",
  },
  {
    slug: "linda-mar",
    title: "Linda Mar Surf",
    category: "Surf",
    location: "Pacifica State Beach",
    accent: "#4FA3D1",
    platform: "youtube",
    videoId: "TDcKozRHlKs",
  },
  {
    slug: "santa-cruz-wharf",
    title: "Santa Cruz Wharf",
    category: "Coast",
    location: "Santa Cruz",
    accent: "#D98F5C",
    platform: "hls",
    url: "https://stage-ams.srv.axds.co/stream/adaptive/cencoos/santacruzwharf/hls.m3u8",
  },
  {
    slug: "seacliff-cement-ship",
    title: "Seacliff Cement Ship",
    category: "Coast",
    location: "Seacliff State Beach, Aptos",
    accent: "#B7A07A",
    platform: "hls",
    url: parks("Seacliff/Seacliff"),
  },
  {
    slug: "ano-nuevo-island",
    title: "Año Nuevo Island",
    category: "Wildlife",
    location: "Año Nuevo State Park",
    accent: "#A7B8A0",
    platform: "hls",
    url: parks("AnoNuevo/Island"),
  },
  {
    slug: "ano-nuevo-mainland",
    title: "Año Nuevo Seal Beach",
    category: "Wildlife",
    location: "Año Nuevo State Park",
    accent: "#C2A878",
    platform: "hls",
    url: parks("AnoNuevo/AnoMainLand"),
  },
  {
    slug: "point-reyes-seals",
    title: "Point Reyes Elephant Seals",
    category: "Wildlife",
    location: "Point Reyes National Seashore",
    accent: "#9AA9B5",
    platform: "youtube",
    channelId: "UCt0HMgEk7r3eoq3GzGeZTtA",
    thumbnail: "https://i.ytimg.com/vi/x7NOBjwcdzk/hqdefault.jpg",
  },
  {
    slug: "piedras-blancas-seals",
    title: "Piedras Blancas Seals",
    category: "Wildlife",
    location: "San Simeon",
    accent: "#D2B48C",
    platform: "hls",
    url: parks("Hearst/Piedras"),
  },
  {
    slug: "piedras-blancas-north",
    title: "Piedras Blancas, North Beach",
    category: "Wildlife",
    location: "San Simeon",
    accent: "#BFA27A",
    platform: "hls",
    url: parks("HearstSealcamNorth/NorthBeach"),
  },
  {
    slug: "point-lobos-whalers-cove",
    title: "Point Lobos, Whalers Cove",
    category: "Coast",
    location: "Point Lobos, Carmel",
    accent: "#4E9A8E",
    platform: "hls",
    url: parks("PointLobos/WhalersCove"),
  },
  {
    slug: "big-sur-condors",
    title: "Big Sur Condors",
    category: "Wildlife",
    location: "Big Sur",
    accent: "#8C6B4F",
    platform: "youtube",
    videoId: "2sFs4U7F2-E",
  },
  {
    slug: "san-simeon-condors",
    title: "San Simeon Condors",
    category: "Wildlife",
    location: "San Simeon",
    accent: "#A07B55",
    platform: "youtube",
    videoId: "1u6rKUrUot8",
  },
  {
    slug: "hmb-hummingbirds",
    title: "Hummingbird Feeder",
    category: "Wildlife",
    location: "Half Moon Bay",
    accent: "#D46A8E",
    platform: "youtube",
    channelId: "UCfvrL35lgUvAiAQAOBVYQgw",
    thumbnail: "https://i.ytimg.com/vi/Dj0Or22FUw4/hqdefault.jpg",
  },
  {
    slug: "treasure-island",
    title: "San Francisco Bay",
    category: "City",
    location: "Treasure Island",
    accent: "#6C8EBF",
    platform: "youtube",
    videoId: "BSWhGNXxT9A",
  },
  {
    slug: "bodega-head",
    title: "Bodega Head",
    category: "Coast",
    location: "Bodega Bay",
    accent: "#7D9C8A",
    platform: "youtube",
    videoId: "_hb_VfeOVO4",
  },
];
