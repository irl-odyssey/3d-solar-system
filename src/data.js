// Scene sizes, positions and colors are illustrative, not physical measurements.
// Each planet is a destination; each spacecraft orbiting it is a mission entry.

const nasa = (path) => `https://science.nasa.gov/${path}/`;

export const sun = {
  id: 'sun',
  name: 'Sun',
  label: 'SOLAR SYSTEM',
  description: 'The star at the center of it all. The Sun holds almost all the mass in our solar system and its light reaches Earth about eight minutes after leaving the surface.',
  href: nasa('sun'),
};

export const planets = [
  {
    id: 'mercury', name: 'Mercury', kind: 'TERRESTRIAL PLANET', ring: 'inner',
    radius: 1.0, color: '#a9a29a', accent: '#c9c2b8', surface: 'rocky',
    description: 'Small, rocky and closest to the Sun. Without a substantial atmosphere to hold heat, Mercury swings between scorching days and intensely cold nights.',
    distance: '0.39 AU', year: '88 Earth days', day: '59 Earth days', href: nasa('mercury'),
    missions: [
      { slug: 'mariner-10', name: 'Mariner 10', craft: 'probe', agency: 'NASA', when: '1974-1975', href: nasa('mission/mariner-10'),
        summary: 'The first spacecraft to visit Mercury. Three flybys revealed a heavily cratered surface and a surprising magnetic field.' },
      { slug: 'messenger', name: 'MESSENGER', craft: 'orbiter', agency: 'NASA', when: '2011-2015 in orbit', href: nasa('mission/messenger'),
        summary: 'The first spacecraft to orbit Mercury. It mapped the whole planet and found evidence of water ice in permanently shadowed polar craters.' },
      { slug: 'bepicolombo', name: 'BepiColombo', craft: 'orbiter', agency: 'ESA / JAXA', when: 'Launched 2018', href: nasa('mission/bepicolombo'),
        summary: 'Two orbiters that travelled to Mercury together, built to study its surface, interior and magnetic environment from complementary orbits.' },
    ],
  },
  {
    id: 'venus', name: 'Venus', kind: 'TERRESTRIAL PLANET', ring: 'inner',
    radius: 1.5, color: '#e5bb83', accent: '#f4c98a', surface: 'cloudy', atmosphere: '#ffd59a',
    description: 'Wrapped in thick clouds, Venus is the hottest planet. Its dense carbon dioxide atmosphere traps heat, and it rotates in the opposite direction to most planets.',
    distance: '0.72 AU', year: '225 Earth days', day: '243 Earth days', href: nasa('venus'),
    missions: [
      { slug: 'mariner-2', name: 'Mariner 2', craft: 'probe', agency: 'NASA', when: '1962', href: nasa('mission/mariner-2'),
        summary: 'The first successful flyby of another planet. Its measurements showed that the surface of Venus is extremely hot.' },
      { slug: 'magellan', name: 'Magellan', craft: 'orbiter', agency: 'NASA', when: '1990-1994 in orbit', href: nasa('mission/magellan'),
        summary: 'Used radar to see through the clouds and map almost the entire surface of Venus, revealing volcanoes and lava plains.' },
      { slug: 'akatsuki', name: 'Akatsuki', craft: 'orbiter', agency: 'JAXA', when: 'Orbit from 2015', href: nasa('mission/akatsuki'),
        summary: 'A climate orbiter that studied the Venusian atmosphere, including winds that circle the planet far faster than it rotates.' },
    ],
  },
  {
    id: 'earth', name: 'Earth', kind: 'TERRESTRIAL PLANET', ring: 'inner',
    radius: 1.6, color: '#71b9d1', accent: '#5eead4', surface: 'earth', atmosphere: '#7dd3fc',
    description: 'Our pale blue home. Liquid oceans cover about 71% of its surface, and a thin atmosphere shelters the only life we know of in the universe.',
    distance: '1.00 AU', year: '365.25 days', day: '~24 hours', href: nasa('earth'),
    missions: [
      { slug: 'hubble', name: 'Hubble', craft: 'telescope', agency: 'NASA / ESA', when: 'Launched 1990', href: nasa('mission/hubble'),
        summary: 'A space telescope in low Earth orbit, serviced by astronauts five times, whose observations reshaped our picture of the universe.' },
      { slug: 'landsat-9', name: 'Landsat 9', craft: 'orbiter', agency: 'NASA / USGS', when: 'Launched 2021', href: nasa('mission/landsat-9'),
        summary: 'Continues the Landsat record of Earth images that began in 1972, tracking forests, farms, cities, water and ice.' },
    ],
  },
  {
    id: 'mars', name: 'Mars', kind: 'TERRESTRIAL PLANET', ring: 'inner',
    radius: 1.2, color: '#d78562', accent: '#fb923c', surface: 'rocky',
    description: 'A rusty world with a watery past. Mars has polar ice caps, vast canyons and Olympus Mons, the largest volcano in the solar system.',
    distance: '1.52 AU', year: '687 Earth days', day: '24 h 37 min', href: nasa('mars'),
    missions: [
      { slug: 'viking-1', name: 'Viking 1', craft: 'lander', agency: 'NASA', when: 'Landed 1976', href: nasa('mission/viking-1'),
        summary: 'The first US spacecraft to land successfully on Mars and return images and data from the surface.' },
      { slug: 'mars-reconnaissance-orbiter', name: 'Mars Reconnaissance Orbiter', craft: 'orbiter', agency: 'NASA', when: 'In orbit since 2006', href: nasa('mission/mars-reconnaissance-orbiter'),
        summary: 'Photographs Mars in fine detail and relays data from surface missions back to Earth.' },
      { slug: 'maven', name: 'MAVEN', craft: 'orbiter', agency: 'NASA', when: 'Arrived 2014', href: nasa('mission/maven'),
        summary: 'Studies the upper atmosphere of Mars to understand how the planet lost much of its air and water to space.' },
      { slug: 'curiosity', name: 'Curiosity', craft: 'rover', agency: 'NASA', when: 'Landed 2012', href: nasa('mission/msl-curiosity'),
        summary: 'A rover exploring Gale Crater, where it found evidence that ancient Mars could have supported microbial life.' },
      { slug: 'perseverance', name: 'Perseverance', craft: 'rover', agency: 'NASA', when: 'Landed 2021', href: nasa('mission/mars-2020-perseverance'),
        summary: 'A rover collecting rock samples in Jezero Crater, an ancient lake bed. It carried the Ingenuity helicopter.' },
    ],
  },
  {
    id: 'jupiter', name: 'Jupiter', kind: 'GAS GIANT', ring: 'outer',
    radius: 3.2, color: '#d7b79a', accent: '#fcd34d', surface: 'gas',
    description: 'The giant of the family. Jupiter is more massive than all the other planets combined, with cloud bands and a Great Red Spot that is a long-lived storm.',
    distance: '5.20 AU', year: '11.86 Earth years', day: '~10 hours', href: nasa('jupiter'),
    missions: [
      { slug: 'galileo', name: 'Galileo', craft: 'dish', agency: 'NASA', when: '1995-2003 in orbit', href: nasa('mission/galileo'),
        summary: 'The first spacecraft to orbit Jupiter. It dropped a probe into the atmosphere and found signs of an ocean under Europa’s ice.' },
      { slug: 'juno', name: 'Juno', craft: 'orbiter', agency: 'NASA', when: 'In orbit since 2016', href: nasa('mission/juno'),
        summary: 'Flies over Jupiter’s poles to study its interior, magnetic field and deep atmosphere.' },
      { slug: 'europa-clipper', name: 'Europa Clipper', craft: 'orbiter', agency: 'NASA', when: 'Launched 2024', href: nasa('mission/europa-clipper'),
        summary: 'On its way to Jupiter to investigate whether the ocean beneath Europa’s icy shell could support life.' },
    ],
  },
  {
    id: 'saturn', name: 'Saturn', kind: 'GAS GIANT', ring: 'outer',
    radius: 2.7, color: '#e4cd9d', accent: '#facc15', surface: 'gas', rings: true,
    description: 'An unmistakable silhouette. Saturn’s rings are made mostly of countless pieces of ice, from tiny grains to much larger chunks.',
    distance: '9.58 AU', year: '29.45 Earth years', day: '~10.7 hours', href: nasa('saturn'),
    missions: [
      { slug: 'pioneer-11', name: 'Pioneer 11', craft: 'dish', agency: 'NASA', when: '1979 flyby', href: nasa('mission/pioneer-11'),
        summary: 'The first spacecraft to fly past Saturn, scouting the path later used by the Voyager probes.' },
      { slug: 'cassini', name: 'Cassini-Huygens', craft: 'dish', agency: 'NASA / ESA / ASI', when: '2004-2017 in orbit', href: nasa('mission/cassini'),
        summary: 'Orbited Saturn for 13 years and delivered the Huygens probe to Titan before a final plunge into the planet.' },
    ],
  },
  {
    id: 'uranus', name: 'Uranus', kind: 'ICE GIANT', ring: 'outer',
    radius: 2.1, color: '#9ad9db', accent: '#67e8f9', surface: 'cloudy', atmosphere: '#a5f3fc', tilt: Math.PI / 2,
    description: 'A world tipped on its side. Uranus has an extreme axial tilt, and methane in its atmosphere gives the planet its pale blue-green color.',
    distance: '19.2 AU', year: '84 Earth years', day: '~17 hours', href: nasa('uranus'),
    missions: [
      { slug: 'voyager-2-uranus', name: 'Voyager 2', craft: 'dish', agency: 'NASA', when: '1986 flyby', href: nasa('mission/voyager-2'),
        summary: 'The only spacecraft to visit Uranus. It discovered new moons and rings during a brief flyby.' },
    ],
  },
  {
    id: 'neptune', name: 'Neptune', kind: 'ICE GIANT', ring: 'outer',
    radius: 2.0, color: '#648edb', accent: '#93a8ff', surface: 'cloudy', atmosphere: '#93c5fd',
    description: 'The outermost planet, far from the Sun’s warmth. Neptune’s atmosphere hosts powerful winds, and one orbit takes about 165 Earth years.',
    distance: '30.1 AU', year: '165 Earth years', day: '~16 hours', href: nasa('neptune'),
    missions: [
      { slug: 'voyager-2-neptune', name: 'Voyager 2', craft: 'dish', agency: 'NASA', when: '1989 flyby', href: nasa('mission/voyager-2'),
        summary: 'The only spacecraft to visit Neptune. It photographed the Great Dark Spot and geysers on the moon Triton.' },
    ],
  },
];
