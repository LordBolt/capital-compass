/** Light tap feedback where the platform supports it (Android Chrome). iOS Safari has no Web Vibration API. */
export function hapticLight() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(12);
  }
}

export function hapticSuccess() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([10, 40, 10]);
  }
}
