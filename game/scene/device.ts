/**
 * iPhone and iPad, where the scene draws less often: players reported hot phones
 * and drained batteries there (`docs/design/rendering.md`, «iPhone and iPad»).
 * An iPad introduces itself as a Mac, but no Mac has a touch screen.
 */
export function isAppleTouch({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, "userAgent" | "maxTouchPoints"> = navigator): boolean {
  return (
    /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1)
  );
}
