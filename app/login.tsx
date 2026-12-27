import React, { useState } from 'react';
import { StatusBar, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { MinitoIcon } from '../src/components';
import { useAuth } from '../src/features/auth/controller/AuthContext';
import { AuthForm } from '../src/features/auth/ui/AuthForm';
import { PasswordResetForm } from '../src/features/auth/ui/PasswordResetForm';
import { useAnnounce } from '../src/lib/ui/useAnnounce';

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function LoginScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { providers, areProvidersKnown, isServerSilent, isInitializing, isPasswordResetAvailable } =
    useAuth();
  /** The address to reset, or null while signing in. Kept out of the route, which gets logged. */
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  /** The address the reset was left with; the form is built anew and would have forgotten it. */
  const [typedEmail, setTypedEmail] = useState<string>();
  useAnnounce(isServerSilent ? t('login.offline') : null);

  // This is the route while the stored session is still being read, so someone signed in would
  // see the form flash by. And until guests are known to be let in, a newcomer would meet an
  // e-mail and password form that turns into "Start" a moment later.
  if (isInitializing || !areProvidersKnown) return null;

  if (resetEmail !== null) {
    return (
      <>
        <StatusBar barStyle="light-content" />
        <PasswordResetForm
          initialEmail={resetEmail}
          onClose={(email) => {
            setTypedEmail(email);
            setResetEmail(null);
          }}
        />
      </>
    );
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <StatusBar barStyle="light-content" />
      <AuthForm
        purpose="enter"
        initialEmail={typedEmail}
        onForgotPassword={isPasswordResetAvailable ? setResetEmail : undefined}
      >
        <View className="items-center mb-8">
          <MinitoIcon size={80} />
        </View>
        <Text
          className="text-textMain text-3xl font-bold text-center mb-2"
          accessibilityRole="header"
        >
          {providers.guest ? t('login.guestTitle') : t('login.title')}
        </Text>
        <Text className="text-textMuted text-base text-center mb-8">
          {isServerSilent
            ? t('login.offline')
            : t(providers.guest ? 'login.guestSubtitle' : 'login.subtitle')}
        </Text>
      </AuthForm>
    </View>
  );
}
