import React, { useState, useRef, useCallback, useEffect, useEffectEvent } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname, useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useCaps } from '../src/lib/i18n/caps';
import { Bell, BellRing, UserPlus, X } from 'lucide-react-native';
import { TaskInput, OfflineBanner, MinitoIcon } from '../src/components';
import { HeaderUserWidget } from '../src/components/layout';
import { BehindDashboard, DashboardModal, type MenuScreen } from '../src/modals';
import { useAuth } from '../src/features/auth/controller/AuthContext';
import { DisplayNameEditor } from '../src/features/auth/ui/DisplayNameEditor';
import { useSystemHealth } from '../src/features/health/controller/useSystemHealth';
import { ServiceNotice } from '../src/features/health/ui/ServiceNotice';
import { useAiConsent } from '../src/features/tasks/controller/useAiConsent';
import { usePlanReminder } from '../src/features/tasks/controller/usePlanReminder';
import { useTaskBreakdowns } from '../src/features/tasks/controller/useTaskBreakdowns';
import { BreakdownProgress } from '../src/features/tasks/ui/BreakdownProgress';
import { ExampleTasks } from '../src/features/tasks/ui/ExampleTasks';
import { ReminderSheet } from '../src/features/tasks/ui/ReminderSheet';
import { TaskHistoryList } from '../src/features/tasks/ui/TaskHistoryList';
import type {
  BreakdownContent,
  BreakdownOutcome,
  TaskBreakdown,
} from '../src/repositories/taskRepository';
import { opensIn } from '../src/features/tasks/planLimit';
import {
  focusRoute,
  historyRoute,
  type FocusLaunchOptions,
} from '../src/features/tasks/focusLaunch';
import { confirmDeleteBreakdown } from '../src/features/tasks/ui/confirmDeleteBreakdown';
import { useDialog } from '../src/components/feedback/Dialog';
import { onPlanNotificationPressed } from '../src/lib/notifications/pressed';
import { trackUsage } from '../src/lib/usage/usageEvents';
import { formatWallClock } from '../src/lib/time/duration';
import { useIs24Hour } from '../src/lib/time/useIs24Hour';
import { haptics } from '../src/lib/ui/haptics';
import { homeMenu } from '../src/lib/ui/homeMenu';
import { useKeepAboveKeyboard } from '../src/lib/ui/useKeepAboveKeyboard';
import type { PlanLimit } from '../src/lib/api/breakTask';
import { FallbackReason } from '../src/safety';
import {
  loadActiveSession,
  clearActiveSession,
  type ActiveSession,
} from '../src/lib/storage/activeSessionStore';
import { loadPreferences, updatePreferences } from '../src/lib/storage/preferencesStore';

