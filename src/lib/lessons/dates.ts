// Course dates from the Fall 2026 syllabus.
export const FINAL_ISO = "2026-12-16";
export const finalDate = () => FINAL_ISO;
/** Final prep mode (the user's call, Dec 12): until the end of Sunday 20 December the site opens on Final review
 *  instead of Home, without the "What do you want to do?" chooser. It switches itself off after that. */
export const FINAL_MODE_ENDS = new Date(2026, 11, 21);
export const finalMode = () => Date.now() < FINAL_MODE_ENDS.getTime();
/** Whole days from today (local) to an ISO date; negative once it has passed. */
export function daysTo(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d).getTime() - t.getTime()) / 86_400_000);
}
