/**
 * get a random int
 * @param min the min value: inclusive
 * @param max the max value: exclusive
 * @returns a random integer between the min and max
 */
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min)) + min;
}