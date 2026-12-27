import React, { useState } from 'react';
import { StatusBar, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MinitoIcon } from '../src/components';
import { useAuth } from '../src/features/auth/controller/AuthContext';
import { AuthForm } from '../src/features/auth/ui/AuthForm';
import { PasswordResetForm } from '../src/features/auth/ui/PasswordResetForm';

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { providers, isPasswordResetAvailable } = useAuth();
  /** The address to reset, or null while signing in. Kept out of the route, which gets logged. */
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  /** The address the reset was left with; the form is built anew and would have forgotten it. */
  const [typedEmail, setTypedEmail] = useState<string>();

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
    <>
      <StatusBar barStyle="light-content" />
      <AuthForm
        purpose="enter"
        initialEmail={typedEmail}
        onForgotPassword={isPasswordResetAvailable ? setResetEmail : undefined}
      >
        <View className="items-center mb-8">
          <MinitoIcon size={80} />
        </View>
        <Text className="text-textMain text-3xl font-bold text-center mb-2">
          {providers.guest ? t('login.guestTitle') : t('login.title')}
        </Text>
        <Text className="text-textMuted text-base text-center mb-8">
          {providers.guest ? t('login.guestSubtitle') : t('login.subtitle')}
        </Text>
      </AuthForm>
    </>
  );
}
