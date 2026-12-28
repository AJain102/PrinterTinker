import { fusionModels } from './fusion-models.ts';

export type Kind = 'Fixes a problem' | 'Gift' | 'Fidget' | 'Community' | 'Team';

export interface Photo {
  src: string;
  alt: string;
  /** CSS object-position, for photos whose subject is off centre. */
  pos?: string;
  /** Show all of it instead of filling the frame, for things that reach the photo's edges. */
  whole?: boolean;
}

export interface Project {
  slug: string;
  name: string;
  kind: Kind;
  line: string;
  body: string[];
  /** Software, material and hours in one line. Said here once, so leave them out of `body`. */
  facts: string;
  /** Gets the large page and a large picture on the Projects page. */
  story?: boolean;
  /** The slug of a version before or after it. */
  see?: string;
  /** Some team projects have none yet. */
  photos: Photo[];
  video?: { src: string; alt: string };
  /** Colour of the filament it was printed in. Absent when there is no 3D file. */
  model?: { color: string; up?: 'y' };
}

const white = '#f3f2ec';
const gray = '#aeb4b8';
const yellow = '#f0b51d';
const green = '#17b052';

export const projects: Project[] = [
  {
    slug: 'jss-temple',
    story: true,
    name: 'Miniature Jain temple',
    kind: 'Community',
    line: 'Made for the Jain Society of Seattle.',
    body: [
      'They use it to hold a deity figurine at community events. I modeled all of it from scratch: the dome and its stacked finial, the columns, the scalloped arch, the stepped base and the four corner spires.',
      'After printing, it was dressed up with gold trim, strings of pearls and flowers.',
    ],
    facts: 'Fusion 360, nine CAD files, white PLA. 5 days to design and 6 days to print.',
    photos: [
      { src: 'temple-print1', alt: 'White printed temple with a domed roof, four columns and a stepped base', pos: '50% 25%' },
      { src: 'temple-print2', alt: 'The finished temple at an event, decorated with gold trim and flowers, holding a small deity figurine', pos: '50% 60%' },
      { src: 'temple-cad7', alt: 'The whole temple in Fusion 360, seen from above at an angle' },
      { src: 'temple-cad2', alt: 'The scalloped arch, columns and stepped base in Fusion 360' },
    ],
    model: { color: white, up: 'y' },
  },
  {
    slug: 'laptop-stand',
    story: true,
    name: 'Folding laptop stand',
    kind: 'Fixes a problem',
    line: 'In daily use for more than six months.',
    body: [
      'An X-frame that opens like scissors, locks at a set height and folds flat for storage.',
      'The locking joints needed precise tolerances, because they have to click firmly and still fold. None of them has failed so far.',
    ],
    facts: 'Fusion 360, white PLA. 2 days to design, about 2 hours to print.',
    photos: [
      { src: 'stand-print5', alt: 'The stand holding up a laptop, seen from the front with the X-frame underneath' },
      { src: 'stand-print2', alt: 'The stand opened up on a white desk', pos: '50% 60%' },
      { src: 'stand-print3', alt: 'The stand folded flat', pos: '50% 60%' },
      { src: 'stand-print1', alt: 'The open stand from the back, showing the X-frame', pos: '50% 55%' },
    ],
    model: { color: white },
  },
  {
    slug: 'airpods-case',
    name: 'AirPods 4 case',
    kind: 'Fixes a problem',
    line: 'Built around the exact size of the charging case.',
    body: [
      'A two-piece hinged shell with green guards on the corners.',
      'The diagonal texture on the outside gives it grip. There is a cutout for the charging port and a loop for a keychain.',
    ],
    facts: 'Fusion 360, white and green PLA. A day to design, an hour and a half to print.',
    photos: [
      { src: 'airpod-print4', alt: 'White case with green corner guards next to a pair of AirPods', pos: '50% 40%' },
      { src: 'airpod-print3', alt: 'The closed case standing up on concrete', pos: '50% 60%' },
      { src: 'airpod-print1', alt: 'The case open, showing the shaped inside', pos: '40% 58%' },
      { src: 'airpod-print2', alt: 'The case lying next to a pair of AirPods', pos: '50% 38%' },
      { src: 'airpod-cad2', alt: 'CAD model of the lower shell, showing the diagonal texture and keychain loop' },
    ],
    model: { color: white },
  },
  {
    slug: 'mom-gift',
    name: 'MOM shadow box',
    kind: 'Gift',
    line: 'A Mother’s Day gift.',
    body: [
      'Each letter is a shadow box filled with flowers, leaves and butterflies. In the middle of the O there is a heart, with a mother and child inside it.',
      'The colors are separate printed layers. Stacked together, they give the picture real depth.',
    ],
    facts: 'Fusion 360 and TinkerCAD, PLA in blue, red, yellow and white. 3 days to design, about 4 hours to print.',
    photos: [{ src: 'momgift-print1', alt: 'The word MOM in blue letters filled with layered flowers, with a mother and child in the O', whole: true }],
    model: { color: '#2b87ab' },
  },
  {
    slug: 'cable-winder',
    name: 'Cable winder',
    kind: 'Fixes a problem',
    line: 'Snaps shut around the cable and leaves both ends out.',
    body: [
      'An S-shaped divider inside a hinged case guides the cable as it winds, so it doesn’t tangle. Both ends stay within reach.',
      'It snaps shut with a click, opens with one hand and is small enough to throw in any bag.',
    ],
    facts: 'Fusion 360 and TinkerCAD, gray PLA. A day to design, 1 h 40 min to print.',
    photos: [
      { src: 'cable-print3', alt: 'The winder open with a white cable wrapped around its S-shaped core', pos: '50% 60%' },
      { src: 'cable-print5', alt: 'The closed winder with both cable ends sticking out', pos: '50% 50%' },
      { src: 'cable-print2', alt: 'The winder half open with a cable inside', pos: '50% 62%' },
      { src: 'cable-print1', alt: 'The winder with the cable pulled out in a loop', pos: '50% 50%' },
      { src: 'cable-cad1', alt: 'CAD model of the open winder, showing the S-shaped divider' },
    ],
    video: { src: 'cable-winding', alt: 'Pulling both ends of a cable through the winder' },
    model: { color: gray },
  },
  {
    slug: 'phone-stand-v2',
    see: 'phone-stand-v1',
    story: true,
    name: 'Phone stand V2',
    kind: 'Fixes a problem',
    line: 'Adjustable version of V1.',
    body: [
      'V1 had one fixed angle. For V2 I started over and gave it a ratcheted base that locks at several angles.',
      'It is also wider, so bigger phones fit. The adjustable hinge is why it took five hours to design instead of two.',
    ],
    facts: 'Fusion 360, white PLA. An hour to print.',
    photos: [
      { src: 'phoneV2-print2', alt: 'White adjustable stand showing the row of ratchet slots', pos: '50% 55%' },
      { src: 'phoneV2-print1', alt: 'The stand holding a phone in a blue case', pos: '50% 50%' },
      { src: 'phoneV2-cad1', alt: 'CAD model from the side, showing the ratchet teeth in the base' },
    ],
    model: { color: white },
  },
  {
    slug: 'phone-stand-v1',
    see: 'phone-stand-v2',
    story: true,
    name: 'Phone stand V1',
    kind: 'Fixes a problem',
    line: 'Charges a phone and an Apple Watch in one spot.',
    body: [
      'The phone rests on the front and its cable runs through a slot. A second hole holds an Apple Watch charger, so both can charge at once.',
      'The angle is fixed. That is what I changed in V2.',
    ],
    facts: 'TinkerCAD, gray PLA. 2 hours to draw, 45 minutes to print.',
    photos: [
      { src: 'phone-print2', alt: 'Gray stand holding a phone, with a charging cable through the back', pos: '50% 60%' },
      { src: 'phone-print4', alt: 'The stand from the side with its charging cable', pos: '50% 45%' },
      { src: 'phone-print1', alt: 'The stand holding a phone outdoors on a stone ledge' },
    ],
    model: { color: gray },
  },
  {
    slug: 'key-holder',
    story: true,
    name: 'House key holder',
    kind: 'Gift',
    line: 'A housewarming gift with the owners’ names on the roof.',
    body: [
      'A house that hangs on the wall from one screw. The names run along the roofline, and “Home” is raised in a second color.',
      'The key hooks swing out when you need them and fold back in when you don’t. Any name can go on the roof.',
    ],
    facts: 'Fusion 360, gray and yellow PLA. A day to design, an hour and a half to print.',
    photos: [
      { src: 'keyholder-print1', alt: 'Gray house-shaped key holder with Home in yellow script and its hooks folded out' },
      { src: 'keyholder-print2', alt: 'The key holder with its hooks folded flat', pos: '50% 60%' },
    ],
    model: { color: gray },
  },
  {
    slug: 'worm-fidget',
    story: true,
    name: 'Worm morph fidget',
    kind: 'Fidget',
    line: 'Squeeze it flat, round or oval.',
    body: [
      'The first version printed as one piece and would not flex. I redesigned it as separate pieces that connect, each marked with a number or letter, and that version bends.',
    ],
    facts: 'Fusion 360, blue and red PLA. 3 hours to print.',
    photos: [
      { src: 'morfwormfidge-print2', alt: 'Red and blue woven fidget squashed into a round disc', pos: '50% 50%' },
      { src: 'morfwormfidge-print1', alt: 'The same fidget stretched into a long oval', pos: '50% 60%' },
    ],
    video: { src: 'worm-morphing', alt: 'Hands squeezing the fidget into different shapes' },
    model: { color: '#2b87ab' },
  },
  {
    slug: 'spiral-fidget',
    name: 'Spiral cones',
    kind: 'Fidget',
    line: 'The first thing I ever designed in Fusion 360.',
    body: [
      'Two spiral cones, one solid and one hollow, that fit together and slide right through each other.',
      'It was how I got started with lofts, sweeps and curved shapes in CAD.',
    ],
    facts: 'Fusion 360, green PLA. 3 hours to design.',
    photos: [
      { src: 'spiral-print1', alt: 'Two green spiral cones side by side, one solid and one hollow', pos: '50% 50%' },
      { src: 'spiral-print2', alt: 'The two cones screwed together into one', pos: '50% 60%' },
    ],
    model: { color: green },
  },
  {
    slug: 'head-scratcher',
    name: 'Head scratcher',
    kind: 'Fidget',
    line: 'The metal one from the store, but 3D printed.',
    body: [
      'A long handle with thin arms that flex slightly, which is what gives you the tingling feeling.',
      'The handle and the arms print separately and then connect.',
    ],
    facts: 'Fusion 360, yellow PLA. 2 h 10 min to print.',
    photos: [
      { src: 'scratcher-print1', alt: 'Yellow head scratcher standing on the tips of its thin arms', pos: '50% 60%' },
      { src: 'scratcher-cad3', alt: 'CAD model of the separate arms laid out in a row' },
    ],
    model: { color: yellow },
  },
  {
    slug: 'desk-organizer',
    name: 'Desk organizer',
    kind: 'Fixes a problem',
    line: 'Pens, pencils and scissors in one six-sided body.',
    body: [
      'Round holes for pens and pencils, and square sections for scissors and everything else.',
    ],
    facts: 'Fusion 360, white PLA. Designed and finished in one day.',
    photos: [
      { src: 'organizer-print1', alt: 'White organizer full of highlighters, pens and blue scissors', pos: '50% 60%' },
      { src: 'organizer-print2', alt: 'The organizer tipped on its side on a desk', pos: '50% 50%' },
      { src: 'organizer-cad1', alt: 'CAD model from above, showing the round and square compartments' },
    ],
    model: { color: white },
  },
  {
    slug: 'headphone-hook',
    name: 'Headphone hook',
    kind: 'Fixes a problem',
    line: 'Holds headphones flat against the wall.',
    body: [
      'A flat back that sits against the wall, and a curved arm that holds the headband without scratching it.',
    ],
    facts: 'TinkerCAD, green PLA.',
    photos: [
      { src: 'headphone-print2', alt: 'Bright green hook on a gray wall', pos: '50% 40%' },
      { src: 'headphone-print1', alt: 'Black headphones hanging from the green hook', pos: '50% 45%' },
      { src: 'headphone-cad1', alt: 'The hook from the side in TinkerCAD' },
    ],
    model: { color: green },
  },
  {
    slug: 'kitchen-sign',
    name: 'Kitchen sign',
    kind: 'Gift',
    line: 'Hangs on the fridge with magnets in the back.',
    body: [
      'A gift with a scalloped border, raised yellow letters and yellow flowers on a blue base.',
      'The back has built-in holes for magnets, so it goes on a fridge without any tools. Any name works.',
    ],
    facts: 'TinkerCAD, blue and yellow PLA. 5 hours to design, 2 hours to print.',
    photos: [
      { src: 'sign-print1', alt: 'Blue sign with a scalloped edge that reads Welcome to Vidhi’s Kitchen in yellow letters' },
      { src: 'sign-cad1', alt: 'CAD model of the sign with its raised letters' },
    ],
  },
  {
    slug: 'bag-clip',
    name: 'Bag clip',
    kind: 'Fixes a problem',
    line: 'My replacement for IKEA-style bag clips.',
    body: [
      'Two hinged pieces clamp over the top of a bag and lock with a tab.',
      'They print fast enough to make a whole batch.',
    ],
    facts: 'Fusion 360, white PLA. 2 hours to design, 20 minutes to print each one.',
    photos: [
      { src: 'clip-print2', alt: 'White clip sealing a green bag', pos: '50% 58%' },
      { src: 'clip-print1', alt: 'The clip open on concrete', pos: '50% 60%' },
    ],
    model: { color: white },
  },
  {
    slug: 'fidget-grid',
    name: 'Bendy grid',
    kind: 'Fidget',
    line: 'A sheet of plastic that bends and twists.',
    body: [
      'I modeled a single cross-shaped joint and repeated it into a full grid. The joints are what let the sheet bend.',
      'It works in regular PLA and gets even more flexible in TPU.',
    ],
    facts: 'Fusion 360, yellow PLA. 2 hours to design, an hour to print.',
    photos: [{ src: 'morffidget-print1', alt: 'Yellow lattice grid held up in front of green leaves', pos: '50% 45%' }],
    video: { src: 'grid-flexing', alt: 'Hands stretching the yellow grid from its corners' },
    model: { color: yellow },
  },
  {
    slug: 'star-fidget',
    name: 'Star fidget',
    kind: 'Fidget',
    line: 'Nested stars in color-changing filament.',
    body: [
      'This was my second TinkerCAD design ever, and an early try at rotational symmetry and layers.',
    ],
    facts: 'TinkerCAD, multi-color PLA. An hour to print.',
    photos: [{ src: 'starfidget-print1', alt: 'Purple eight-pointed star made of nested rings', pos: '50% 55%' }],
    video: { src: 'star-spinning', alt: 'Fingers playing with the star fidget' },
    model: { color: '#7a4a80' },
  },
];

