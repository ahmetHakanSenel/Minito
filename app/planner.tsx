import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  Modal,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeArea } from '../src/components/layout/SafeArea';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useCaps } from '../src/lib/i18n/caps';
import { ArrowLeft, Check, Plus, X, ListPlus, Trash2, ListChecks } from 'lucide-react-native';
import Animated, { FadeIn, FadeOut, SlideInUp, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useProjects } from '../src/context/ProjectContext';
import { TITLE_LIMITS } from '../src/features/planner/model';
import { ProjectCard } from '../src/components/planner/ProjectCard';
import { BehindSessionSetup, SessionSetupModal } from '../src/modals';
import { EmptyState } from '../src/components/feedback/EmptyState';
import { suggestSubtasks } from '../src/features/planner/suggestSubtasks';
import { saveAiConsent } from '../src/lib/storage/aiConsentStore';
import { haptics } from '../src/lib/ui/haptics';
import { goBack } from '../src/lib/ui/navigation';
import { useAnnounce } from '../src/lib/ui/useAnnounce';

const AnimatedView = Animated.createAnimatedComponent(View);

// ============================================================================
// ADD PROJECT MODAL COMPONENT
// ============================================================================

interface ManualTask {
  id: string;
  title: string;
}

interface AddProjectModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (title: string, color: string, manualTasks: string[]) => void;
  /** The project's text calls for crisis support rather than a plan. */
  onCrisis: () => void;
}

const PROJECT_COLORS = ['#8B5CF6', '#34D399', '#60A5FA', '#F472B6', '#FBBF24', '#F87171'];

// Six unlabelled circles are six identical buttons to a screen reader.
const PROJECT_COLOR_NAMES: Record<string, string> = {
  '#8B5CF6': 'planner.colors.purple',
  '#34D399': 'planner.colors.green',
  '#60A5FA': 'planner.colors.blue',
  '#F472B6': 'planner.colors.pink',
  '#FBBF24': 'planner.colors.amber',
  '#F87171': 'planner.colors.red',
};

const SUGGESTION_PROBLEMS = {
  refused: 'tasks.refusedMessage',
  limited: 'planner.suggestLimited',
  unavailable: 'planner.suggestUnavailable',
} as const;

