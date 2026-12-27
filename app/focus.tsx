import React, { useState, useEffect, useRef } from 'react';
import {
  Platform,
  View,
  Text,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { FittingScrollView } from '../src/components/layout/FittingScrollView';
import { SafeArea } from '../src/components/layout/SafeArea';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useCaps } from '../src/lib/i18n/caps';
import Animated, {
  FadeInDown,
  SlideOutRight,
  LinearTransition,
  useReducedMotion,
} from 'react-native-reanimated';
import { ArrowRight, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  FocusCard,
  PremiumStepAnimation,
  ConfettiAnimation,
  FloatingAudioButton,
  InlineTimer,
} from '../src/components';
import { STEP_CELEBRATION_MS } from '../src/components/PremiumStepAnimation';
import { parseTimeFromStep } from '../src/lib/timeParser';
import { normalizeSteps, type BreakdownStep } from '../src/lib/breakdownSteps';
import { useAuroraContext } from '../src/lib/aurora';
import { saveActiveSession, clearActiveSession } from '../src/lib/storage/activeSessionStore';
import { recordFocusSession } from '../src/lib/stats/sessionStore';
import { trackUsage } from '../src/lib/usage/usageEvents';
import { unstickStep } from '../src/lib/api/unstickStep';
import type { StuckReason } from '../src/lib/api/breakTask';
import { replaceStep, shiftCompleted } from '../src/features/tasks/replaceStep';
import { useStepTimer } from '../src/features/tasks/controller/useStepTimer';
import { StuckHelp } from '../src/features/tasks/ui/StuckHelp';
import { useTaskProgressSync } from '../src/features/tasks/controller/useTaskProgressSync';
import { clearPlanReminder, dropReminderOfOtherPlan } from '../src/lib/reminders/planReminder';
import { haptics } from '../src/lib/ui/haptics';
import { goBack, goHome } from '../src/lib/ui/navigation';

const AnimatedView = Animated.createAnimatedComponent(View);

/** A malformed param must degrade to the empty state, never crash the screen. */
function parseSteps(param: string | undefined): BreakdownStep[] {
  if (!param) return [];
  try {
    return normalizeSteps(JSON.parse(param));
  } catch (error) {
    console.warn('focus: failed to parse steps param', error);
    return [];
  }
}

/**
 * A time the step itself names — "wait 30 seconds", "read for 10 minutes". Only these get a
 * countdown unasked, because only these are steps where the time is part of the instruction.
 */
function statedDuration(step: BreakdownStep) {
  return parseTimeFromStep(`${step.title} ${step.instruction}`);
}

/**
 * The model's estimate, which every step carries because the contract requires it.
 *
 * It used to be enough to put a countdown on the step, which meant every step had one, including
 * "throw away one piece of rubbish". A clock on a step that does not need timing turns a small
 * action into a test. It now seeds the timer that the reader asks for, and nothing more.
 */