/** Team projects from the resume. Kept apart from `projects` because pages that list `projects` expect a photo. */
export const teamProjects: Project[] = [
  {
    slug: 'herc-rover',
    name: 'HERC rover',
    kind: 'Team',
    line: 'Two-seat rover. I lead the CAD.',
    body: [
      'I lead the design of nearly all of the rover’s parts.',
      'I also contribute to most of the team’s request for proposal.',
    ],
    facts: 'CAD lead, 2026 to now. Drawn in Onshape.',
    photos: [{ src: 'herc-cad1', alt: 'CAD model of the two-seat rover, with four spoked wheels, a steering wheel and two dummy riders' }],
  },
  {
    slug: 'suas-aircraft',
    name: 'SUAS aircraft',
    kind: 'Team',
    line: 'I model parts for it, and I am its second pilot.',
    body: [
      'On SUAS@STEM I make CAD models and design updates for the team’s aircraft.',
      'The aircraft in the picture is the whole team’s design.',
    ],
    facts: 'Flight member and secondary pilot, 2026 to now. Drawn in Onshape.',
    photos: [{ src: 'suas-cad1', alt: 'CAD model of the team’s aircraft, with a long wing, two pink wingtip pods and a V-shaped tail on a boom' }],
  },
];

/** Everything in the grid on the Projects page. */
export const models = [...projects, ...fusionModels];
export const allProjects = [...models, ...teamProjects];

export const bySlug = (slug: string) => allProjects.find((p) => p.slug === slug)!;
