import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeArea } from '../../../components/layout/SafeArea';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react-native';
import { haptics } from '../../../lib/ui/haptics';
import { useAnnounce } from '../../../lib/ui/useAnnounce';
import { useKeepAboveKeyboard } from '../../../lib/ui/useKeepAboveKeyboard';
import { AuthRepositoryError, type AuthErrorCode } from '../../../repositories/authRepository';
import { useAuth } from '../controller/AuthContext';
import {
  cleanResetCode,
  isEmailAddress,
  isPasswordLongEnough,
  isResetCode,
  secondsUntilResend,
} from '../credentials';
import { INPUT_CLASS, PLACEHOLDER_COLOR } from './authStyles';

type ResetErrorCode = AuthErrorCode | 'password_too_short';

type PasswordResetFormProps = {
  /** What was typed on the sign-in form, so nobody types it twice. */
  initialEmail: string;
  /** Told the address as it stands, so the sign-in form can go on with it. */
  onClose: (email: string) => void;
};

/**
 * Two steps on one screen: ask for a code, then enter it with the new password. A code instead of
 * a link, because the mail is often read on another device, where a link could not open the app.
 */
export function PasswordResetForm({ initialEmail, onClose }: PasswordResetFormProps) {
  const { t } = useTranslation();
  const { requestPasswordReset, resetPassword } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [pending, setPending] = useState<'send' | 'save' | null>(null);
  const [errorCode, setErrorCode] = useState<ResetErrorCode | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const formRef = useRef<View>(null);
  const passwordRef = useRef<TextInput>(null);
  const keyboardScroll = useKeepAboveKeyboard(scrollRef, formRef);

  const isBusy = pending !== null;
  const isCodeStep = sentAt !== null;

  const goBack = () => {
    // Leaving while the password is being saved would hide whether it was.
    if (isBusy) return;
    haptics.tap();
    if (isCodeStep) {
      setSentAt(null);
      setCode('');
      setPassword('');
      setErrorCode(null);
    } else {
      onClose(email.trim());
    }
  };

  // This is not a route of its own, so Android's back button would leave the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  });

  useEffect(() => {
    if (sentAt === null) return undefined;
    const tick = () => setSecondsLeft(secondsUntilResend(sentAt, Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [sentAt]);

  const fail = (failure: ResetErrorCode) => {
    setErrorCode(failure);
    haptics.error();
  };

  const run = async (action: 'send' | 'save', task: () => Promise<void>) => {
    setErrorCode(null);
    setPending(action);
    try {
      await task();
      haptics.success();
    } catch (error) {
      fail(error instanceof AuthRepositoryError ? error.code : 'unknown');
    } finally {
      setPending(null);
    }
  };

  const sendCode = () => {
    const address = email.trim();
    if (!isEmailAddress(address)) {
      fail('invalid_email');
      return;
    }
    run('send', async () => {
      await requestPasswordReset(address);
      setCode('');
      setSentAt(Date.now());
    });
  };

  // Nothing to do afterwards: being signed in swaps this screen for the home screen.
  const savePassword = () => {
    if (!isResetCode(code)) {
      fail('invalid_code');
      return;
    }
    if (!isPasswordLongEnough(password)) {
      fail('password_too_short');
      return;
    }
    run('save', () => resetPassword(email.trim(), code, password));
  };

  const messageOf = (failure: ResetErrorCode) =>
    failure === 'password_too_short'
      ? t('login.errors.weak_password')
      : t(`login.errors.${failure === 'cancelled' ? 'unknown' : failure}`);
  const errorMessage = errorCode === null ? null : messageOf(errorCode);
  useAnnounce(errorMessage);
  useAnnounce(
    isCodeStep
      ? `${t('passwordReset.codeTitle')}. ${t('passwordReset.codeSubtitle', { email: email.trim() })}`
      : null
  );

  return (
    <SafeArea className="flex-1" edges={['top']}>
      <View className="flex-row items-center px-2 pt-2">
        <TouchableOpacity
          onPress={goBack}
          disabled={isBusy}
          className="w-[48px] h-[48px] items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
        </TouchableOpacity>
      </View>
      <KeyboardAvoidingView className="flex-1" behavior="padding">
        <ScrollView
          ref={scrollRef}
          onScroll={keyboardScroll.onScroll}
          onLayout={keyboardScroll.onLayout}
          onContentSizeChange={keyboardScroll.onContentSizeChange}
          scrollEventThrottle={16}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 20,
            paddingVertical: 32,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <Text
            className="text-textMain text-3xl font-bold text-center mb-2"
            accessibilityRole="header"
          >
            {t(isCodeStep ? 'passwordReset.codeTitle' : 'passwordReset.title')}
          </Text>
          <Text className="text-textMuted text-base text-center mb-8">
            {isCodeStep
              ? t('passwordReset.codeSubtitle', { email: email.trim() })
              : t('passwordReset.subtitle')}
          </Text>

          <View
            ref={formRef}
            collapsable={false}
            className="rounded-3xl bg-white/5 border border-white/10 p-5"
          >
            {errorMessage && (
              <View className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 mb-4">
                <Text className="text-red-400 text-center text-sm">{errorMessage}</Text>
              </View>
            )}

            {isCodeStep ? (
              <>
                <TextInput
                  key="code"
                  className={`${INPUT_CLASS} mb-3`}
                  placeholder={t('passwordReset.codePlaceholder')}
                  placeholderTextColor={PLACEHOLDER_COLOR}
                  accessibilityLabel={t('passwordReset.codePlaceholder')}
                  value={code}
                  onChangeText={(value) => setCode(cleanResetCode(value))}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  editable={!isBusy}
                />
                <TextInput
                  key="password"
                  ref={passwordRef}
                  className={`${INPUT_CLASS} mb-5`}
                  placeholder={t('passwordReset.newPasswordPlaceholder')}
                  placeholderTextColor={PLACEHOLDER_COLOR}
                  accessibilityLabel={t('passwordReset.newPasswordPlaceholder')}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="go"
                  onSubmitEditing={savePassword}
                  editable={!isBusy}
                />
              </>
            ) : (
              <TextInput
                key="email"
                className={`${INPUT_CLASS} mb-5`}
                placeholder={t('login.emailPlaceholder')}
                placeholderTextColor={PLACEHOLDER_COLOR}
                accessibilityLabel={t('login.emailPlaceholder')}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={sendCode}
                editable={!isBusy}
              />
            )}

            <TouchableOpacity
              onPress={isCodeStep ? savePassword : sendCode}
              disabled={isBusy}
              accessibilityRole="button"
              accessibilityLabel={t(isCodeStep ? 'passwordReset.save' : 'passwordReset.send')}
              accessibilityState={{ busy: pending === (isCodeStep ? 'save' : 'send') }}
              className={`bg-primary rounded-xl h-14 items-center justify-center ${isBusy ? 'opacity-60' : ''}`}
            >
              {pending === (isCodeStep ? 'save' : 'send') ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-white text-lg font-semibold">
                  {t(isCodeStep ? 'passwordReset.save' : 'passwordReset.send')}
                </Text>
              )}
            </TouchableOpacity>

            {isCodeStep && (
              <TouchableOpacity
                onPress={sendCode}
                disabled={isBusy || secondsLeft > 0}
                className="mt-2 min-h-[48px] items-center justify-center"
                accessibilityRole="button"
                // Without a label Android goes on calling it "busy" after it is done.
                accessibilityLabel={
                  secondsLeft > 0
                    ? t('passwordReset.resendIn', { seconds: secondsLeft })
                    : t('passwordReset.resend')
                }
                accessibilityState={{ busy: pending === 'send' }}
              >
                {pending === 'send' ? (
                  <ActivityIndicator size="small" color="#A1A1AA" />
                ) : (
                  <Text className="text-textMuted text-center text-sm">
                    {secondsLeft > 0
                      ? t('passwordReset.resendIn', { seconds: secondsLeft })
                      : t('passwordReset.resend')}
                  </Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeArea>
  );
}