function estimatedDuration(step: BreakdownStep) {
  return step.estimatedMinutes ? { minutes: step.estimatedMinutes, seconds: 0 } : null;
}

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function FocusModeScreen() {
  const { t } = useTranslation();
  const caps = useCaps();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const { setCompletionPulse } = useAuroraContext();
  const params = useLocalSearchParams<{
    steps: string;
    input: string;
    empathyBridge?: string;
    firstStepHook?: string;
    stoppingPoint?: string;
    requestId?: string;
    resumeStepIndex?: string;
    taskId?: string;
    readyMadeReason?: string;
    example?: string;
  }>();
  // The route brings the plan once. From then on it belongs to this screen, because a step someone
  // is stuck on is replaced by smaller ones.
  const [steps, setSteps] = useState(() => parseSteps(params.steps));

  const empathyBridge = params.empathyBridge || '';
  const firstStepHook = params.firstStepHook || '';
  const stoppingPoint = params.stoppingPoint || '';
  const hasEmpathyScreen = Boolean(empathyBridge || firstStepHook);

  // Restoring a saved session skips the empathy intro and jumps to the step. Route params can
  // arrive from a link, so the index is held to the steps that exist: an index past the last
  // step showed the last step without being it, and its Next button then did nothing at all.
  const initialStepIndex = params.resumeStepIndex
    ? Math.min(
        Math.max(0, parseInt(params.resumeStepIndex, 10) || 0),
        Math.max(0, steps.length - 1)
      )
    : hasEmpathyScreen
      ? -1
      : 0;
  const [currentStepIndex, setCurrentStepIndex] = useState(initialStepIndex); // -1 = empathy/hook screen
  const { syncProgress, syncSteps, markCompleted } = useTaskProgressSync(
    params.taskId,
    Math.max(0, initialStepIndex),
    params.resumeStepIndex ? steps : null
  );
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [showStepAnimation, setShowStepAnimation] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [timerCompletionLoop, setTimerCompletionLoop] = useState(false);
  // Clamped so the intro index (-1) and a stale resume index both land on a real step.
  const stepIndex = Math.min(Math.max(currentStepIndex, 0), steps.length - 1);
  const stepKey = `${stepIndex}-${steps[stepIndex]?.id}`;
  // Asking for a timer is a decision about this step, not about the whole session.
  const [timerRequestedFor, setTimerRequestedFor] = useState<string | null>(null);
  const stepTimer = useStepTimer(
    { taskId: params.taskId, input: params.input || '' },
    stepKey,
    steps[stepIndex]?.title ?? '',
    () => setTimerRequestedFor(stepKey)
  );
  const [isTimerCounting, setTimerCounting] = useState(false);
  // Why the current step looks the way it does, right after it replaced one that did not work.
  const [stuckNote, setStuckNote] = useState<{ stepId: string; text: string } | null>(null);
  const [isUnsticking, setIsUnsticking] = useState(false);
  const nextTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMounted = useRef(true);
  const isFinished = useRef(false);

  // A timer's completion pulse belongs to the step that produced it. If the
  // user advances/goes back without pressing that timer's own stop control,
  // the InlineTimer instance unmounts but nothing else told the pulse to
  // stop — it would otherwise drive the Aurora background forever. Leaving
  // a step is always the authoritative "pulse over" signal.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clearing the pulse when the step changes is what this effect is for
    setTimerCompletionLoop(false);
    setTimerRequestedFor((step) => (step === stepKey ? step : null));
  }, [stepKey]);

  const totalSteps = steps.length;
  const readyMadeReason =
    params.readyMadeReason === 'unavailable' || params.readyMadeReason === 'noConsent'
      ? params.readyMadeReason
      : undefined;
  const isExample = params.example === '1';
  const stepSource = isExample ? 'example' : readyMadeReason ? 'ready_made' : 'plan';

  // The start of a plan counts once, however often someone goes back to its first step. One that
  // was past it when it opened had its start before.
  const firstStep = useRef<'unseen' | 'seen' | 'done'>(initialStepIndex > 0 ? 'done' : 'unseen');
  useEffect(() => {
    if (currentStepIndex !== 0 || totalSteps === 0 || firstStep.current !== 'unseen') return;
    firstStep.current = 'seen';
    void trackUsage('first_step_seen', stepSource);
  }, [currentStepIndex, stepSource, totalSteps]);
  const countFirstStep = () => {
    if (firstStep.current === 'done') return;
    firstStep.current = 'done';
    void trackUsage('first_step_done', stepSource);
  };

  // Persist progress so an OS kill (user left to actually do the step —
  // the core use case) never loses the session
  useEffect(() => {
    // A finished plan was just cleared; saving it again would offer it for resuming.
    if (steps.length === 0 || isFinished.current) return;
    void saveActiveSession({
      input: params.input || '',
      steps,
      empathyBridge,
      firstStepHook,
      stoppingPoint,
      requestId: params.requestId,
      readyMadeReason,
      isExample,
      currentStepIndex: Math.max(0, currentStepIndex),
      completedSteps: [...completedSteps],
      taskId: params.taskId,
      // Losing the crumb is not worth an unhandled rejection: the session is still on screen.
    }).catch(() => {});
    // Standing on step N means steps 0..N-1 are done.
    syncProgress(Math.max(0, currentStepIndex));
    // Saves on progress only. `steps` and the texts are parsed from route params on every render,
    // so listing them would save on every render instead; they do not change while mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStepIndex, completedSteps, steps.length]);

  // Timer completion state with Aurora background pulse. The timer owns its
  // local loop; FocusMode is the only owner of the global Aurora state.
  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setCompletionPulse(timerCompletionLoop);
    });
    return () => cancelAnimationFrame(rafId);
  }, [timerCompletionLoop, setCompletionPulse]);

  // The home screen keeps one unfinished plan. With this one taking the place, a reminder that was
  // set for another would bring someone back to the wrong thing.
  // Without steps there is no plan here to take it.
  const hasPlan = steps.length > 0;
  useEffect(() => {
    if (!hasPlan) return;
    void dropReminderOfOtherPlan({ taskId: params.taskId, input: params.input || '' }).catch(
      () => {}
    );
  }, [hasPlan, params.taskId, params.input]);

  useEffect(() => {
    // Haptic feedback on mount
    haptics.tap();
  }, []);

  const isAdvancing = useRef(false);
  const handleNext = () => {
    // From empathy screen (-1) to first step (0)
    if (currentStepIndex === -1) {
      setCurrentStepIndex(0);
      haptics.press();
      return;
    }

    if (currentStepIndex < totalSteps - 1) {
      // The button locks with the next drawing, which a busy phone can keep waiting.
      if (isAdvancing.current) return;
      isAdvancing.current = true;
      countFirstStep();
      // Clear any existing next timeout
      if (nextTimeoutRef.current) {
        clearTimeout(nextTimeoutRef.current);
        nextTimeoutRef.current = null;
      }

      setCompletedSteps((previous) => new Set(previous).add(currentStepIndex));

      // Clear the previous celebration first; PremiumStepAnimation cleans itself up when
      // `visible` goes false, and a frame later it is safe to start the next one.
      setShowStepAnimation(false);
      requestAnimationFrame(() => {
        setShowStepAnimation(true);
        haptics.success();

        // Hide the celebration and show the next step in the same update, so the old step never
        // flashes back in between.
        nextTimeoutRef.current = setTimeout(() => {
          setShowStepAnimation(false);
          setCurrentStepIndex((index) => index + 1);
          isAdvancing.current = false;
          haptics.selection();
          nextTimeoutRef.current = null;
        }, STEP_CELEBRATION_MS);
      });
    }
  };

  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
      haptics.tap();
    }
  };

  const handleStuck = async (reason: StuckReason) => {
    const index = currentStepIndex;
    setIsUnsticking(true);
    const result = await unstickStep(params.input || '', steps[index], reason);
    // The person may have left while it was being worked out.
    if (!isMounted.current) return;
    setIsUnsticking(false);

    if (result.status === 'crisis') {
      router.push('/panic');
      return;
    }
    const changed = replaceStep(steps, index, result.steps);
    setSteps(changed);
    setCompletedSteps((previous) => shiftCompleted(previous, index, result.steps.length));
    setStuckNote(result.note ? { stepId: changed[index].id, text: result.note } : null);
    // The same position now holds another step, so what belonged to the old one goes.
    setTimerCompletionLoop(false);
    syncSteps(changed);
    haptics.success();
  };

  const handleComplete = () => {
    if (isFinished.current) return;
    // Recorded at the press, not when the confetti lands: someone who leaves while it falls has
    // still finished.
    isFinished.current = true;
    countFirstStep();
    setCompletedSteps((previous) => new Set(previous).add(currentStepIndex));
    recordFinishedPlan();
    haptics.success();

    if (reducedMotion) {
      openSuccess();
      return;
    }
    // The final step has no tick animation, only confetti, whose end opens the success screen.
    setShowStepAnimation(false);
    setShowConfetti(true);
  };

  const recordFinishedPlan = () => {
    // Session finished: there is nothing left to restore.
    void clearActiveSession().catch(() => {});
    void clearPlanReminder().catch(() => {});
    markCompleted(totalSteps);
    void trackUsage('plan_finished', stepSource);

    // Log the completed step-flow for the Insights screen
    void recordFocusSession({
      durationSec: 0, // step flows are untimed; they count toward continuity, not focus minutes
      pickupCount: 0,
      completed: true,
      source: 'steps',
      stepsCompleted: totalSteps,
    }).catch(() => {});
  };

  const openSuccess = () => {
    setShowConfetti(false);
    try {
      router.replace({
        pathname: '/success',
        params: {
          totalSteps: totalSteps.toString(),
          input: params.input || '',
          // Carried through so the finished session can be scored where it ends.
          ...(params.requestId ? { requestId: params.requestId } : {}),
          ...(params.example ? { example: params.example } : {}),
        },
      });
    } catch (error) {
      console.warn('Navigation error:', error);
    }
  };

  // The ref holds a timer id, not a node: reading it at unmount is the point, because the
  // pending celebration is exactly what has to be cancelled.
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (nextTimeoutRef.current) clearTimeout(nextTimeoutRef.current);
    };
  }, []);

  if (steps.length === 0) {
    return (
      <SafeArea style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="light-content" />
        <View style={styles.emptyContainer}>
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t('home.noSteps')}</Text>
            {/* Without this the screen is a dead end: no steps, no header, nothing to press. */}
            <TouchableOpacity
              onPress={() => goHome(router)}
              accessibilityRole="button"
              activeOpacity={0.82}
              style={styles.emptyAction}
            >
              <Text style={styles.readyButtonText}>{t('home.backHome')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeArea>
    );
  }

  // Empathy/Hook intro screen (currentStepIndex === -1)
  const isEmpathyScreen = currentStepIndex === -1 && hasEmpathyScreen;

  const currentStep = steps[stepIndex];
  const timerRequested = timerRequestedFor === stepKey;
  const stated = statedDuration(currentStep);
  const estimated = estimatedDuration(currentStep);
  // The step's own time, or the estimate once the reader has asked to see a clock.
  const timerDuration = stated ?? (timerRequested ? estimated : null);
  const isCompleted = currentStepIndex >= 0 && completedSteps.has(currentStepIndex);

  const isFinalStep = currentStepIndex === totalSteps - 1;
  const isBusy = showStepAnimation || showConfetti || isUnsticking;

  return (
    <SafeArea style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" />
      {/* Confetti animation for final step only - triggers on Focus Screen */}
      {isFinalStep && <ConfettiAnimation visible={showConfetti} onComplete={openSuccess} />}
      {/* Premium step completion animation - NOT for final step */}
      {!isFinalStep && (
        <PremiumStepAnimation
          visible={showStepAnimation}
          completedCount={currentStepIndex + 1}
          totalSteps={totalSteps}
        />
      )}
      {/* iOS has no back button. The plan is kept, so leaving is never losing it. */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            haptics.tap();
            goBack(router);
          }}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        >
          <X size={24} color="#A1A1AA" strokeWidth={2} />
        </TouchableOpacity>
      </View>
      {/* Said once, where the plan begins. Generic steps passed off as a plan for this task read
          as Minito not having understood it. */}
      {readyMadeReason && currentStepIndex <= 0 && (
        <View style={styles.readyMadeNotice}>
          <Text style={styles.readyMadeText}>{t(`focus.readyMade.${readyMadeReason}`)}</Text>
        </View>
      )}
      {/* NO ADS ALLOWED in Focus Mode - Core Law */}
      {isEmpathyScreen ? (
        /* Empathy Bridge + First Step Hook Screen */
        <AnimatedView
          key="empathy-screen"
          entering={FadeInDown.springify().damping(12).mass(0.8).stiffness(150)}
          style={styles.contentContainer}
        >
          <ScrollView
            contentContainerStyle={[
              styles.introScrollContent,
              { paddingHorizontal: Math.max(20, Math.min(32, width * 0.08)) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.empathyContainer}>
              <View style={styles.introKicker}>
                <Text style={styles.introKickerText}>{caps(t('focus.introTitle'))}</Text>
              </View>
              {empathyBridge ? (
                <View style={styles.empathyCard}>
                  <Text style={styles.empathyText}>{empathyBridge}</Text>
                </View>
              ) : null}

              {firstStepHook ? (
                <View style={styles.hookCard}>
                  <Text style={styles.hookLabel}>{caps(t('focus.startWith'))}</Text>
                  <Text style={styles.hookText}>{firstStepHook}</Text>
                </View>
              ) : null}

              <View style={styles.introHint}>
                <Text style={styles.introHintText}>
                  {t('focus.introSteps', { total: totalSteps })}
                </Text>
              </View>

              <Animated.View entering={FadeInDown.duration(220)} style={styles.readyButtonWrap}>
                {/* The same gradient every other primary action in the app uses: starting a
                    session, creating a project, confirming a dialog. This one was a flat block
                    of colour, which made the first thing a person presses the odd one out.
                    Its rounding is a plain style, as on the other primary buttons: given through
                    Pressable's style function, it rendered square on an Android device. */}
                <TouchableOpacity
                  onPress={handleNext}
                  accessibilityRole="button"
                  activeOpacity={0.82}
                  style={styles.readyButton}
                >
                  <LinearGradient
                    colors={['#8B5CF6', '#6D28D9']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.readyButtonFill}
                  >
                    <Text style={styles.readyButtonText}>{t('focus.ready')}</Text>
                    <ArrowRight size={19} color="#FFFFFF" strokeWidth={2.5} />
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </ScrollView>
        </AnimatedView>
      ) : (
        /* Regular Step Card */
        <AnimatedView
          key={`${currentStepIndex}-${currentStep.id}`}
          entering={FadeInDown.duration(220)}
          exiting={SlideOutRight.duration(220)}
          // Reanimated drops the new size, not only the movement, when motion is reduced.
          layout={reducedMotion ? undefined : LinearTransition.duration(220)}
          style={styles.contentContainer}
        >
          <FittingScrollView contentContainerStyle={styles.stepScrollContent}>
            <View style={styles.stepWrapper}>
              <FocusCard
                step={currentStep}
                stoppingPoint={isFinalStep ? stoppingPoint : undefined}
                stepNumber={currentStepIndex + 1}
                totalSteps={totalSteps}
                onNext={handleNext}
                onPrevious={currentStepIndex > 0 ? handlePrevious : undefined}
                onComplete={currentStepIndex === totalSteps - 1 ? handleComplete : undefined}
                isCompleted={isCompleted}
                isFinalStep={isFinalStep}
                disabled={isBusy}
                note={stuckNote?.stepId === currentStep.id ? stuckNote.text : undefined}
                helpSlot={
                  <StuckHelp disabled={showStepAnimation || showConfetti} onPick={handleStuck} />
                }
                timerCompletionLoop={timerCompletionLoop}
                // Offered only where the step does not already carry a time of its own, and not
                // while it counts: putting the timer away then would throw the countdown away.
                onToggleTimer={
                  !stated && estimated && !isTimerCounting
                    ? () => setTimerRequestedFor(timerRequested ? null : stepKey)
                    : undefined
                }
                isTimerOpen={timerRequested}
                timerSlot={
                  timerDuration && stepTimer.isLoaded ? (
                    <InlineTimer
                      initialMinutes={timerDuration.minutes}
                      initialSeconds={timerDuration.seconds}
                      from={stepTimer.restored}
                      onClock={stepTimer.handleClock}
                      onCompletionStateChange={setTimerCompletionLoop}
                      onCountingChange={setTimerCounting}
                    />
                  ) : undefined
                }
              />
            </View>
          </FittingScrollView>
        </AnimatedView>
      )}
      {Platform.OS === 'ios' && <FloatingAudioButton isInFocus />}
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  contentContainer: {
    flex: 1,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 8,
    paddingTop: 8,
    zIndex: 10,
  },
  closeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readyMadeNotice: {
    marginTop: 4,
    marginHorizontal: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    zIndex: 10,
  },
  readyMadeText: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 420,
    padding: 24,
    borderRadius: 24,
    backgroundColor: 'rgba(18,18,30,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  emptyText: {
    color: '#E5E5E5',
    fontSize: 17,
    lineHeight: 25,
    textAlign: 'center',
  },
  emptyAction: {
    marginTop: 20,
    alignSelf: 'center',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.9)',
  },
  introScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 24,
  },
  empathyContainer: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    alignItems: 'stretch',
    gap: 14,
  },
  introKicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginBottom: 8,
  },
  introKickerText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  empathyCard: {
    padding: 22,
    borderRadius: 24,
    backgroundColor: 'rgba(139,92,246,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.28)',
  },
  empathyText: {
    color: '#F4F4F5',
    fontSize: 21,
    lineHeight: 30,
    textAlign: 'center',
    fontWeight: '600',
  },
  hookCard: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  hookLabel: {
    color: '#A78BFA',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  hookText: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 27,
    textAlign: 'center',
    fontWeight: '500',
  },
  introHint: {
    alignItems: 'center',
    marginTop: 6,
  },
  introHintText: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 13,
  },
  readyButtonWrap: {
    marginTop: 8,
  },
  readyButton: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  readyButtonFill: {
    minHeight: 56,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  readyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  stepScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 22,
  },
  stepWrapper: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
});
