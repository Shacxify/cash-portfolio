// The write-up, facts and map position shown under an expanded stream on
// /earth, keyed by the stream's slug in streams.ts. A stream with no entry
// here still works: its info section shows the basics only.

export type StreamInfo = {
  about: string;
  facts: string[];
  /** Camera position. Highway positions are approximate. */
  lat: number;
  lon: number;
  timeZone: string;
};

const PT = "America/Los_Angeles";
const AQUARIUM = { lat: 36.6183, lon: -121.9018, timeZone: PT };

export const streamInfo: Record<string, StreamInfo> = {
  "jelly-cam": {
    ...AQUARIUM,
    about:
      "Pacific sea nettles drifting through open water. Their golden-orange bells pulse slowly while long tentacles and frilly mouth-arms trail behind, which makes this one of the calmest streams to leave on.",
    facts: [
      "Sea nettles hunt by drifting: prey that brushes a tentacle is stung, then passed up to the mouth.",
      "The tank is a kreisel, a rounded tank with a gentle circular current that keeps the jellies suspended and away from the walls.",
      "A jelly has no brain, heart or bones. A loose net of nerves runs the whole animal.",
    ],
  },
  "moon-jelly-cam": {
    ...AQUARIUM,
    about:
      "Moon jellies, pale and nearly see-through, glowing against a deep blue backdrop. They move with slow pulses of the bell and a short fringe of fine tentacles.",
    facts: [
      "The four horseshoe shapes you can see through the bell are the jelly's reproductive organs.",
      "Moon jellies feed on plankton that sticks to mucus on the bell and is swept toward the mouth.",
      "Like all jellies, they are mostly water.",
    ],
  },
  "kelp-forest-cam": {
    ...AQUARIUM,
    about:
      "A living kelp forest, 28 feet tall, with leopard sharks, rockfish and a school of sardines moving through swaying giant kelp. Sunlight comes in through the open top and seawater is pumped in from the bay outside.",
    facts: [
      "It was the first exhibit to grow a living kelp forest indoors, and is one of the tallest aquarium exhibits in the world.",
      "Giant kelp is among the fastest-growing organisms on Earth and is an alga, not a plant.",
      "A surge machine keeps the water moving, which the kelp needs to take in nutrients.",
    ],
  },
  "open-sea-cam": {
    ...AQUARIUM,
    about:
      "The aquarium's largest exhibit: more than a million gallons of open water behind a 90-foot window. Sea turtles, tuna and sharks cruise past while a school of sardines turns and flashes as one.",
    facts: [
      "The tank has no visible corners, so the animals see open blue water in every direction.",
      "Sardines school for safety. Moving together makes it hard for a predator to pick out one fish.",
      "Tuna are warm-bodied fish built for speed, and they never stop swimming.",
    ],
  },
  "sea-otter-cam": {
    ...AQUARIUM,
    about:
      "Southern sea otters grooming, playing and diving. The otters here were rescued and could not be returned to the wild, and some have raised stranded pups as surrogate mothers.",
    facts: [
      "Sea otters have the densest fur of any animal, with up to a million hairs per square inch. It is what keeps them warm, since they have no blubber.",
      "An otter eats roughly a quarter of its body weight every day.",
      "They are one of the few animals that use tools, cracking shellfish open on rocks.",
    ],
  },
  "shark-cam": {
    ...AQUARIUM,
    about:
      "The sharks and rays of Monterey Bay: sevengill sharks, leopard sharks and spiny dogfish gliding past bat rays and big sturgeon over a rocky reef and sandy floor.",
    facts: [
      "Most sharks have five gill slits on each side. The sevengill, as the name says, has seven.",
      "Leopard sharks are common in California bays and are harmless to people.",
      "Bat rays feed by flapping their wings to uncover clams and crabs buried in the sand.",
    ],
  },
  "coral-reef-cam": {
    ...AQUARIUM,
    about:
      "A tropical reef in full color, with reef fishes weaving between corals. It is the brightest and busiest of the aquarium's streams.",
    facts: [
      "A coral is an animal: a colony of tiny polyps that builds a shared limestone skeleton.",
      "Reef-building corals get most of their food from algae living inside their tissue, which is also where their color comes from.",
      "Coral reefs cover a tiny share of the seafloor but are home to a large share of ocean species.",
    ],
  },
  "monterey-bay-cam": {
    ...AQUARIUM,
    about:
      "The view from the aquarium's decks out over Monterey Bay. Watch the kelp beds and rocks for sea otters, harbor seals, sea lions and seabirds, and the horizon for the occasional whale spout.",
    facts: [
      "The bay is part of the Monterey Bay National Marine Sanctuary, one of the largest protected ocean areas in the United States.",
      "Just offshore the seafloor drops into Monterey Canyon, a submarine canyon comparable in scale to the Grand Canyon.",
      "The aquarium stands on Cannery Row, on the site of a former sardine cannery.",
    ],
  },
  "penguin-cam": {
    ...AQUARIUM,
    about:
      "A colony of African penguins waddling, preening and diving. They come from the coasts of southern Africa, not from the ice, and are among the most threatened penguins in the world.",
    facts: [
      "Every African penguin has its own pattern of black spots on its chest, as individual as a fingerprint.",
      "Their loud braying call earned them the nickname jackass penguin.",
      "Penguins cannot fly, but underwater they use their wings exactly as if they were flying.",
    ],
  },
  "aviary-cam": {
    ...AQUARIUM,
    about:
      "Shorebirds on a stretch of sandy beach and salt marsh, probing the sand and wading in the shallows. Many of the birds here were rescued and could not survive on their own in the wild.",
    facts: [
      "Each shorebird's bill is shaped for its food: long bills probe deep in mud, short ones pick from the surface.",
      "Western snowy plovers nest on open sand, where their eggs are almost perfectly camouflaged.",
      "Many shorebirds migrate thousands of miles between breeding and wintering grounds.",
    ],
  },
  "spider-crab-cam": {
    ...AQUARIUM,
    about:
      "Japanese spider crabs stepping slowly across a deep-sea floor. They are the largest crabs on Earth and live in the cold, deep waters off Japan.",
    facts: [
      "Their legs can span about 12 feet from claw to claw, the widest of any arthropod.",
      "Like all crabs they grow by molting, backing out of the old shell and waiting for the new one to harden.",
      "They are thought to be among the longest-lived crabs.",
    ],
  },
  "hwy-17-saratoga-rd": {
    lat: 37.2226,
    lon: -121.9797,
    timeZone: PT,
    about:
      "Highway 17 at Saratoga-Los Gatos Road (Highway 9) in Los Gatos, where the freeway leaves Silicon Valley and starts its climb into the Santa Cruz Mountains.",
    facts: [
      "Highway 17 is the main road between San Jose and Santa Cruz, so this camera shows the commute on weekdays and the beach traffic on summer weekends.",
      "The road ahead climbs over the mountains to the coast in about 26 miles.",
      "Caltrans runs the camera for traffic monitoring, so it can go offline without notice.",
    ],
  },
  "hwy-17-summit": {
    lat: 37.132,
    lon: -121.977,
    timeZone: PT,
    about:
      "Highway 17 just south of the summit at Patchen Pass, the high point of the road through the Santa Cruz Mountains, among redwoods and often in fog.",
    facts: [
      "The summit sits at about 1,800 feet and marks the line between Santa Clara and Santa Cruz counties.",
      "Weather here is often very different from the valley on either side: fog, rain and sometimes snow.",
      "From here the road drops toward Scotts Valley and Santa Cruz.",
    ],
  },
  "hwy-17-laurel-curves": {
    lat: 37.1185,
    lon: -121.964,
    timeZone: PT,
    about:
      "Highway 17 at Laurel Road, on the stretch of tight downhill bends known as the Laurel Curve, one of the twistiest parts of the mountain crossing.",
    facts: [
      "The curves are tighter than the rest of the highway, and this stretch is known for crashes when the road is wet.",
      "Laurel was once a railroad town on the line between Los Gatos and Santa Cruz.",
      "Wildlife crossings have been built under the highway here for mountain lions and deer.",
    ],
  },
  "bay-bridge-tower": {
    lat: 37.8147,
    lon: -122.3585,
    timeZone: PT,
    about:
      "The eastern span of the San Francisco-Oakland Bay Bridge, seen from near its single white tower. Interstate 80 crosses here between Oakland and Yerba Buena Island.",
    facts: [
      "The span opened in 2013 and is a self-anchored suspension bridge: its main cable is anchored to the deck itself.",
      "The tower stands 525 feet tall.",
      "The Bay Bridge carries more traffic than the Golden Gate Bridge.",
    ],
  },
  "hwy-1-half-moon-bay": {
    lat: 37.5036,
    lon: -122.481,
    timeZone: PT,
    about:
      "Highway 1 at Capistrano Road, by Pillar Point Harbor just north of Half Moon Bay, on the San Mateo County coast.",
    facts: [
      "The big-wave surf break Mavericks is just offshore, past Pillar Point.",
      "The harbor is a working fishing port where boats sell crab and fish from the dock.",
      "This coast is often under a marine layer, so expect gray mornings.",
    ],
  },
  "hwy-1-moss-landing": {
    lat: 36.801,
    lon: -121.785,
    timeZone: PT,
    about:
      "Highway 1 at Moss Landing, a fishing harbor at the middle of Monterey Bay, with the power plant stacks that mark it from miles away.",
    facts: [
      "Monterey Canyon begins right at the harbor mouth, which brings deep water close to shore.",
      "Elkhorn Slough, next to the highway, is one of the best places in California to see sea otters.",
      "The Monterey Bay Aquarium Research Institute is based here.",
    ],
  },
  "hwy-152-san-luis-reservoir": {
    lat: 37.063,
    lon: -121.1,
    timeZone: PT,
    about:
      "Highway 152 along San Luis Reservoir, east of Pacheco Pass on the way from the coast ranges down to the Central Valley.",
    facts: [
      "San Luis is one of the largest off-stream reservoirs in the United States, filled by pumping water in from the Delta.",
      "Its water level tells you a lot about the state's water year: brimming in wet years, ringed with bare shoreline in dry ones.",
      "The pass is known for strong winds, and for green hills in spring that turn gold by summer.",
    ],
  },
};
