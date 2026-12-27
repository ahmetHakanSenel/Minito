import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import * as AppleAuthentication from 'expo-apple-authentication';
import { haptics } from '../../../lib/ui/haptics';
import { useAuth } from '../controller/AuthContext';
import {
  AuthRepositoryError,
  DISPLAY_NAME_MAX_LENGTH,
  type AuthErrorCode,
} from '../../../repositories/authRepository';
import { openSitePage, siteUrl } from '../../../lib/site/links';
import { useKeepAboveKeyboard } from '../../../lib/ui/useKeepAboveKeyboard';
import { isEmailAddress, isPasswordLongEnough } from '../credentials';
import { INPUT_CLASS, PLACEHOLDER_COLOR } from './authStyles';

type Mode = 'signIn' | 'signUp';
type PendingAction = 'guest' | 'email' | 'google' | 'apple';
type LoginErrorCode = Exclude<AuthErrorCode, 'cancelled'> | 'invalid_input' | 'invalid_name';

function Divider({ label }: { label: string }) {
  return (
    <View className="flex-row items-center my-6">
      <View className="flex-1 h-px bg-white/10" />
      <Text className="text-textMuted text-sm mx-4">{label}</Text>
      <View className="flex-1 h-px bg-white/10" />
    </View>
  );
}

