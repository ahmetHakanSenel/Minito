import { useRouter } from 'expo-router';

type Router = ReturnType<typeof useRouter>;

/** Back to the screen this one was opened from; home when it was opened by a link. */
export function goBack(router: Router): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Returns to the home screen that is already there. `replace('/')` builds a second one on top and
 * leaves the first mounted underneath, so the app grew heavier with every round trip.
 */
export function goHome(router: Router): void {
  router.dismissTo('/');
}
