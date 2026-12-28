import type { Linkage } from '../viewer/Scene';

/** Phone stand V2 seen from the side, measured in its 3D file, in millimetres. */
const hinge = [5.95, 12.75]; // where the plate turns on the base
const joint = [55.7, 30.95]; // where the strut turns on the plate
const tip = [116.4, 21.5]; // the round end of the strut
const plate = 22.35; // the angle of the plate in the file, in degrees
export const notches = 6;
/** Where the round end of the strut rests. Between two notches it is lifted over the tooth. */
const rest = (step: number) => [52 + step * 10.95, 6.15 + 4.5 * Math.abs(Math.sin(step * Math.PI))];

const angle = (from: number[], to: number[]) => Math.atan2(to[1] - from[1], to[0] - from[0]);
const length = (from: number[], to: number[]) => Math.hypot(to[0] - from[0], to[1] - from[1]);
/** Turns around `from` and carries that point to `to`. */
const carry = (turn: number, from: number[], to: number[]) => ({
  turn,
  x: to[0] - (from[0] * Math.cos(turn) - from[1] * Math.sin(turn)),
  y: to[1] - (from[0] * Math.sin(turn) + from[1] * Math.cos(turn)),
});

function solve(step: number) {
  const end = rest(step);
  const [a, b, c] = [length(hinge, joint), length(joint, tip), length(hinge, end)];
  const lift = angle(hinge, end) + Math.acos((a * a + c * c - b * b) / (2 * a * c));
  return { end, lift, turn: lift - angle(hinge, joint), knee: [hinge[0] + a * Math.cos(lift), hinge[1] + a * Math.sin(lift)] };
}
/** The angle a phone leans at in a notch, in whole degrees. 90 is upright. */
export const lean = (step: number) => Math.round(plate + (solve(step).turn * 180) / Math.PI);
/** Base, pin, plate and strut, in the order of the file. */
export const linkage = (step: number): Linkage => ({
  step,
  reach: [78, 0, 128],
  pose(at) {
    const { end, turn, knee } = solve(at);
    const whole = carry(turn, hinge, hinge);
    return [{ turn: 0, x: 0, y: 0 }, whole, whole, carry(angle(knee, end) - angle(joint, tip), joint, knee)];
  },
});
