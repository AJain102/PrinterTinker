import type { Motion } from '../viewer/parts';

export interface System {
  /** The same name as in the 3D file. */
  name: string;
  text: string;
}
export interface TeamProject {
  slug: string;
  name: string;
  field: 'mint' | 'sky';
  line: string;
  body: string[];
  facts: string;
  /** What the 3D file says, measured. */
  size: string;
  parts: number;
  systems: System[];
  /** The direction it is first seen from, in degrees. The picture is rendered from the same place. */
  side: number;
  lean: number;
  motion: { start: string; stop: string; parts: Motion[] };
}

const roll = -0.35;
export const team: TeamProject[] = [
  {
    slug: 'herc-rover',
    name: 'HERC rover',
    field: 'mint',
    line: 'A two-seat rover that its riders pedal. I lead the CAD.',
    body: ['I lead the design of nearly all of the rover’s parts. I also contribute to most of the team’s request for proposal.'],
    facts: 'CAD lead, 2026 to now. Drawn in Onshape.',
    size: '2 m long, 1.5 m wide, 1.2 m high',
    parts: 111,
    systems: [
      { name: 'Frame', text: 'Side rails, cross tubes and three hoops. A hinge block on each side lets part of it fold.' },
      { name: 'Wheels', text: 'Four spoked wheels, 635 mm across.' },
      { name: 'Drivetrain', text: 'Each rider has a crank and a chain to the rear axle. The brake lever works a disc on each side.' },
      { name: 'Steering', text: 'The wheel turns a column, and a drag link and tie rod carry that to both front wheels.' },
      { name: 'Seats', text: 'Two seat shells with lap and shoulder belts, shown with dummy riders, and a basket for samples.' },
      { name: 'Task tool', text: 'A mast at the front with a camera that pans and tilts on two servos, run by a Raspberry Pi Zero.' },
    ],
    side: 38,
    lean: 18,
    motion: {
      start: 'Pedal it',
      stop: 'Stop pedaling',
      parts: [
        { test: '^Front right wheel$', axis: [-0.124, 0, 0.992], by: roll },
        { test: '^Front left wheel$', axis: [-0.136, 0, 0.991], by: roll },
        { test: '^Rear (left|right) wheel$', axis: [0, 0, 1], by: roll },
        { test: '^(Rear Drive Axle|Brake Rotor)', at: [0, 317.5, 0], axis: [0, 0, 1], by: roll },
        { test: '^(Pedal|Crank|Chainring)', at: [1091.9, 581.2, 0], axis: [0, 0, 1], by: roll },
      ],
    },
  },
  {
    slug: 'suas-aircraft',
    name: 'SUAS aircraft',
    field: 'sky',
    line: 'I model parts for it, and I am its second pilot.',
    body: ['On SUAS@STEM I make CAD models and design updates for the team’s aircraft. The aircraft shown here is the whole team’s design.'],
    facts: 'Flight member and secondary pilot, 2026 to now. Drawn in Onshape.',
    size: '1.5 m wingspan, 1.4 m long',
    parts: 22,
    systems: [
      { name: 'Wing', text: 'Two halves, each with a flap that turns on a carbon fiber rod.' },
      { name: 'Tail', text: 'A V-shaped tail on a long boom, with a prop mount. Its two moving surfaces do the work of a rudder and an elevator.' },
      { name: 'Body', text: 'Two halves around the battery, with a hatch to get it out.' },
      { name: 'Wingtip housings', text: 'A front and a rear housing at each wingtip.' },
    ],
    side: 32,
    lean: 32,
    motion: {
      start: 'Move the flaps and tail',
      stop: 'Hold them still',
      parts: [
        { test: '^Left Flap$', at: [-498, -3.4, 100], axis: [1, 0, 0], by: 0.4, swing: true },
        { test: '^Right Flap$', at: [498, -3.4, 100], axis: [1, 0, 0], by: 0.4, swing: true },
        { test: '^Left ruddervator$', at: [-222.4, 119.8, 952.9], axis: [-0.837, 0.477, 0.27], by: -0.35, swing: true },
        { test: '^Right ruddervator$', at: [222.4, 119.8, 952.9], axis: [-0.837, -0.477, -0.27], by: -0.35, swing: true },
      ],
    },
  },
];
export const teamBySlug = (slug: string) => team.find((t) => t.slug === slug)!;
