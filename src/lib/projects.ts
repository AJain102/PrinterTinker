export type Kind = 'Fixes a problem' | 'Gift' | 'Fidget' | 'Community';

export interface Photo {
  src: string;
  alt: string;
  /** CSS object-position, for photos whose subject is off centre. */
  pos?: string;
}

export interface Project {
  slug: string;
  name: string;
  kind: Kind;
  line: string;
  body: string[];
  specs: [label: string, value: string][];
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
      'The Jain Society of Seattle needed something to hold a deity figurine at community events. I modeled a whole temple: a curved dome with a stacked finial, turned columns, a scalloped arch, a stepped base and four corner spires.',
      'It is far too big for one print, so I cut it into parts that fit the printer and join back together. For events it gets dressed up with gold trim, strings of pearls and flowers.',
    ],
    specs: [
      ['Made for', 'Jain Society of Seattle'],
      ['Software', 'Fusion 360'],
      ['Design', '5 days'],
      ['Print', '6 days'],
      ['Material', 'White PLA'],
    ],
    photos: [
      { src: 'temple-print1', alt: 'White printed temple with a domed roof, four columns and a stepped base', pos: '50% 60%' },
      { src: 'temple-print2', alt: 'The finished temple at an event, decorated with gold trim and flowers, holding a small deity figurine', pos: '50% 60%' },
    ],
    model: { color: white, up: 'y' },
  },
  {
    slug: 'laptop-stand',
    name: 'Folding laptop stand',
    kind: 'Fixes a problem',
    line: 'Locks open, folds flat, used every day for six months.',
    body: [
      'An X-frame that opens like scissors, locks at a set height and folds flat when you are done.',
      'The hard part was the locking joints. Too tight and they will not turn, too loose and the laptop drops. After six months of daily use, not one of them has failed.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Design', '2 days'],
      ['Print', 'About 2 hours'],
      ['Material', 'White PLA'],
      ['Mechanism', 'X-frame, locking joints'],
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
    line: 'Measured, modeled and printed to fit one exact shape.',
    body: [
      'A two-piece hinged shell built around the exact size of the AirPods 4 charging case, with green guards on the corners that hit the ground first.',
      'Diagonal ridges give it grip. There is a cutout for the charging port and a loop for a keychain.',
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
    ],
    model: { color: white },
  },
  {
    slug: 'mom-gift',
    name: 'MOM shadow box',
    kind: 'Gift',
    line: 'A Mother’s Day card that took three days and four colors.',
    body: [
      'Three letters, each one a box filled with layers of flowers, leaves and butterflies. Inside the O there is a heart, and inside the heart a mother holding her child.',
      'Every color is its own layer. Stacked together they give the picture real depth.',
    ],
    specs: [
      ['Software', 'Fusion 360 and TinkerCAD'],
      ['Design', '3 days'],
      ['Print', 'About 4 hours'],
      ['Material', 'Blue, red, yellow and white PLA'],
    ],
    photos: [{ src: 'momgift-print1', alt: 'The word MOM in blue letters filled with layered flowers, with a mother and child in the O' }],
    model: { color: '#2b87ab' },
  },
  {
    slug: 'cable-winder',
    name: 'Cable winder',
    kind: 'Fixes a problem',
    line: 'Twist the middle and the cable winds itself in.',
    body: [
      'An S-shaped divider sits in the center of a hinged case. Lay the cable through it, turn, and it wraps up neatly with both ends still sticking out.',
      'It snaps shut with a click, opens with one hand and is small enough to throw in a bag.',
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
      'V1 only had one angle. For V2 I started over in Fusion 360 and built a ratcheted base, so the back rest clicks into whichever slot you want.',
      'It is also wider, so bigger phones fit. The hinge is why it took five hours to design instead of two.',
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
    ],
    model: { color: white },
  },
  {
    slug: 'phone-stand-v1',
    name: 'Phone stand V1',
    kind: 'Fixes a problem',
    line: 'One bent sheet that charges a phone and a watch.',
    body: [
      'The phone leans on the front, and the cable comes through a slot in the back. A second hole holds an Apple Watch charger, so both charge in one spot.',
      'It took two hours to design and forty-five minutes to print. Using it is how I found out what V2 needed.',
    ],
    specs: [
      ['Software', 'TinkerCAD'],
      ['Design', 'About 2 hours'],
      ['Print', 'About 45 minutes'],
      ['Material', 'Gray PLA'],
      ['Holds', 'Phone and Apple Watch charger'],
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
    line: 'A housewarming present with the new owners’ names on the roof.',
    body: [
      'A little house that hangs on the wall by one screw. The names run along the roofline and “Home” stands out in a second color.',
      'The hooks are the front fence. They fold out when you need them and sit flush when you don’t. Any name can go on the roof.',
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
    line: 'It would not bend, so I took it apart.',
    body: [
      'The first version printed as one piece and refused to flex. So I redesigned it as separate slats, each marked with a number or letter so I could tell which one goes where.',
      'Put together, it squashes into a disc, an oval, a long worm and everything in between.',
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
    line: 'The first thing I ever made in Fusion 360.',
    body: [
      'Two cones, one solid and one hollow, twisted so that one screws straight through the other.',
      'I picked it to learn lofts, sweeps and curved shapes all at once. It took about three hours.',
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
    line: 'The metal one from the store, but printed.',
    body: [
      'A long handle with a ring of thin arms that clip in at the end. The arms are just thin enough to bend, which is what makes your scalp tingle.',
      'The handle and arms print separately and push together.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Print', 'About 2.2 hours'],
      ['Material', 'Yellow PLA'],
      ['Parts', 'Handle and arms'],
    ],
    photos: [{ src: 'scratcher-print1', alt: 'Yellow head scratcher standing on the tips of its thin arms', pos: '50% 60%' }],
    model: { color: yellow },
  },
  {
    slug: 'desk-organizer',
    name: 'Desk organizer',
    kind: 'Fixes a problem',
    line: 'My desk was a mess. One day later it wasn’t.',
    body: [
      'Two round holes for pens and pencils, and square sections for scissors and everything else, packed into a six-sided cup.',
      'I designed and printed it in a single day.',
    ],
    specs: [
      ['Software', 'Fusion 360'],
      ['Start to finish', '1 day'],
      ['Material', 'White PLA'],
    ],
    photos: [
      { src: 'organizer-print1', alt: 'White organizer full of highlighters, pens and blue scissors', pos: '50% 60%' },
      { src: 'organizer-print2', alt: 'The organizer tipped on its side on a desk', pos: '50% 50%' },
    ],
    model: { color: white },
  },
  {
    slug: 'headphone-hook',
    name: 'Headphone hook',
    kind: 'Fixes a problem',
    line: 'One curve, one wall, no more tangled headphones.',
    body: [
      'A flat back that mounts on the wall and a curved arm that holds the headband without scratching it.',
      'I could have bought one. Drawing it was more fun.',
    ],
    specs: [
      ['Software', 'TinkerCAD'],
      ['Material', 'Green PLA'],
      ['Mounting', 'Flat on the wall'],
    ],
    photos: [
      { src: 'headphone-print2', alt: 'Bright green hook on a gray wall', pos: '50% 40%' },
      { src: 'headphone-print1', alt: 'Black headphones hanging from the green hook', pos: '50% 45%' },
    ],
    model: { color: green },
  },
  {
    slug: 'kitchen-sign',
    name: 'Kitchen sign',
    kind: 'Gift',
    line: 'Hangs on the fridge with magnets hidden in the back.',
    body: [
      'A sign with a scalloped edge, raised yellow letters and flowers on a blue base, made with one person’s kitchen in mind.',
      'There are holes in the back for magnets, so it goes on a fridge without any tools. Any name works.',
    ],
    specs: [
      ['Software', 'TinkerCAD'],
      ['Design', 'About 5 hours'],
      ['Print', 'About 2 hours'],
      ['Material', 'Blue and yellow PLA'],
      ['Mounting', 'Magnets'],
    ],
    photos: [{ src: 'sign-print1', alt: 'Blue sign with a scalloped edge that reads Welcome to Vidhi’s Kitchen in yellow letters' }],
  },
  {
    slug: 'bag-clip',
    name: 'Bag clip',
    kind: 'Fixes a problem',
    line: 'Twenty minutes to print, and the chips stay crunchy.',
    body: [
      'A stand-in for the IKEA-style clips that always go missing. Two bars on a hinge close over the top of a bag and lock with a tab.',
      'Each one prints in twenty minutes, so losing one is not a problem either.',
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
    line: 'One small cross, copied until it bends.',
    body: [
      'I modeled a single cross-shaped joint and repeated it into a full sheet. Each joint barely moves. All of them together bend, twist and squish.',
      'It works in regular PLA and gets even softer in TPU, a rubbery filament.',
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
    line: 'Eight points, ring inside ring inside ring.',
    body: [
      'Star-shaped rings nested inside each other, printed in filament that changes color as it goes.',
      'This was my second TinkerCAD design, from when I was figuring out what rotating and copying a shape can do.',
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

export const bySlug = (slug: string) => projects.find((p) => p.slug === slug)!;
export const spec = (p: Project, label: string) => p.specs.find(([l]) => l === label)?.[1];
