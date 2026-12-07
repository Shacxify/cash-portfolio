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
  "sj-falcons-ledge": {
    lat: 37.3379,
    lon: -121.8853,
    timeZone: PT,
    about:
      "The 18th-floor ledge of San José City Hall, where peregrine falcons have nested above downtown since 2007. Outside nesting season the birds still stop by to perch, eat and watch the city.",
    facts: [
      "Peregrines are the fastest animals on Earth, passing 200 mph in a hunting dive.",
      "Nesting usually runs from late winter into June, with eggs laid in a gravel-filled box on the ledge.",
      "The camera is run by the city with the UC Santa Cruz Predatory Bird Research Group, which bands the chicks each year.",
    ],
  },
  "sj-falcons-roof": {
    lat: 37.3379,
    lon: -121.8853,
    timeZone: PT,
    about:
      "The rooftop perch at San José City Hall, the falcons' lookout over downtown. It is the quieter of the falcon cameras and has the widest view of the city.",
    facts: [
      "City Hall's tower stands 18 stories, which to a peregrine is a good stand-in for a cliff.",
      "Peregrines hunt other birds in flight, so a tall perch over open air is where they spend much of the day.",
      "The species was nearly lost in California by 1970 because of DDT and has since recovered.",
    ],
  },
  "calacademy-penguins": {
    lat: 37.7699,
    lon: -122.4661,
    timeZone: PT,
    about:
      "The African penguin colony at the California Academy of Sciences in Golden Gate Park. The birds waddle, preen, squabble over rocks and dive in and out of the pool all day.",
    facts: [
      "African penguins come from the coasts of South Africa and Namibia, where the water is cold but the air is not.",
      "Each bird has its own pattern of chest spots, like a fingerprint.",
      "Feedings are at 10:30 am and 3 pm Pacific.",
    ],
  },
  "calacademy-penguins-underwater": {
    lat: 37.7699,
    lon: -122.4661,
    timeZone: PT,
    about:
      "The same penguin colony seen from below the waterline. Penguins that look clumsy on land turn into fast, agile swimmers here.",
    facts: [
      "Penguins swim with their wings, in the same motion other birds use to fly.",
      "Their black backs and white bellies hide them from above and below in open water.",
      "African penguins are endangered, and the Academy's colony is part of a breeding program for the species.",
    ],
  },
  "calacademy-coral-reef": {
    lat: 37.7699,
    lon: -122.4661,
    timeZone: PT,
    about:
      "The Philippine Coral Reef tank at the California Academy of Sciences, one of the deepest indoor displays of living coral in the world. Schools of bright reef fish move over the coral all day.",
    facts: [
      "The tank holds about 212,000 gallons and is 25 feet deep.",
      "The Philippines sits in the Coral Triangle, the most diverse marine region on Earth.",
      "Corals are animals. Each colony is made of thousands of tiny polyps.",
    ],
  },
  "farallon-islands": {
    lat: 37.6989,
    lon: -123.0034,
    timeZone: PT,
    about:
      "A camera on the lighthouse of Southeast Farallon Island, a rocky wildlife refuge about 30 miles west of the Golden Gate that is closed to the public. Viewers can take turns steering it.",
    facts: [
      "The islands hold the largest seabird breeding colony in the contiguous United States.",
      "Elephant seals breed here in winter, and white sharks gather offshore in the fall.",
      "On a clear day the islands can be seen from San Francisco's Ocean Beach.",
    ],
  },
  "pacifica-pier": {
    lat: 37.6335,
    lon: -122.496,
    timeZone: PT,
    about:
      "Pacifica's long concrete pier and Sharp Park Beach in 4K, with open Pacific swell rolling straight in. Winter storms send waves over the pier deck.",
    facts: [
      "The pier is about a quarter mile long and was built in 1973.",
      "It is a well-known spot for crabbing and for salmon and striped bass fishing.",
      "The beach here is dark sand, which makes the white water stand out.",
    ],
  },
  "mori-point": {
    lat: 37.619,
    lon: -122.499,
    timeZone: PT,
    about:
      "Cliffs and surf at Mori Point in Pacifica, a headland that is part of the Golden Gate National Recreation Area. Good for big swells, fog and sunsets.",
    facts: [
      "The headland is 110 acres of coastal bluff and wetland.",
      "Its ponds are habitat for the threatened California red-legged frog and the endangered San Francisco garter snake.",
      "Gray whales pass close to shore here on their winter and spring migrations.",
    ],
  },
  "linda-mar": {
    lat: 37.5985,
    lon: -122.502,
    timeZone: PT,
    about:
      "Linda Mar, the crescent beach at the south end of Pacifica and the closest gentle surf break to San Francisco. There are surfers in the water almost any hour of daylight.",
    facts: [
      "The south end of the bay is sheltered by Pedro Point, which keeps waves there smaller and friendlier for beginners.",
      "The beach is officially Pacifica State Beach.",
      "The north end picks up more swell and is where the more experienced surfers sit.",
    ],
  },
  "santa-cruz-wharf": {
    lat: 36.9575,
    lon: -122.017,
    timeZone: PT,
    about:
      "A coastal science camera on the Santa Cruz Municipal Wharf, looking over Monterey Bay. It is run for ocean observing, so the view is all water, weather and waves.",
    facts: [
      "The wharf opened in 1914 and is about half a mile long, among the longest wooden piers in the country.",
      "Sea lions haul out on the beams underneath, and you can often hear them from the deck.",
      "The camera belongs to CeNCOOS, the ocean observing network for central and northern California.",
    ],
  },
  "seacliff-cement-ship": {
    lat: 36.9697,
    lon: -121.913,
    timeZone: PT,
    about:
      "Seacliff State Beach in Aptos, aimed at the wreck of the SS Palo Alto, a concrete ship that has been breaking apart in the surf for decades.",
    facts: [
      "The Palo Alto was a concrete tanker built for World War I and finished too late to serve.",
      "It was towed here in 1930 and run as an amusement ship with a dance hall and a pool before a storm cracked the hull.",
      "Winter storms in 2023 destroyed the pier that once led out to it.",
    ],
  },
  "ano-nuevo-island": {
    lat: 37.1083,
    lon: -122.3367,
    timeZone: PT,
    about:
      "A camera on Año Nuevo Island, a small island off the San Mateo coast covered in elephant seals, sea lions and seabirds, with an abandoned light station in the middle. The view moves between angles every half minute. It streams during daylight.",
    facts: [
      "The lighthouse keeper's house was abandoned in 1948, and sea lions now live inside it.",
      "The island is closed to the public and used for research by UC Santa Cruz.",
      "Elephant seal breeding season runs from December through March.",
    ],
  },
  "ano-nuevo-mainland": {
    lat: 37.117,
    lon: -122.329,
    timeZone: PT,
    about:
      "The mainland elephant seal colony at Año Nuevo. In winter the bulls fight for territory and the pups are born on this beach.",
    facts: [
      "A bull northern elephant seal can weigh more than 4,000 pounds.",
      "The species was hunted down to perhaps a few dozen animals by the 1890s and has recovered to well over 100,000.",
      "Some seals carry dye marks so UC Santa Cruz researchers can tell them apart.",
    ],
  },
  "point-reyes-seals": {
    lat: 37.9945,
    lon: -122.972,
    timeZone: PT,
    about:
      "A closed beach by the historic lifeboat station at Chimney Rock in Point Reyes, streamed by The Marine Mammal Center. Wild elephant seals haul out here from December into spring, and rescued animals are sometimes released back to the sea on camera.",
    facts: [
      "Elephant seals returned to Point Reyes in the early 1970s after an absence of more than a century.",
      "The Marine Mammal Center, based in Sausalito, has rescued more than 24,000 marine mammals.",
      "Point Reyes is one of the windiest and foggiest places on the Pacific coast.",
    ],
  },
  "piedras-blancas-seals": {
    lat: 35.663,
    lon: -121.257,
    timeZone: PT,
    about:
      "The elephant seal rookery at Piedras Blancas, just north of San Simeon on Highway 1. Thousands of seals use these beaches, and winter is when the bulls fight and the pups arrive.",
    facts: [
      "The first seals showed up here in 1990. The colony now numbers in the tens of thousands over a year.",
      "Elephant seals dive deeper than almost any other mammal, to around a mile down.",
      "Adults fast the whole time they are on the beach, living off their blubber.",
    ],
  },
  "piedras-blancas-north": {
    lat: 35.666,
    lon: -121.261,
    timeZone: PT,
    about:
      "A second view of the Piedras Blancas elephant seal rookery, on the beach to the north of the main viewing area.",
    facts: [
      "Pups are born black and weigh about 75 pounds, then quadruple their weight in a month of nursing.",
      "Bulls grow the long nose that gives the species its name at around five years old.",
      "The seals come ashore twice a year: once to breed and once to molt.",
    ],
  },
  "point-lobos-whalers-cove": {
    lat: 36.52,
    lon: -121.94,
    timeZone: PT,
    about:
      "Whalers Cove at Point Lobos State Natural Reserve, a sheltered cove of kelp and clear green water just south of Carmel. Sea otters, harbor seals and scuba divers all turn up here.",
    facts: [
      "The cove was a shore whaling station in the 1800s, and a whalers' cabin from that time still stands.",
      "The waters are a protected marine reserve and one of the best-known dive sites in California.",
      "Harbor seals pup on the beaches here in spring.",
    ],
  },
  "big-sur-condors": {
    lat: 36.25,
    lon: -121.75,
    timeZone: PT,
    about:
      "The California condor sanctuary in the mountains above Big Sur, run by the Ventana Wildlife Society. Wild, free-flying condors come in to feed and socialize. The camera is solar powered and shows highlights when it is low on power.",
    facts: [
      "California condors are the largest land birds in North America, with wings spanning about nine and a half feet.",
      "In 1987 only 27 were left alive. There are now several hundred, more than half of them flying free.",
      "Every condor wears a numbered wing tag, so you can look up the bird you are watching.",
    ],
  },
  "san-simeon-condors": {
    lat: 35.7,
    lon: -121.15,
    timeZone: PT,
    about:
      "The Ventana Wildlife Society's second condor release site, in the coastal hills above San Simeon. Young condors are released here to join the central California flock.",
    facts: [
      "Condors do not flap much. They ride rising air and can travel well over 100 miles in a day.",
      "They can live for 60 years and raise only one chick every other year.",
      "Lead poisoning from spent ammunition in carcasses is still the main threat to the species.",
    ],
  },
  "hmb-hummingbirds": {
    lat: 37.4636,
    lon: -122.4286,
    timeZone: PT,
    about:
      "A backyard hummingbird feeder in Half Moon Bay, streaming around the clock. Anna's hummingbirds live on this coast all year, so there is nearly always someone at the feeder in daylight.",
    facts: [
      "Anna's hummingbirds do not migrate, which is unusual for a hummingbird this far north.",
      "Their hearts can beat more than 1,000 times a minute.",
      "The male's throat looks dark until it catches the light, then flashes bright pink.",
    ],
  },
  "treasure-island": {
    lat: 37.817,
    lon: -122.372,
    timeZone: PT,
    about:
      "A moving camera on Treasure Island in the middle of San Francisco Bay. It sweeps across the downtown skyline, the Bay Bridge, Alcatraz and the Golden Gate.",
    facts: [
      "Treasure Island is artificial, built from bay fill for the 1939 world's fair.",
      "The western span of the Bay Bridge is lit at night by thousands of LEDs.",
      "Fog usually comes through the Golden Gate in the late afternoon in summer.",
    ],
  },
  "bodega-head": {
    lat: 38.316,
    lon: -123.071,
    timeZone: PT,
    about:
      "Horseshoe Cove at Bodega Head on the Sonoma coast, seen from the UC Davis Bodega Marine Laboratory. A wild, rocky cove with heavy surf and seabirds.",
    facts: [
      "The lab has studied this stretch of coast since the 1960s.",
      "Bodega Head sits on the Pacific Plate, on the far side of the San Andreas Fault from the mainland.",
      "This coast has some of the strongest spring upwelling in California, which is why the water is so cold and so full of life.",
    ],
  },
};