// Room for "Add your name" on two lines, at the phone's normal text size.
const NAME_MIN_WIDTH = 72;

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function HomeScreen() {
  const { t } = useTranslation();
  const caps = useCaps();
  const { fontScale } = useWindowDimensions();
  const dialog = useDialog();
  const { user, displayName, isGuest, signOut, updateDisplayName } = useAuth();
  const userId = user?.id ?? null;
  const askAiConsent = useAiConsent();
  const { items, hasMore, historyStatus, isBreakingDown, refresh, breakDown, readyMade, remove } =
    useTaskBreakdowns();
  const {
    snapshot: healthSnapshot,
    isChecking: isCheckingHealth,
    refresh: refreshHealth,
  } = useSystemHealth();
  const [input, setInput] = useState('');
  const [isOffline, setIsOffline] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  // Counts as dismissed until the earlier answer is read, so that a card once turned down does
  // not flash up.
  const [isNamePromptDismissed, setIsNamePromptDismissed] = useState(true);
  useEffect(() => {
    loadPreferences()
      .then(({ nameDeclinedBy }) => setIsNamePromptDismissed(nameDeclinedBy === userId))
      .catch(() => {});
  }, [userId]);
  const [resumableSession, setResumableSession] = useState<ActiveSession | null>(null);
  const reminder = usePlanReminder(resumableSession);
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const is24Hour = useIs24Hour();
  const pathname = usePathname();
  // Read when a plan arrives, which can be long after the press that asked for it.
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const nameEditorRef = useRef<View>(null);
  const taskInputAreaRef = useRef<View>(null);
  // Points at whichever input area currently owns the keyboard.
  const keyboardTargetRef = useRef<View | null>(null);
  const keyboardScroll = useKeepAboveKeyboard(scrollRef, keyboardTargetRef);

  // On a first visit the task is the one thing to answer: a name and an account can wait until
  // there is a plan to put them to.
  const hasPlans = items.length > 0;
  const showNameEditor = isEditingName || (!displayName && !isNamePromptDismissed && hasPlans);
  const isNewcomer = !hasPlans && (historyStatus === 'ready' || historyStatus === 'unavailable');

  // Returning from focus mode changes the resumable session, task progress and possibly
  // connectivity, so everything the dashboard shows is re-checked on focus.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadActiveSession()
        .then((session) => {
          if (!cancelled) setResumableSession(session);
        })
        // No crumb is the same as no session to resume.
        .catch(() => {});
      refresh();
      refreshHealth();
      return () => {
        cancelled = true;
      };
    }, [refresh, refreshHealth])
  );

  const openMenu = () => {
    Keyboard.dismiss();
    homeMenu.open();
  };

  const openNameEditor = () => {
    haptics.selection();
    setIsEditingName(true);
  };

  const closeNameEditor = () => {
    Keyboard.dismiss();
    setIsEditingName(false);
    setIsNamePromptDismissed(true);
    if (!displayName) void updatePreferences({ nameDeclinedBy: userId });
  };

  const saveDisplayName = async (name: string) => {
    await updateDisplayName(name);
    Keyboard.dismiss();
    setIsEditingName(false);
    setIsNamePromptDismissed(true);
  };

  // Push, because a plan can arrive after the person has opened another one: navigate would hand the
  // new plan's id to the screen already open, and the progress of one would be saved to the other.
  const openFocus = (content: BreakdownContent, options?: FocusLaunchOptions) => {
    router.push(focusRoute(content, options));
  };

  // For a tap on this screen, where two quick ones would otherwise open the plan twice.
  const openFocusOnce = (content: BreakdownContent, options?: FocusLaunchOptions) => {
    router.navigate(focusRoute(content, options));
  };

  const handleStartExample = (content: BreakdownContent) => {
    haptics.press();
    openFocusOnce(content, { isExample: true });
  };

  const resume = (session: ActiveSession) => {
    openFocusOnce(
      {
        title: session.input,
        steps: session.steps,
        empathyBridge: session.empathyBridge,
        firstStepHook: session.firstStepHook,
        stoppingPoint: session.stoppingPoint ?? null,
      },
      {
        taskId: session.taskId,
        resumeStepIndex: session.currentStepIndex,
        requestId: session.requestId,
        readyMadeReason: session.readyMadeReason,
        isExample: session.isExample,
      }
    );
  };

  const handleResumeSession = () => {
    if (!resumableSession) return;
    haptics.press();
    resume(resumableSession);
  };

  // Someone who went on with another plan is left alone.
  const isAtWork = () => pathnameRef.current === '/focus' || pathnameRef.current === '/timer';

  // Pressing the reminder, or the notice that a step's time is up, goes straight to the step.
  const openAnnounced = useEffectEvent((kind: 'reminder' | 'step') => {
    if (kind === 'reminder') void trackUsage('reminder_opened');
    if (isAtWork()) return;
    loadActiveSession()
      .then((session) => {
        // Asked again: a timed session may have been brought back in the meantime.
        if (!session || isAtWork()) return;
        // Left open under the plan, these would swallow its first back press.
        setIsReminderOpen(false);
        homeMenu.close();
        resume(session);
      })
      .catch(() => {});
  });
  useEffect(() => onPlanNotificationPressed((kind) => openAnnounced(kind)), []);

  // Asked only when something would be lost. A saved plan is still in the history, at the same step.
  const handleDismissSession = async () => {
    if (!resumableSession) return;
    haptics.tap();
    const isLost = !resumableSession.taskId && !resumableSession.isExample;
    const losses = [
      isLost ? t('home.dismissUnsaved') : null,
      reminder.due ? t('home.dismissReminder') : null,
    ].filter(Boolean);
    if (losses.length > 0) {
      const confirmed = await dialog.confirm({
        title: t('home.dismissTitle'),
        message: losses.join(' '),
        confirmLabel: t('home.dismissConfirm'),
        cancelLabel: t('common.cancel'),
        destructive: true,
      });
      if (!confirmed) return;
    }
    void clearActiveSession().catch(() => {});
    void reminder.remove();
    setResumableSession(null);
  };

  /**
   * Out of plans for now. Being told to come back tomorrow is the last thing someone needs at the
   * moment they have finally written the task down, so there is always a way to start it anyway.
   */
  const offerReadyMadeSteps = async (task: string, limit?: PlanLimit) => {
    const wait = limit ? opensIn(limit.retryAfterSeconds) : null;
    const message = [
      wait ? t(`tasks.limit.opensIn.${wait.unit}`, { count: wait.count }) : t('tasks.rateLimited'),
      t('tasks.limit.readyMade'),
      limit?.isGuest ? t('tasks.limit.guest') : null,
    ]
      .filter(Boolean)
      .join('\n\n');
    const accepted = await dialog.confirm({
      title: t('tasks.limit.title'),
      message,
      confirmLabel: t('tasks.limit.useReadyMade'),
      cancelLabel: t('common.cancel'),
    });
    if (!accepted) return;
    // The task stays written, as it does without a connection: a plan of its own can still come.
    openFocus(readyMade(task), { readyMadeReason: 'unavailable' });
  };

  const handleBreakdownFailure = async (
    { reason, limit }: Extract<BreakdownOutcome, { status: 'failed' }>,
    task: string
  ) => {
    console.warn('Failed to break task:', reason);
    if (reason === FallbackReason.DB_DOWN || reason === FallbackReason.AI_DOWN) {
      setIsOffline(true);
      return;
    }
    // A guest cannot sign back in, and ending their session here would end their data too. Trying
    // again would fail the same way, so they get steps they can start with.
    if (reason === FallbackReason.AUTH_EXPIRED && isGuest) {
      if (isAtWork()) return;
      openFocus(readyMade(task), { readyMadeReason: 'unavailable' });
      return;
    }
    haptics.error();
    if (reason === FallbackReason.RATE_DOWN) {
      await offerReadyMadeSteps(task, limit);
      return;
    }
    if (reason === FallbackReason.AUTH_EXPIRED) {
      await dialog.alert({
        title: t('common.error'),
        message: t('errors.sessionExpired'),
        confirmLabel: t('login.signIn'),
      });
      // The root guard sends a signed-out user to the login screen.
      void signOut().catch(() => {});
      return;
    }
    await dialog.alert({ title: t('tasks.failedTitle'), message: t('tasks.failedMessage') });
  };

  // The button only locks once the request starts; until then the consent question is being looked up.
  const isSubmitting = useRef(false);

  const handleBreakTask = async () => {
    const trimmed = input.trim();
    if (!trimmed || isBreakingDown || isSubmitting.current) return;
    isSubmitting.current = true;

    Keyboard.dismiss();
    setIsOffline(false);
    try {
      await askAiConsent(trimmed);
      const outcome = await breakDown(trimmed);
      if (outcome.status === 'flagged') {
        if (outcome.crisis) {
          // The panic screen renders its own localized content; it needs no parameters.
          router.push('/panic');
        } else {
          await dialog.alert({
            title: t('tasks.refusedTitle'),
            message: t('tasks.refusedMessage'),
          });
        }
        return;
      }
      if (outcome.status === 'failed') {
        await handleBreakdownFailure(outcome, trimmed);
        return;
      }
      if (isAtWork()) {
        // A saved plan waits at the top of the list; for any other the task stays written.
        if (outcome.saved) setInput('');
        return;
      }
      haptics.success();
      // Steps for want of a connection are a stopgap: the task stays written, one tap from a plan
      // of its own.
      if (outcome.readyMadeReason !== 'unavailable') setInput('');
      openFocus(outcome.content, {
        taskId: outcome.saved?.id,
        requestId: outcome.requestId ?? undefined,
        readyMadeReason: outcome.readyMadeReason ?? undefined,
      });
    } catch (error) {
      console.error('Error breaking task:', error);
      setIsOffline(true);
    } finally {
      isSubmitting.current = false;
    }
  };

  const handleOpenBreakdown = (item: TaskBreakdown) => {
    haptics.selection();
    // Not push, here and below: two quick taps would open the screen twice.
    router.navigate(historyRoute(item));
  };

  const handleDeleteBreakdown = (item: TaskBreakdown) => {
    void confirmDeleteBreakdown(t, dialog, async () => {
      await remove(item.id);
      setResumableSession((session) => (session?.taskId === item.id ? null : session));
    });
  };

  const handleSeeAllHistory = () => {
    haptics.tap();
    router.navigate('/history');
  };

  const handleMenuNavigate = (screen: MenuScreen) => router.navigate(`/${screen}`);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <BehindDashboard>
        <OfflineBanner isVisible={isOffline} />

        <KeyboardAvoidingView style={styles.screen} behavior="padding">
          <ScrollView
            ref={scrollRef}
            // Below the status bar, so what is scrolled away does not run through the clock.
            style={[styles.screen, { marginTop: insets.top }]}
            contentContainerStyle={{
              flexGrow: 1,
              paddingTop: 16,
              paddingBottom: insets.bottom + 96,
              paddingHorizontal: 20,
            }}
            keyboardShouldPersistTaps="handled"
            onScroll={keyboardScroll.onScroll}
            onLayout={keyboardScroll.onLayout}
            onContentSizeChange={keyboardScroll.onContentSizeChange}
            scrollEventThrottle={16}
          >
            <View className="flex-row flex-wrap items-center justify-between gap-y-2 mb-6">
              {/* In large text the two sides do not fit on one line: the buttons go below rather
                than leaving the words here a letter's width. */}
              <View
                className="flex-1 mr-4"
                style={{ minWidth: isGuest && hasPlans ? NAME_MIN_WIDTH * fontScale : 0 }}
              >
                {displayName ? (
                  <>
                    <Text className="text-textMuted text-sm">{t('dashboard.welcome')}</Text>
                    <TouchableOpacity
                      onPress={openNameEditor}
                      accessibilityRole="button"
                      accessibilityHint={t('profile.editHint')}
                      className="min-h-[48px] justify-center"
                    >
                      <Text
                        className="text-textMain text-xl font-semibold mt-0.5"
                        numberOfLines={1}
                      >
                        {displayName}
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : hasPlans && !showNameEditor ? (
                  <TouchableOpacity
                    onPress={openNameEditor}
                    accessibilityRole="button"
                    className="min-h-[48px] justify-center"
                  >
                    <Text className="text-primary text-base font-semibold">
                      {t('profile.addName')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <View className="flex-row items-center gap-3 ml-auto">
                {/* A guest who loses this phone loses their plans, so they are offered the way to
                  keep them, once there are any. */}
                {isGuest && hasPlans ? (
                  <TouchableOpacity
                    onPress={() => {
                      haptics.press();
                      router.navigate('/account');
                    }}
                    accessibilityRole="button"
                    className="flex-row items-center gap-2 min-h-[48px] px-4 rounded-full bg-white/10 border border-white/20"
                  >
                    <UserPlus size={16} color="#E5E5E5" strokeWidth={2} />
                    <Text className="text-textMain text-sm font-medium">
                      {t('account.createShort')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
                <HeaderUserWidget onPress={openMenu} />
              </View>
            </View>

            <ServiceNotice
              snapshot={healthSnapshot}
              isChecking={isCheckingHealth}
              onRetry={() => {
                // About the last try. What is still wrong stands in the notice itself.
                setIsOffline(false);
                refreshHealth();
              }}
            />

            {showNameEditor && (
              <View ref={nameEditorRef} collapsable={false} className="mb-6">
                <DisplayNameEditor
                  initialValue={displayName ?? ''}
                  autoFocus={isEditingName}
                  onSave={saveDisplayName}
                  onClose={closeNameEditor}
                  onFocus={() => {
                    keyboardTargetRef.current = nameEditorRef.current;
                  }}
                />
              </View>
            )}

            <View className="flex-1 justify-center">
              <View className="items-center mb-6">
                <MinitoIcon size={64} />
              </View>

              <View className="rounded-3xl bg-white/5 border border-white/10 py-6">
                <View className="px-4 mb-5">
                  <Text className="text-textMain text-lg font-semibold" accessibilityRole="header">
                    {t('dashboard.coreFeatureTitle')}
                  </Text>
                  <Text className="text-textMuted text-sm mt-1">
                    {t('dashboard.coreFeatureSubtitle')}
                  </Text>
                </View>

                {resumableSession && (
                  <View className="px-4">
                    <View style={styles.resumeCard}>
                      <TouchableOpacity
                        style={styles.resumeMain}
                        onPress={handleResumeSession}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                      >
                        <Text style={styles.resumeTitle}>{caps(t('home.resumeTitle'))}</Text>
                        <Text style={styles.resumeSubtitle} numberOfLines={1}>
                          {resumableSession.input || t('home.resumeFallbackLabel')}
                        </Text>
                        <Text style={styles.resumeProgress}>
                          {t('focus.step', {
                            current: resumableSession.currentStepIndex + 1,
                            total: resumableSession.steps.length,
                          })}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => void handleDismissSession()}
                        style={styles.resumeDismiss}
                        accessibilityRole="button"
                        accessibilityLabel={t('home.resumeDismiss')}
                      >
                        <X size={16} color="#A1A1AA" />
                      </TouchableOpacity>
                      {reminder.isAvailable ? (
                        <TouchableOpacity
                          onPress={() => {
                            haptics.tap();
                            Keyboard.dismiss();
                            setIsReminderOpen(true);
                          }}
                          style={styles.resumeReminder}
                          activeOpacity={0.7}
                          accessibilityRole="button"
                        >
                          {reminder.due ? (
                            <BellRing size={15} color="#E8B96A" strokeWidth={2} />
                          ) : (
                            <Bell size={15} color="#C4B5FD" strokeWidth={2} />
                          )}
                          <Text style={styles.resumeReminderText}>
                            {reminder.due
                              ? t(reminder.due.isToday ? 'reminder.today' : 'reminder.tomorrow', {
                                  time: formatWallClock(new Date(reminder.due.at), is24Hour),
                                })
                              : t('reminder.set')}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                )}

                <View ref={taskInputAreaRef} collapsable={false}>
                  <TaskInput
                    value={input}
                    onChangeText={setInput}
                    onSubmit={handleBreakTask}
                    isLoading={isBreakingDown}
                    onFocus={() => {
                      keyboardTargetRef.current = taskInputAreaRef.current;
                    }}
                  />
                </View>

                {isBreakingDown ? (
                  <BreakdownProgress />
                ) : isNewcomer ? (
                  // One unfinished thing is enough to look at.
                  resumableSession ? null : (
                    <ExampleTasks onStart={handleStartExample} />
                  )
                ) : (
                  <TaskHistoryList
                    items={items}
                    status={historyStatus}
                    hasMore={hasMore}
                    onOpen={handleOpenBreakdown}
                    onDelete={handleDeleteBreakdown}
                    onRetry={refresh}
                    onSeeAll={handleSeeAllHistory}
                  />
                )}
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </BehindDashboard>

      <ReminderSheet
        visible={isReminderOpen}
        isSet={reminder.due !== null}
        onPick={(at) => void reminder.set(at)}
        onRemove={() => void reminder.remove()}
        onClose={() => setIsReminderOpen(false)}
      />

      {/* Last, so it is drawn over everything else on the screen. */}
      <DashboardModal onNavigate={handleMenuNavigate} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  resumeCard: {
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderWidth: 1,
    borderRadius: 16,
    marginBottom: 16,
  },
  resumeMain: {
    padding: 16,
    paddingRight: 52,
  },
  resumeTitle: {
    color: '#C4B5FD',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  resumeSubtitle: {
    color: '#E5E5E5',
    fontSize: 15,
    fontWeight: '500',
  },
  resumeProgress: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 4,
  },
  resumeDismiss: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeReminder: {
    minHeight: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 92, 246, 0.22)',
  },
  resumeReminderText: {
    color: '#E5E5E5',
    fontSize: 14,
    fontWeight: '500',
  },
});