/** Shown once the website exists. Reading the policy is not a consent, so the text asks for none. */
function LegalNote() {
  const { t, i18n } = useTranslation();
  const terms = siteUrl('terms', i18n.language);
  const policy = siteUrl('privacy', i18n.language);
  if (!terms || !policy) return null;

  return (
    <View className="mt-6 items-center">
      <Text className="text-textMuted text-sm text-center">{t('login.legal')}</Text>
      <View className="flex-row flex-wrap justify-center">
        {[
          { url: terms, label: t('settings.terms') },
          { url: policy, label: t('settings.privacyPolicy') },
        ].map(({ url, label }) => (
          <TouchableOpacity
            key={url}
            onPress={() => openSitePage(url)}
            accessibilityRole="link"
            className="px-3 py-3"
          >
            <Text className="text-textMain text-sm underline">{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

type AuthFormProps = {
  /**
   * `enter` signs someone in. `upgrade` turns the guest who is already in into an account
   * holder: same user, same data, so there is nothing to sign in to.
   */
  purpose: 'enter' | 'upgrade';
  /** Called once an upgrade is complete. Entering needs none: the root guard swaps the screen. */
  onDone?: () => void;
  /** Called with the address typed so far. Without it the form offers no way to reset. */
  onForgotPassword?: (email: string) => void;
  /** What stands above the form. */
  children: React.ReactNode;
};

export function AuthForm({ purpose, onDone, onForgotPassword, children }: AuthFormProps) {
  const { t } = useTranslation();
  const isUpgrade = purpose === 'upgrade';
  const {
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signInWithApple,
    signInAsGuest,
    upgradeGuestWithEmail,
    linkGoogle,
    linkApple,
    providers,
    isBackendAvailable,
  } = useAuth();
  const [mode, setMode] = useState<Mode>(isUpgrade ? 'signUp' : 'signIn');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [errorCode, setErrorCode] = useState<LoginErrorCode | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const formRef = useRef<View>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const keyboardScroll = useKeepAboveKeyboard(scrollRef, formRef);

  const isBusy = pending !== null;
  // Without a backend nothing can succeed, so actions stay disabled instead of failing one by one.
  const isDisabled = isBusy || !isBackendAvailable;
  const isSignUp = mode === 'signUp';

  const offersGuest = !isUpgrade && providers.guest;
  // Starting needs one button. The form is for those who already have an account, and for the case
  // where starting without one did not work: what went wrong is said inside it.
  const [wantsAccount, setWantsAccount] = useState(false);
  // Whether guests are let in is only known once the server answers. A form someone has started on
  // by then stays open.
  const keepFormOpen = () => setWantsAccount(true);
  const isFormOpen = !offersGuest || wantsAccount || errorCode !== null || !isBackendAvailable;

  // `task` resolves to false when there is still something left for the person to do.
  const run = async (action: PendingAction, task: () => Promise<void | false>) => {
    setErrorCode(null);
    setNotice(null);
    setPending(action);
    try {
      const finished = (await task()) !== false;
      haptics.success();
      if (finished) onDone?.();
    } catch (error) {
      const code = error instanceof AuthRepositoryError ? error.code : 'unknown';
      if (code !== 'cancelled') {
        setErrorCode(code);
        haptics.error();
      }
    } finally {
      setPending(null);
    }
  };

  const handleSubmit = () => {
    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();
    setNotice(null);

    if (isSignUp && !trimmedName) {
      setErrorCode('invalid_name');
      return;
    }
    if (!isEmailAddress(trimmedEmail) || !isPasswordLongEnough(password)) {
      setErrorCode('invalid_input');
      return;
    }

    if (!isSignUp) {
      run('email', () => signInWithEmail(trimmedEmail, password));
      return;
    }

    run('email', async () => {
      const register = isUpgrade ? upgradeGuestWithEmail : signUpWithEmail;
      const { needsEmailConfirmation } = await register(trimmedEmail, password, trimmedName);
      if (!needsEmailConfirmation) return undefined;
      setPassword('');
      if (isUpgrade) {
        setNotice(t('account.checkEmail'));
      } else {
        setMode('signIn');
        setNotice(t('login.checkEmail'));
      }
      return false;
    });
  };

  const toggleMode = () => {
    haptics.selection();
    setMode((current) => (current === 'signIn' ? 'signUp' : 'signIn'));
    setErrorCode(null);
    setNotice(null);
  };

  const hasSocialProviders = providers.google || providers.apple;

  // Android too: edge to edge, the window keeps its size and the keyboard is drawn over the form.
  return (
    <KeyboardAvoidingView className="flex-1" behavior="padding">
      <ScrollView
        ref={scrollRef}
        onScroll={keyboardScroll.onScroll}
        onLayout={keyboardScroll.onLayout}
        scrollEventThrottle={16}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 20,
          paddingVertical: 48,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {children}

        {offersGuest && (
          <>
            <TouchableOpacity
              onPress={() => run('guest', signInAsGuest)}
              disabled={isDisabled}
              accessibilityRole="button"
              className={`bg-primary rounded-xl h-14 items-center justify-center ${isDisabled ? 'opacity-60' : ''}`}
            >
              {pending === 'guest' ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-white text-lg font-semibold">{t('login.guest')}</Text>
              )}
            </TouchableOpacity>
            <Text className="text-textMuted text-sm text-center mt-3">{t('login.guestHint')}</Text>
            {isFormOpen ? (
              <Divider label={t('login.or')} />
            ) : (
              <TouchableOpacity
                onPress={() => {
                  haptics.tap();
                  setWantsAccount(true);
                }}
                disabled={isBusy}
                accessibilityRole="button"
                className="mt-6 min-h-[44px] items-center justify-center"
              >
                <Text className="text-textMain text-base font-medium">
                  {t('login.haveAccount')}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {isFormOpen && (
          <View
            ref={formRef}
            collapsable={false}
            className="rounded-3xl bg-white/5 border border-white/10 p-5"
          >
            {!isBackendAvailable && (
              <View className="bg-amber-500/15 border border-amber-500/40 rounded-xl p-4 mb-4">
                <Text className="text-amber-300 text-center text-sm">
                  {t('login.backendUnavailable')}
                </Text>
              </View>
            )}

            {notice && (
              <View className="bg-success/15 border border-success/40 rounded-xl p-4 mb-4">
                <Text className="text-success text-center text-sm">{notice}</Text>
              </View>
            )}

            {errorCode && (
              <View className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 mb-4">
                <Text className="text-red-400 text-center text-sm">
                  {isUpgrade && errorCode === 'user_already_exists'
                    ? t('account.alreadyExists')
                    : t(`login.errors.${errorCode}`)}
                </Text>
              </View>
            )}

            {isSignUp && (
              <TextInput
                className={`${INPUT_CLASS} mb-3`}
                placeholder={t('login.namePlaceholder')}
                placeholderTextColor={PLACEHOLDER_COLOR}
                accessibilityLabel={t('login.namePlaceholder')}
                value={displayName}
                onChangeText={setDisplayName}
                onFocus={keepFormOpen}
                maxLength={DISPLAY_NAME_MAX_LENGTH}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="nickname"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => emailRef.current?.focus()}
                editable={!isBusy}
              />
            )}
            <TextInput
              ref={emailRef}
              className={`${INPUT_CLASS} mb-3`}
              placeholder={t('login.emailPlaceholder')}
              placeholderTextColor={PLACEHOLDER_COLOR}
              accessibilityLabel={t('login.emailPlaceholder')}
              value={email}
              onChangeText={setEmail}
              onFocus={keepFormOpen}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              editable={!isBusy}
            />
            <TextInput
              ref={passwordRef}
              className={`${INPUT_CLASS} mb-5`}
              placeholder={t('login.passwordPlaceholder')}
              placeholderTextColor={PLACEHOLDER_COLOR}
              accessibilityLabel={t('login.passwordPlaceholder')}
              value={password}
              onChangeText={setPassword}
              onFocus={keepFormOpen}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              textContentType={isSignUp ? 'newPassword' : 'password'}
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
              editable={!isBusy}
            />

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isDisabled}
              accessibilityRole="button"
              className={`${offersGuest ? 'bg-white/10 border border-white/20' : 'bg-primary'} rounded-xl h-14 items-center justify-center ${isDisabled ? 'opacity-60' : ''}`}
            >
              {pending === 'email' ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-white text-lg font-semibold">
                  {isSignUp ? t('login.signUp') : t('login.signIn')}
                </Text>
              )}
            </TouchableOpacity>

            {onForgotPassword && !isSignUp && (
              <TouchableOpacity
                onPress={() => {
                  haptics.tap();
                  onForgotPassword(email.trim());
                }}
                disabled={isDisabled}
                className="mt-2 min-h-[44px] items-center justify-center"
                accessibilityRole="button"
              >
                <Text className="text-textMain text-sm">{t('login.forgotPassword')}</Text>
              </TouchableOpacity>
            )}

            {!isUpgrade && (
              <TouchableOpacity
                onPress={toggleMode}
                disabled={isBusy}
                className="mt-4 py-1"
                accessibilityRole="button"
              >
                <Text className="text-textMuted text-center text-sm">
                  {isSignUp ? t('login.switchToSignIn') : t('login.switchToSignUp')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {isFormOpen && hasSocialProviders && (
          <>
            <Divider label={t('login.or')} />

            {providers.google && (
              <TouchableOpacity
                onPress={() => run('google', isUpgrade ? linkGoogle : signInWithGoogle)}
                disabled={isDisabled}
                accessibilityRole="button"
                className={`bg-white/10 border border-white/20 rounded-xl h-14 items-center justify-center mb-3 ${
                  isDisabled ? 'opacity-60' : ''
                }`}
              >
                {pending === 'google' ? (
                  <ActivityIndicator size="small" color="#E5E5E5" />
                ) : (
                  <Text className="text-textMain text-lg font-semibold">
                    {t('login.continueWithGoogle')}
                  </Text>
                )}
              </TouchableOpacity>
            )}

            {providers.apple && (
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
                cornerRadius={12}
                style={{ width: '100%', height: 56 }}
                onPress={() => {
                  if (!isDisabled) {
                    run('apple', isUpgrade ? linkApple : signInWithApple);
                  }
                }}
              />
            )}
          </>
        )}

        <LegalNote />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
