import 'react-native-get-random-values';
import { useEffect } from 'react';
import { LogBox, Platform, StyleSheet, View } from 'react-native';
import { SplashScreen, Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationBar } from 'expo-navigation-bar';
import { AuthProvider, useAuth } from '../src/features/auth/controller/AuthContext';
import { I18nProvider } from '../src/lib/i18n/I18nProvider';
import { AuroraBackground } from '../src/components';
import { DialogProvider } from '../src/components/feedback/Dialog';
import { FloatingAudioButton } from '../src/components/audio';
import { AuroraProvider } from '../src/lib/aurora';
import { AudioProvider } from '../src/context';
import { ProjectProvider } from '../src/context/ProjectContext';
import { useRestoreRunningSession } from '../src/features/planner/useRestoreRunningSession';
import { keepQuietInForeground } from '../src/lib/notifications/sessionEnd';
import { initSentry } from '../src/lib/monitoring/sentry';
import { setChimeEnabled } from '../src/lib/audio/chime';
import { clearExports } from '../src/lib/storage/exportFile';
import { loadPreferences } from '../src/lib/storage/preferencesStore';
import { useUsageReports } from '../src/lib/usage/useUsageReports';
import { setHapticsEnabled } from '../src/lib/ui/haptics';
import { useIsAppCovered } from '../src/lib/ui/openSheets';
import '../global.css';

initSentry();
keepQuietInForeground();

// NativeWind's runtime registers a style handler for every React Native component it knows,
// including the deprecated `SafeAreaView`, and merely reading that export prints a deprecation
// warning: react-native-css-interop/dist/runtime/components.js. Nothing in this app imports it —
// every screen uses react-native-safe-area-context — so the warning is noise from a dependency
// with no way for us to answer it. Remove this line once NativeWind stops touching that export.
LogBox.ignoreLogs(['SafeAreaView has been deprecated']);

// Keep the splash up until the persisted session is restored, so the guard never flashes the wrong screen.
SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { session, isInitializing, areProvidersKnown } = useAuth();
  const isSignedIn = session !== null;
  // Signed out, the first screen depends on whether guests are let in; see LoginScreen.
  const isFirstScreenReady = !isInitializing && (isSignedIn || areProvidersKnown);
  useRestoreRunningSession(isSignedIn && !isInitializing);
  useUsageReports(session?.user.id ?? null);

  useEffect(() => {
    if (isFirstScreenReady) {
      SplashScreen.hideAsync();
    }
  }, [isFirstScreenReady]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: 'transparent', flex: 1 },
        animation: 'fade',
      }}
    >
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="focus" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="success" />
        <Stack.Screen name="panic" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="planner" />
        <Stack.Screen name="timer" options={{ gestureEnabled: false }} />
        <Stack.Screen name="sounds" />
        <Stack.Screen name="stats" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="account" />
        <Stack.Screen name="history" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

/** Every screen, kept from Android's screen reader while a sheet lies over all of them. */
function BehindAppSheet({ children }: { children: React.ReactNode }) {
  const isCovered = useIsAppCovered();
  return (
    <View
      style={styles.screens}
      importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}
    >
      {children}
    </View>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function RootLayout() {
  useEffect(() => {
    clearExports();
    // Until this resolves both stay on, which is also the default.
    loadPreferences()
      .then((preferences) => {
        setHapticsEnabled(preferences.haptics);
        setChimeEnabled(preferences.chime);
      })
      .catch(() => {});
  }, []);

  return (
    // Gestures (the time dials) need a gesture root at the top of the tree.
    <GestureHandlerRootView style={styles.safeArea}>
      <SafeAreaProvider style={styles.safeArea}>
        <AudioProvider>
          <AuroraProvider>
            <View style={styles.container}>
              {/* Says "shown" for as long as the app runs. The library takes the last value it was
                  given for its default, so once the session screen had hidden the bar and gone,
                  nothing brought it back. */}
              {Platform.OS === 'android' ? <NavigationBar style="light" hidden={false} /> : null}
              <AuroraBackground />

              <I18nProvider>
                {/* Inside i18n so its buttons are translated, outside the navigator so a
                    dialog outlives the screen that asked the question. */}
                <DialogProvider>
                  <AuthProvider>
                    {/* Inside auth: the planner belongs to the signed-in account. */}
                    <ProjectProvider>
                      <BehindAppSheet>
                        <RootNavigator />
                      </BehindAppSheet>
                    </ProjectProvider>
                  </AuthProvider>
                  <FloatingAudioButton />
                </DialogProvider>
              </I18nProvider>
            </View>
          </AuroraProvider>
        </AudioProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  screens: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  container: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#050510',
  },
});