const AddProjectModal: React.FC<AddProjectModalProps> = ({ visible, onClose, onAdd, onCrisis }) => {
  const { t } = useTranslation();
  const caps = useCaps();
  const [title, setTitle] = useState('');
  const [selectedColor, setSelectedColor] = useState(PROJECT_COLORS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [suggestedTasks, setSuggestedTasks] = useState<string[]>([]);
  // Why there are no suggestions, as a translation key.
  const [suggestionProblem, setSuggestionProblem] = useState<string | null>(null);
  // Asked inside the sheet: a dialog cannot open over another modal on iOS.
  const [isAskingConsent, setIsAskingConsent] = useState(false);
  // An answer can take many seconds. One that arrives after the sheet was closed belongs to a
  // project nobody is looking at any more.
  const suggestionRequest = useRef(0);
  const [manualTasks, setManualTasks] = useState<ManualTask[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  // A counter, not a timestamp: two subtasks added in the same millisecond would share a key,
  // and React would then reuse one row's state for the other.
  const lastTaskId = useRef(0);
  const newTaskRef = useRef<TextInput>(null);

  useAnnounce(
    isAskingConsent ? t('aiConsent.message') : suggestionProblem ? t(suggestionProblem) : null
  );
  // They appear below the button that asked for them, out of sight and hearing.
  useAnnounce(suggestedTasks.length > 0 ? t('planner.suggestionsTitle') : null);

  const nextTaskId = () => {
    lastTaskId.current += 1;
    return `task-${lastTaskId.current}`;
  };

  // A new subtask lands below the fold once the list is long. Bring it into view, after the
  // layout that added it.
  const revealNewTask = () => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  // What was typed stays for the next time the sheet opens: a back press is easily a mistake, and
  // the suggestions in it cost one of the day's plans.
  const handleClose = () => {
    suggestionRequest.current += 1;
    setIsGenerating(false);
    setSuggestionProblem(null);
    setIsAskingConsent(false);
    onClose();
  };

  const startOver = () => {
    setTitle('');
    setSelectedColor(PROJECT_COLORS[0]);
    setSuggestedTasks([]);
    setManualTasks([]);
    setNewTaskText('');
  };

  const handleAdd = () => {
    if (title.trim()) {
      haptics.success();
      onAdd(
        title.trim(),
        selectedColor,
        // A subtask still in the box counts: nobody means to leave behind what they just typed.
        [...manualTasks.map((task) => task.title), newTaskText.trim()].filter(Boolean)
      );
      startOver();
      handleClose();
    }
  };

  const handleAddManualTask = () => {
    if (newTaskText.trim()) {
      haptics.tap();
      setManualTasks((prev) => [...prev, { id: nextTaskId(), title: newTaskText.trim() }]);
      setNewTaskText('');
      revealNewTask();
    }
  };

  const handleRemoveManualTask = (id: string) => {
    haptics.tap();
    setManualTasks((prev) => prev.filter((task) => task.id !== id));
  };

  const handleAddSuggestedToManual = (task: string) => {
    haptics.tap();
    if (manualTasks.some((existing) => existing.title === task)) return;
    setManualTasks((prev) => [...prev, { id: nextTaskId(), title: task }]);
    revealNewTask();
  };

  const handleSuggestSubtasks = async () => {
    if (!title.trim()) return;
    // The suggestions come below this button, which is where the keyboard would cover them.
    Keyboard.dismiss();
    suggestionRequest.current += 1;
    const request = suggestionRequest.current;
    setIsGenerating(true);
    setSuggestionProblem(null);
    haptics.press();
    const result = await suggestSubtasks(title.trim());
    if (request !== suggestionRequest.current) return;

    setIsGenerating(false);
    if (result.status === 'needsConsent') {
      setIsAskingConsent(true);
      return;
    }
    if (result.status === 'crisis') {
      startOver();
      handleClose();
      onCrisis();
      return;
    }
    if (result.status === 'ready') {
      setSuggestedTasks(result.titles);
      return;
    }
    haptics.error();
    setSuggestionProblem(SUGGESTION_PROBLEMS[result.status]);
  };

  const handleConsent = async (isAllowed: boolean) => {
    haptics.tap();
    setIsAskingConsent(false);
    // "Not now" is not a no. Saved as one, it would also end the question on the home screen.
    if (!isAllowed) return;
    await saveAiConsent('granted');
    await handleSuggestSubtasks();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      // Without this the overlay stops short of the status bar on Android, leaving a strip of
      // the screen behind it showing through.
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      {/* Edge-to-edge Android no longer resizes the window for the keyboard, so both platforms pad. */}
      <KeyboardAvoidingView style={modalStyles.overlay} behavior="padding">
        <AnimatedView
          entering={SlideInUp.duration(300).easing(Easing.out(Easing.cubic))}
          exiting={FadeOut.duration(200)}
          style={modalStyles.container}
        >
          {/* Header: pinned, so the way out never scrolls off the screen. */}
          <View style={modalStyles.header}>
            <Text style={modalStyles.title} accessibilityRole="header">
              {t('planner.newProject')}
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              style={modalStyles.closeButton}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
            >
              <X size={24} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </View>

          {/* The sheet grows with every subtask, so past a point the middle has to scroll. */}
          <ScrollView
            ref={scrollRef}
            style={modalStyles.body}
            contentContainerStyle={modalStyles.bodyContent}
            showsVerticalScrollIndicator={false}
            // A tap on add or delete lands on the button, instead of only closing the keyboard.
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {/* Title Input */}
            <View style={modalStyles.inputContainer}>
              <Text style={modalStyles.label}>{caps(t('planner.projectName'))}</Text>
              <TextInput
                style={modalStyles.input}
                value={title}
                onChangeText={setTitle}
                placeholder={t('planner.projectNamePlaceholder')}
                accessibilityLabel={t('planner.projectName')}
                placeholderTextColor="rgba(255,255,255,0.3)"
                // The ceiling the planner model already enforces, so nothing the person types
                // is silently cut off after the fact.
                maxLength={TITLE_LIMITS.project}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => newTaskRef.current?.focus()}
              />
            </View>

            {/* Color Picker */}
            <View style={modalStyles.colorSection}>
              <Text style={modalStyles.label}>{caps(t('planner.color'))}</Text>
              <View style={modalStyles.colorGrid}>
                {PROJECT_COLORS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      modalStyles.colorOption,
                      selectedColor === color && modalStyles.colorSelected,
                    ]}
                    onPress={() => {
                      haptics.selection();
                      setSelectedColor(color);
                    }}
                    // The ring stays this size so that six of them fit a narrow phone.
                    hitSlop={3}
                    accessibilityRole="radio"
                    accessibilityLabel={t(PROJECT_COLOR_NAMES[color])}
                    accessibilityState={{ selected: selectedColor === color }}
                  >
                    <View style={[modalStyles.colorSwatch, { backgroundColor: color }]} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[modalStyles.suggestButton, !title.trim() && { opacity: 0.5 }]}
              onPress={handleSuggestSubtasks}
              disabled={!title.trim() || isGenerating}
              accessibilityRole="button"
              // Without a label Android goes on calling it "busy" after it is done.
              accessibilityLabel={isGenerating ? t('planner.suggesting') : t('planner.suggest')}
              accessibilityState={{ disabled: !title.trim() || isGenerating, busy: isGenerating }}
            >
              <ListPlus size={18} color="#FFFFFF" strokeWidth={2} />
              <Text style={modalStyles.suggestButtonText}>
                {isGenerating ? t('planner.suggesting') : t('planner.suggest')}
              </Text>
            </TouchableOpacity>
            <Text style={modalStyles.suggestNote}>
              {isAskingConsent
                ? t('aiConsent.message')
                : t(suggestionProblem ?? 'planner.suggestNote')}
            </Text>
            {isAskingConsent && (
              <View style={modalStyles.consentActions}>
                <TouchableOpacity
                  style={modalStyles.consentButton}
                  onPress={() => void handleConsent(false)}
                  accessibilityRole="button"
                >
                  <Text style={modalStyles.consentDecline}>{t('aiConsent.notNow')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[modalStyles.consentButton, modalStyles.consentAllow]}
                  onPress={() => void handleConsent(true)}
                  accessibilityRole="button"
                >
                  <Text style={modalStyles.consentAllowText}>{t('aiConsent.allow')}</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Suggested Tasks Preview */}
            {suggestedTasks.length > 0 && (
              <AnimatedView entering={FadeIn.duration(200)} style={modalStyles.suggestedContainer}>
                <Text style={modalStyles.suggestedTitle}>{t('planner.suggestionsTitle')}</Text>
                {suggestedTasks.map((task) => {
                  const alreadyAdded = manualTasks.some((existing) => existing.title === task);
                  return (
                    <TouchableOpacity
                      key={task}
                      style={[
                        modalStyles.suggestedTaskButton,
                        alreadyAdded && modalStyles.suggestedTaskButtonAdded,
                      ]}
                      onPress={() => handleAddSuggestedToManual(task)}
                      disabled={alreadyAdded}
                      accessibilityRole="button"
                      accessibilityLabel={task}
                      accessibilityState={{ disabled: alreadyAdded }}
                    >
                      {/* Tapping an already-added suggestion did nothing, and looked no
                          different from one that would. */}
                      {alreadyAdded ? (
                        <Check size={14} color="rgba(255,255,255,0.35)" />
                      ) : (
                        <Plus size={14} color="#8B5CF6" />
                      )}
                      <Text
                        style={[
                          modalStyles.suggestedTask,
                          alreadyAdded && modalStyles.suggestedTaskAdded,
                        ]}
                      >
                        {task}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </AnimatedView>
            )}

            {/* Manual Task Input */}
            <View style={modalStyles.manualTaskSection}>
              <Text style={modalStyles.label}>{caps(t('planner.subtasks'))}</Text>
              <View style={modalStyles.manualTaskInputRow}>
                <TextInput
                  ref={newTaskRef}
                  style={modalStyles.manualTaskInput}
                  value={newTaskText}
                  onChangeText={setNewTaskText}
                  placeholder={t('planner.subtaskPlaceholder')}
                  accessibilityLabel={t('planner.addSubtask')}
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  onSubmitEditing={handleAddManualTask}
                  // Stays open for the next one: adding several subtasks in a row is the
                  // normal way this sheet is used.
                  blurOnSubmit={false}
                  maxLength={TITLE_LIMITS.task}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  style={modalStyles.manualTaskAddButton}
                  onPress={handleAddManualTask}
                  disabled={!newTaskText.trim()}
                  accessibilityRole="button"
                  accessibilityLabel={t('planner.addSubtask')}
                  accessibilityState={{ disabled: !newTaskText.trim() }}
                >
                  <Plus
                    size={20}
                    color={newTaskText.trim() ? '#8B5CF6' : 'rgba(255,255,255,0.3)'}
                  />
                </TouchableOpacity>
              </View>

              {/* Added Tasks List */}
              {manualTasks.length > 0 && (
                <View style={modalStyles.manualTasksList}>
                  {manualTasks.map((task) => (
                    <View key={task.id} style={modalStyles.manualTaskItem}>
                      <Text style={modalStyles.manualTaskText}>{task.title}</Text>
                      <TouchableOpacity
                        onPress={() => handleRemoveManualTask(task.id)}
                        hitSlop={16}
                        accessibilityRole="button"
                        accessibilityLabel={t('planner.removeSubtask', { title: task.title })}
                      >
                        <Trash2 size={16} color="rgba(255,255,255,0.4)" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Create stays in reach however long the subtask list grows. */}
          <TouchableOpacity
            style={[modalStyles.addButton, !title.trim() && { opacity: 0.5 }]}
            onPress={handleAdd}
            disabled={!title.trim()}
            accessibilityRole="button"
            accessibilityState={{ disabled: !title.trim() }}
          >
            <LinearGradient
              colors={['#8B5CF6', '#6D28D9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={modalStyles.addButtonGradient}
            >
              <Text style={modalStyles.addButtonText}>{t('planner.create')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </AnimatedView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  container: {
    backgroundColor: 'rgba(30, 30, 46, 0.98)',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    // The sheet grows with its content, but never past the screen: beyond this the middle
    // scrolls instead of pushing the create button off the bottom.
    maxHeight: '86%',
  },
  body: {
    // Without this the scroll view claims its full content height and the sheet overflows
    // again; shrinking is what lets the container's maxHeight actually bind.
    flexShrink: 1,
  },
  bodyContent: {
    paddingBottom: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 4,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  colorSection: {
    marginBottom: 20,
  },
  // Spread across the row rather than a fixed gap, so six swatches fit a narrow phone too.
  colorGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  // The selection is a ring around the swatch, inside the option's own bounds. Scaling the
  // swatch up instead pushed the first one past the card's edge, which cut its ring off.
  colorOption: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSelected: {
    borderColor: '#FFFFFF',
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  suggestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  suggestNote: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  consentActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 16,
  },
  consentButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  consentAllow: {
    backgroundColor: '#7C3AED',
  },
  consentDecline: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  consentAllowText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  suggestButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  suggestedContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  suggestedTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 8,
  },
  suggestedTaskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 8,
    marginBottom: 6,
  },
  suggestedTask: {
    fontSize: 14,
    color: '#FFFFFF',
    flex: 1,
  },
  suggestedTaskButtonAdded: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  suggestedTaskAdded: {
    color: 'rgba(255, 255, 255, 0.35)',
    textDecorationLine: 'line-through',
  },
  manualTaskSection: {
    marginBottom: 16,
  },
  manualTaskInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  manualTaskInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    minHeight: 48,
    padding: 12,
    fontSize: 14,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  manualTaskAddButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  manualTasksList: {
    marginTop: 12,
  },
  manualTaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  manualTaskText: {
    fontSize: 14,
    color: '#FFFFFF',
    flex: 1,
    marginRight: 8,
  },
  addButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 16,
  },
  addButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

// ============================================================================
// PLANNER SCREEN
// ============================================================================

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function PlannerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const caps = useCaps();
  const { projects, isAwaitingFirstSync, addProject } = useProjects();
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  // The setup sheet is heavy, so it is built once the planner itself is on screen and still.
  const [isSheetBuilt, setSheetBuilt] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => startTransition(() => setSheetBuilt(true)), 450);
    return () => clearTimeout(id);
  }, []);

  // Soonest deadline first; a project without one sits at the end rather than the top.
  const sortedProjects = useMemo(
    () =>
      [...projects].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.getTime() - b.dueDate.getTime();
      }),
    [projects]
  );

  const handleBack = () => {
    haptics.tap();
    goBack(router);
  };

  const handleToggleProject = (projectId: string) => {
    setExpandedProject(expandedProject === projectId ? null : projectId);
  };

  const handleAddProject = useCallback(
    // Only the subtasks the person typed or picked from the suggestions; nothing is invented here.
    (title: string, color: string, taskTitles: string[]) => {
      addProject({ title, color, taskTitles });
    },
    [addProject]
  );

  const handleOpenAddModal = () => {
    haptics.tap();
    setShowAddModal(true);
  };

  // One button, two surfaces: it must not be written twice and drift.
  const addButton = (
    <TouchableOpacity
      style={styles.dockedAddButton}
      onPress={handleOpenAddModal}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={t('planner.newProject')}
    >
      <Plus size={18} color="#A1A1AA" strokeWidth={2} />
      <Text style={styles.dockedAddText}>{t('planner.newProject')}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeArea style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" />

      <BehindSessionSetup>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
          >
            <ArrowLeft size={24} color="#FFFFFF" strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} accessibilityRole="header">
            {t('planner.title')}
          </Text>
          {/* Removed header add button - using bottom bar instead */}
          <View style={styles.headerSpacer} />
        </View>

        {/* Timeline. Padded for the keyboard, which would otherwise cover a card's add-task field. */}
        <KeyboardAvoidingView style={styles.scrollView} behavior="padding">
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            // So the add button works on the first tap while the keyboard is open.
            keyboardShouldPersistTaps="handled"
          >
            {/* Section Title */}
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {caps(t('planner.activeProjects'))}
            </Text>

            {/* Empty State */}
            {sortedProjects.length === 0 && (
              <EmptyState
                icon={ListChecks}
                title={t(isAwaitingFirstSync ? 'planner.unsyncedTitle' : 'planner.emptyTitle')}
                description={t(isAwaitingFirstSync ? 'planner.unsyncedText' : 'planner.emptyText')}
                action={{ label: t('planner.emptyAction'), onPress: () => setShowAddModal(true) }}
              />
            )}

            {/* Timeline View */}
            <View>
              {sortedProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  isExpanded={expandedProject === project.id}
                  onToggle={() => handleToggleProject(project.id)}
                />
              ))}
            </View>

            {/* Room for the docked bar, and for the sound button above it: the last card can be
                scrolled clear of both. */}
            <View style={{ height: 140 + insets.bottom }} />
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Add Project Modal */}
        <AddProjectModal
          visible={showAddModal}
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddProject}
          onCrisis={() => router.push('/panic')}
        />

        {/* Docked clear of the system gesture area. An empty planner has the button in its middle. */}
        {sortedProjects.length > 0 ? (
          <View style={styles.dockedBottomBar}>
            {Platform.OS === 'ios' ? (
              <BlurView
                intensity={80}
                tint="dark"
                style={[styles.bottomBarSurface, { paddingBottom: insets.bottom }]}
              >
                {addButton}
              </BlurView>
            ) : (
              // Android's blur is costly and uneven across versions; a flat surface reads the same.
              <View
                style={[
                  styles.bottomBarSurface,
                  styles.androidBottomBar,
                  { paddingBottom: insets.bottom },
                ]}
              >
                {addButton}
              </View>
            )}
          </View>
        ) : null}
      </BehindSessionSetup>

      {isSheetBuilt ? <SessionSetupModal /> : null}
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSpacer: {
    width: 48,
    height: 48,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1,
    marginTop: 8,
    marginBottom: 12,
  },
  // Docked Bottom Bar - "Silent Focus" Design
  dockedBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    // As tall as its button plus whatever the system reserves below it, so the button never
    // ends up under a home indicator.
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  // Covers the system's strip as well, or the cards would show again below the bar.
  bottomBarSurface: {
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  androidBottomBar: {
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
  },
  dockedAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 24,
  },
  dockedAddText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#A1A1AA',
    letterSpacing: 0.3,
  },
});
