/**
 * The chapter where the person stopped inside each day of a reading plan (e.g. day 2 is
 * Mateus 9 to 17 and they stopped at Mateus 11), kept on the device so opening that day goes
 * straight back there.
 */

const KEY = "mamutes-plano-onde-parou";

export type PlanSpot = { b: number; c: number };
type Saved = Record<string, PlanSpot>;

function read(): Saved {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "{}") as unknown;
    return value && typeof value === "object" ? (value as Saved) : {};
  } catch {
    return {};
  }
}

const keyOf = (plan: string, day: number) => `${plan}:${day}`;

export function getPlanSpot(plan: string, day: number): PlanSpot | null {
  const spot = read()[keyOf(plan, day)];
  return spot && Number.isInteger(spot.b) && Number.isInteger(spot.c) ? spot : null;
}

export function savePlanSpot(plan: string, day: number, spot: PlanSpot) {
  const saved = read();
  const current = saved[keyOf(plan, day)];
  if (current?.b === spot.b && current.c === spot.c) return;
  saved[keyOf(plan, day)] = spot;
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* Without storage the day simply opens at its first chapter. */
  }
}
