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
  specs: [label: string, value: string][];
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
    name: 'Miniature Jain temple',
    kind: 'Community',
    line: 'Eleven days of work for the Jain Society of Seattle.',
    body: [
      'The Jain Society of Seattle uses this to hold a deity figurine at community events. I modeled all of it from scratch: the dome and its stacked finial, the columns, the scalloped arch, the stepped base and the four corner spires.',
      'It is split into nine CAD files. After printing, it was dressed up with gold trim, strings of pearls and flowers.',
    ],
    specs: [
      ['Made for', 'Jain Society of Seattle'],
      ['Software', 'Fusion 360'],
      ['Design', '5 days'],
      ['Print', '6 days'],
      ['CAD files', '9 parts'],
      ['Material', 'White PLA'],
    ],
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
    name: 'Folding laptop stand',
    kind: 'Fixes a problem',
    line: 'Locks open, folds flat, used every day for over six months.',
    body: [
      'An X-frame that opens like scissors, locks at a set height and folds flat for storage.',
      'The locking joints needed precise tolerances, because they have to click firmly and still fold. After more than six months of daily use, none of them has failed.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Design', '2 days'],
      ['Print', 'About 2 hours'],
      ['Material', 'White PLA'],
      ['Mechanism', 'X-frame, locking joints'],
      ['In use', 'Daily, 6+ months'],
    ],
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
    line: 'Designed from scratch to fit one exact shape.',
    body: [
      'A two-piece hinged shell built around the exact size of the AirPods 4 charging case, with green guards on the corners.',
      'The diagonal texture on the outside gives it grip. There is a cutout for the charging port and a loop for a keychain.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Design', 'About a day'],
      ['Print', 'About 1.5 hours'],
      ['Material', 'White and green PLA'],
      ['Fits', 'AirPods 4'],
    ],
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
    line: 'A Mother’s Day gift in three days and four colors.',
    body: [
      'Each letter is a shadow box filled with flowers, leaves and butterflies. In the middle of the O there is a heart, with a mother and child inside it.',
      'The colors are separate printed layers. Stacked together, they give the picture real depth.',
    ],
    specs: [
      ['Software', 'Fusion 360 and TinkerCAD'],
      ['Design', '3 days'],
      ['Print', 'About 4 hours'],
      ['Material', 'Blue, red, yellow and white PLA'],
    ],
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
    specs: [
      ['Software', 'Fusion 360 and TinkerCAD'],
      ['Design', '1 day'],
      ['Print', 'About 1.7 hours'],
      ['Material', 'Gray PLA'],
      ['Mechanism', 'Hinge and snap lid'],
    ],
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
    name: 'Phone stand V2',
    kind: 'Fixes a problem',
    line: 'The second try, with a ratchet.',
    body: [
      'V1 had one fixed angle. For V2 I started over in Fusion 360 and gave it a ratcheted base that locks at several angles.',
      'It is also wider, so bigger phones fit. The adjustable hinge is why it took five hours to design instead of two.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Design', 'About 5 hours'],
      ['Print', 'About 1 hour'],
      ['Material', 'White PLA'],
      ['Mechanism', 'Ratcheted angle'],
    ],
    photos: [
      { src: 'phoneV2-print2', alt: 'White adjustable stand showing the row of ratchet slots', pos: '50% 55%' },
      { src: 'phoneV2-print1', alt: 'The stand holding a phone in a blue case', pos: '50% 50%' },
      { src: 'phoneV2-cad1', alt: 'CAD model from the side, showing the ratchet teeth in the base' },
    ],
    model: { color: white },
  },
  {
    slug: 'phone-stand-v1',
    name: 'Phone stand V1',
    kind: 'Fixes a problem',
    line: 'Charges a phone and an Apple Watch in one spot.',
    body: [
      'The phone rests on the front and its cable runs through a slot. A second hole holds an Apple Watch charger, so both can charge at once.',
      'It took about two hours to design and forty-five minutes to print. Its angle is fixed, which is what I changed in V2.',
    ],
    specs: [
      ['Software', 'TinkerCAD'],
      ['Design', 'About 2 hours'],
      ['Print', 'About 45 minutes'],
      ['Material', 'Gray PLA'],
      ['Holds', 'Phone and Apple Watch charger'],
      ['Angle', 'Fixed'],
    ],
    photos: [
      { src: 'phone-print2', alt: 'Gray stand holding a phone, with a charging cable through the back', pos: '50% 60%' },
      { src: 'phone-print4', alt: 'The stand from the side with its charging cable', pos: '50% 45%' },
      { src: 'phone-print1', alt: 'The stand holding a phone outdoors on a stone ledge' },
    ],
    model: { color: gray },
  },
  {
    slug: 'key-holder',
    name: 'House key holder',
    kind: 'Gift',
    line: 'A housewarming gift with the owners’ names on the roof.',
    body: [
      'A house that hangs on the wall from one screw. The names run along the roofline, and “Home” is raised in a second color.',
      'The key hooks swing out when you need them and fold back in when you don’t. Any name can go on the roof.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Design', 'About a day'],
      ['Print', 'About 1.5 hours'],
      ['Material', 'Gray and yellow PLA'],
      ['Mounting', 'One wall screw'],
    ],
    photos: [
      { src: 'keyholder-print1', alt: 'Gray house-shaped key holder with Home in yellow script and its hooks folded out' },
      { src: 'keyholder-print2', alt: 'The key holder with its hooks folded flat', pos: '50% 60%' },
    ],
    model: { color: gray },
  },
  {
    slug: 'worm-fidget',
    name: 'Worm morph fidget',
    kind: 'Fidget',
    line: 'It would not flex, so I redesigned it in pieces.',
    body: [
      'The first version printed as one piece and would not flex. I redesigned it as separate pieces that connect, each marked with a number or letter.',
      'Now it morphs into flat, round, oval and other shapes.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Print', 'About 3 hours'],
      ['Material', 'Blue and red PLA'],
      ['Assembly', 'Numbered and lettered slats'],
    ],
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
      'It took about three hours, and it was how I got started with lofts, sweeps and curved shapes in CAD.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Design', 'About 3 hours'],
      ['Material', 'Green PLA'],
      ['Milestone', 'First Fusion 360 design'],
    ],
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
    specs: [
      ['Software', 'Fusion 360'],
      ['Print', 'About 2.2 hours'],
      ['Material', 'Yellow PLA'],
      ['Parts', 'Handle and arms'],
    ],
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
      'I designed it in Fusion 360 and had it finished the same day.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Start to finish', '1 day'],
      ['Material', 'White PLA'],
    ],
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
    line: 'An everyday problem, solved without buying anything.',
    body: [
      'A flat back that sits against the wall, and a curved arm that holds the headband without scratching it.',
      'It is a simple one. I made it in TinkerCAD and printed it in bright green.',
    ],
    specs: [
      ['Software', 'TinkerCAD'],
      ['Material', 'Green PLA'],
      ['Mounting', 'Flat on the wall'],
    ],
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
    specs: [
      ['Software', 'TinkerCAD'],
      ['Design', 'About 5 hours'],
      ['Print', 'About 2 hours'],
      ['Material', 'Blue and yellow PLA'],
      ['Mounting', 'Magnets'],
    ],
    photos: [
      { src: 'sign-print1', alt: 'Blue sign with a scalloped edge that reads Welcome to Vidhi’s Kitchen in yellow letters' },
      { src: 'sign-cad1', alt: 'CAD model of the sign with its raised letters' },
    ],
  },
  {
    slug: 'bag-clip',
    name: 'Bag clip',
    kind: 'Fixes a problem',
    line: 'Twenty minutes to print, and it locks a bag shut.',
    body: [
      'My replacement for IKEA-style bag clips. Two hinged pieces clamp over the top of a bag and lock with a tab.',
      'Each one prints in about twenty minutes, so it is quick and cheap to make a whole batch.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Design', 'About 2 hours'],
      ['Print', 'About 20 minutes each'],
      ['Material', 'White PLA'],
      ['Mechanism', 'Hinge and locking tab'],
    ],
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
    line: 'One small cross, repeated until it bends.',
    body: [
      'I modeled a single cross-shaped joint and repeated it into a full grid. The finished sheet bends, twists and squishes in your hands.',
      'It works in regular PLA and gets even more flexible in TPU.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Design', 'About 2 hours'],
      ['Print', 'About 1 hour'],
      ['Material', 'Yellow PLA, or TPU'],
    ],
    photos: [{ src: 'morffidget-print1', alt: 'Yellow lattice grid held up in front of green leaves', pos: '50% 45%' }],
    video: { src: 'grid-flexing', alt: 'Hands stretching the yellow grid from its corners' },
    model: { color: yellow },
  },
  {
    slug: 'star-fidget',
    name: 'Star fidget',
    kind: 'Fidget',
    line: 'Star inside star inside star.',
    body: [
      'Star-shaped rings nested inside each other, printed in filament that changes color.',
      'This was my second TinkerCAD design ever, and an early try at rotational symmetry and layers.',
    ],
    specs: [
      ['Software', 'TinkerCAD'],
      ['Print', 'About 1 hour'],
      ['Material', 'Multi-color PLA'],
      ['Milestone', 'Second TinkerCAD design'],
    ],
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
    line: 'A rover for our HERC team, and I run the CAD.',
    body: [
      'As CAD lead, I lead the design of nearly all of the rover’s components.',
      'I also contribute to most of the team’s request for proposal.',
    ],
    specs: [
      ['Team', 'HERC'],
      ['Role', 'CAD lead'],
      ['Software', 'Onshape'],
      ['When', '2026 to now'],
    ],
    photos: [{ src: 'herc-cad1', alt: 'CAD model of the two-seat rover, with four spoked wheels, a steering wheel and two dummy riders' }],
  },
  {
    slug: 'suas-aircraft',
    name: 'SUAS aircraft',
    kind: 'Team',
    line: 'I model parts for it, and I am its second pilot.',
    body: [
      'On SUAS@STEM I make CAD models and design updates for the team’s aircraft.',
      'I am also a flight member and the secondary pilot. The aircraft in the picture is the whole team’s design.',
    ],
    specs: [
      ['Team', 'SUAS@STEM'],
      ['Role', 'Flight member and secondary pilot'],
      ['Software', 'Onshape'],
      ['When', '2026 to now'],
    ],
    photos: [{ src: 'suas-cad1', alt: 'CAD model of the team’s aircraft, with a long wing, two pink wingtip pods and a V-shaped tail on a boom' }],
  },
  {
    slug: 'vex-iq-robot',
    name: 'VEX IQ robot',
    kind: 'Team',
    line: 'Top 20 in Washington State.',
    body: [
      'I was team captain and the only programmer. All of the robot’s code was mine, including the autonomous routines and the algorithms it used to find its way around and finish its tasks.',
      'I also designed and built most of the robot, and as captain I handled strategy, roles and getting us ready to compete.',
    ],
    specs: [
      ['Role', 'Captain, programmer and builder'],
      ['Platform', 'VEX IQ'],
      ['Result', 'Top 20 in Washington State'],
      ['When', '2022 to 2024'],
    ],
    photos: [],
  },
  {
    slug: 'fll-robot',
    name: 'FIRST LEGO League robot',
    kind: 'Team',
    line: 'Where the robots started.',
    body: [
      'I was the main coder for two seasons in a row. I programmed the missions the robot runs on its own, using precise motor and sensor control to score as many points as we could.',
      'I also worked on the team’s research projects and Core Values presentations.',
    ],
    specs: [
      ['Role', 'Lead programmer'],
      ['Platform', 'FIRST LEGO League'],
      ['When', '2019 to 2022'],
    ],
    photos: [],
  },
];

/** Everything in the grid on the Projects page. */
export const models = [...projects, ...fusionModels];
export const allProjects = [...models, ...teamProjects];

export const bySlug = (slug: string) => allProjects.find((p) => p.slug === slug)!;
export const spec = (p: Project, label: string) => p.specs.find(([l]) => l === label)?.[1];
