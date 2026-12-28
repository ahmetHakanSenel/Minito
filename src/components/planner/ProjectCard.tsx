import React, { useCallback, useEffect, useState } from 'react';
import { Keyboard, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronDown, Circle, CheckCircle2, Play, Plus, Trash2 } from 'lucide-react-native';
import Animated, {
  FadeInDown,
  FadeIn,
  LinearTransition,
  useSharedValue,
  useAnimatedStyle,
  useReducedMotion,
  withSpring,
  withTiming,
  Easing,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Project, Task, formatDueDate, useProjects } from '../../context/ProjectContext';
import { TITLE_LIMITS } from '../../features/planner/model';
import { useTranslation } from 'react-i18next';
import { useCaps } from '../../lib/i18n/caps';
import { useDialog } from '../feedback/Dialog';
import { haptics } from '../../lib/ui/haptics';
import { PRESS_SPRING } from '../../lib/ui/motion';
import { sessionSetup } from '../../lib/ui/sessionSetup';

const AnimatedView = Animated.createAnimatedComponent(View);

// ============================================================================
// ANIMATED PROGRESS BAR COMPONENT
// ============================================================================

interface AnimatedProgressBarProps {
  progress: number;
  color: string;
}

const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({ progress, color }) => {
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(progress, {
      duration: 400,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
  }, [animatedProgress, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.value}%`,
    backgroundColor: color,
  }));

  return (
    <View style={styles.progressBar}>
      <Animated.View style={[styles.progressFill, progressStyle]} />
    </View>
  );
};

// A triangle's middle is not the middle of its box; nudged so it looks centred in the circle.
function PlayGlyph() {
  return <Play size={15} color="#FFFFFF" fill="#FFFFFF" style={styles.playGlyph} />;
}

// ============================================================================
// TASK ITEM COMPONENT
// ============================================================================

interface TaskItemProps {
  task: Task;
  onToggle: () => void;
  onStartFocus: (task: Task) => void;
  isNextStep?: boolean;
}

const TaskItem: React.FC<TaskItemProps> = ({
  task,
  onToggle,
  onStartFocus,
  isNextStep = false,
}) => {
  const { t } = useTranslation();
  const handleStartFocus = useCallback(() => {
    haptics.press();
    onStartFocus(task);
  }, [task, onStartFocus]);

  // Silent Focus: Next step is fully visible, others are muted
  const itemOpacity = isNextStep && !task.isCompleted ? 1 : 0.6;

  return (
    <View style={[styles.taskItem, { opacity: itemOpacity }]}>
      <TouchableOpacity
        onPress={onToggle}
        style={styles.taskCheckbox}
        hitSlop={{ left: 16 }}
        accessibilityRole="checkbox"
        accessibilityLabel={task.title}
        accessibilityState={{ checked: task.isCompleted }}
      >
        {task.isCompleted ? (
          <CheckCircle2 size={20} color="#34D399" strokeWidth={2} />
        ) : (
          <Circle size={20} color="rgba(255,255,255,0.4)" strokeWidth={2} />
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.taskTextContainer}
        onPress={handleStartFocus}
        disabled={task.isCompleted}
        accessibilityRole="button"
        accessibilityLabel={t('planner.startFocusOn', { title: task.title })}
        accessibilityState={{ disabled: task.isCompleted }}
      >
        <Text
          style={[
            styles.taskText,
            task.isCompleted && styles.taskTextCompleted,
            isNextStep && !task.isCompleted && styles.taskTextNextStep,
          ]}
        >
          {task.title}
        </Text>
      </TouchableOpacity>

      {/* Only the next step carries the button. Any other still starts from its title; eight
          identical triangles in a column would say that they are all next. */}
      {isNextStep && !task.isCompleted && (
        <TouchableOpacity
          onPress={handleStartFocus}
          style={styles.playButton}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={t('planner.startFocusOn', { title: task.title })}
        >
          <PlayGlyph />
        </TouchableOpacity>
      )}
    </View>
  );
};

// ============================================================================
// NEXT STEP PREVIEW COMPONENT (Collapsed State)
// ============================================================================

interface NextStepPreviewProps {
  task: Task;
  onStartFocus: (task: Task) => void;
}

const NextStepPreview: React.FC<NextStepPreviewProps> = ({ task, onStartFocus }) => {
  const { t } = useTranslation();
  const caps = useCaps();
  const handleStartFocus = useCallback(() => {
    haptics.press();
    onStartFocus(task);
  }, [task, onStartFocus]);

  return (
    <TouchableOpacity
      style={styles.nextStepContainer}
      onPress={handleStartFocus}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={t('planner.startFocusOn', { title: task.title })}
    >
      <View style={styles.nextStepWords}>
        <Text style={styles.nextStepLabel}>{caps(t('planner.nextStep'))}</Text>
        <Text style={styles.nextStepText} numberOfLines={2}>
          {task.title}
        </Text>
      </View>
      <View style={styles.playButton}>
        <PlayGlyph />
      </View>
    </TouchableOpacity>
  );
};

// ============================================================================
// ADD TASK ROW
// ============================================================================

interface AddTaskRowProps {
  title: string;
  onChangeTitle: (title: string) => void;
  onAdd: (title: string) => void;
}

const AddTaskRow: React.FC<AddTaskRowProps> = ({ title, onChangeTitle, onAdd }) => {
  const { t } = useTranslation();
  const canAdd = title.trim().length > 0;

  const submit = () => {
    if (!canAdd) return;
    haptics.tap();
    onAdd(title);
    onChangeTitle('');
  };

  return (
    <View style={styles.addTaskRow}>
      <TextInput
        style={styles.addTaskInput}
        value={title}
        onChangeText={onChangeTitle}
        placeholder={t('planner.subtaskPlaceholder')}
        placeholderTextColor="rgba(255,255,255,0.4)"
        accessibilityLabel={t('planner.addSubtask')}
        onSubmitEditing={submit}
        // Stays open for the next one, as in the new project sheet.
        submitBehavior="submit"
        maxLength={TITLE_LIMITS.task}
        returnKeyType="done"
      />
      <TouchableOpacity
        style={styles.addTaskButton}
        onPress={submit}
        disabled={!canAdd}
        accessibilityRole="button"
        accessibilityLabel={t('planner.addSubtask')}
        accessibilityState={{ disabled: !canAdd }}
      >
        <Plus size={20} color={canAdd ? '#8B5CF6' : 'rgba(255,255,255,0.3)'} />
      </TouchableOpacity>
    </View>
  );
};

// ============================================================================
// PROJECT CARD COMPONENT
// ============================================================================

interface ProjectCardProps {
  project: Project;
  isExpanded: boolean;
  onToggle: () => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, isExpanded, onToggle }) => {
  const { t } = useTranslation();
  const dialog = useDialog();
  const { addTask, toggleTask, getNextStep, deleteProject } = useProjects();
  // Held here, not in the row: closing the card takes the row away, not what was typed in it.
  const [draftTask, setDraftTask] = useState('');
  const scale = useSharedValue(1);
  const chevronRotation = useSharedValue(0);

  useEffect(() => {
    chevronRotation.value = withTiming(isExpanded ? 180 : 0, {
      duration: 200,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
  }, [chevronRotation, isExpanded]);

  const handlePressIn = () => {
    scale.value = withSpring(0.98, PRESS_SPRING);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, PRESS_SPRING);
  };

  const handleLongPress = async () => {
    haptics.warning();
    const confirmed = await dialog.confirm({
      title: t('planner.deleteTitle'),
      message: t('planner.deleteMessage', { title: project.title }),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      destructive: true,
    });
    if (confirmed) deleteProject(project.id);
  };

  const handlePress = () => {
    haptics.tap();
    onToggle();
  };

  const handleToggleTask = useCallback(
    (taskId: string) => {
      toggleTask(project.id, taskId);
    },
    [project.id, toggleTask]
  );

  const handleStartFocus = useCallback(
    (task: Task) => {
      Keyboard.dismiss();
      sessionSetup.open({ projectId: project.id, taskId: task.id, title: task.title });
    },
    [project.id]
  );

  // ========================================================================
  // ANIMATIONS
  // ========================================================================

  const reducedMotion = useReducedMotion();
  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const chevronAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${interpolate(chevronRotation.value, [0, 180], [0, 180], Extrapolation.CLAMP)}deg`,
      },
    ],
  }));

  const nextStep = getNextStep(project);
  // Found once, rather than once per row inside the map.
  const nextStepIndex = project.tasks.findIndex((task) => !task.isCompleted);
  const formattedDueDate = formatDueDate(project.dueDate);

  return (
    <AnimatedView
      entering={FadeIn.duration(200)}
      // With reduced motion Reanimated skips the transition and the new size along with it: the open
      // card kept its closed height, and the next one was drawn over it.
      layout={reducedMotion ? undefined : LinearTransition.duration(200)}
      style={styles.item}
    >
      {/* Project Card */}
      <AnimatedView style={[styles.projectCard, cardAnimatedStyle]}>
        {/* Only the top opens and closes the card. As one button around everything, it closed on
            any tap that missed a control inside, and hid those controls from VoiceOver. */}
        <TouchableOpacity
          style={styles.cardTop}
          onPress={handlePress}
          onLongPress={() => void handleLongPress()}
          accessibilityRole="button"
          accessibilityLabel={`${project.title}, ${project.progress}%`}
          accessibilityState={{ expanded: isExpanded }}
          accessibilityHint={t('planner.deleteHint')}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <View style={[styles.colorIndicator, { backgroundColor: project.color }]} />
              <Text style={styles.projectTitle} numberOfLines={2} ellipsizeMode="tail">
                {project.title}
              </Text>
            </View>
            <Animated.View style={chevronAnimatedStyle}>
              <ChevronDown size={20} color="rgba(255,255,255,0.5)" />
            </Animated.View>
          </View>

          {/* Progress Bar - Animated */}
          <View style={styles.progressContainer}>
            <AnimatedProgressBar progress={project.progress} color={project.color} />
            <Text style={styles.progressText} numberOfLines={1}>
              {project.progress}%
            </Text>
          </View>
        </TouchableOpacity>

        {/* Next Step (Collapsed) or All Tasks (Expanded) */}
        {!isExpanded && nextStep && (
          <NextStepPreview task={nextStep} onStartFocus={handleStartFocus} />
        )}

        {/* Due Date */}
        {formattedDueDate && !isExpanded && (
          <Text style={styles.dueDate}>{t('planner.due', { date: formattedDueDate })}</Text>
        )}

        {/* Expanded Tasks */}
        {isExpanded && (
          <AnimatedView entering={FadeInDown.duration(200)} style={styles.tasksContainer}>
            <View style={styles.tasksDivider} />
            <Text style={styles.tasksTitle}>{t('planner.subtasks')}</Text>
            {project.tasks.map((task, taskIndex) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={() => handleToggleTask(task.id)}
                onStartFocus={handleStartFocus}
                isNextStep={taskIndex === nextStepIndex}
              />
            ))}

            <AddTaskRow
              title={draftTask}
              onChangeTitle={setDraftTask}
              onAdd={(title) => addTask(project.id, title)}
            />

            {/* Due Date in expanded view */}
            {formattedDueDate && (
              <Text style={[styles.dueDate, { marginTop: 12 }]}>
                {t('planner.due', { date: formattedDueDate })}
              </Text>
            )}

            {/* Long-pressing the top of the card deletes it too, but nothing on screen said so. */}
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => void handleLongPress()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
            >
              <Trash2 size={14} color="rgba(255,255,255,0.6)" strokeWidth={2} />
              <Text style={styles.deleteButtonText}>{t('planner.delete')}</Text>
            </TouchableOpacity>
          </AnimatedView>
        )}
      </AnimatedView>
    </AnimatedView>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  item: {
    marginBottom: 12,
  },
  projectCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  // Reaches the card's edges, over its padding, so there is no dead rim around the title.
  cardTop: {
    marginTop: -16,
    marginHorizontal: -16,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitleRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  colorIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  projectTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
    minWidth: 36,
    textAlign: 'right',
  },
  nextStepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    // Silent Focus: Subtle container, not attention-grabbing
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  nextStepWords: {
    flex: 1,
  },
  nextStepLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#71717a', // Muted zinc
    letterSpacing: 0.5,
  },
  nextStepText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#FFFFFF', // Full brightness - the "anchor"
    fontWeight: '600',
    marginTop: 2,
  },
  dueDate: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.4)',
  },
  tasksContainer: {
    marginTop: 12,
  },
  tasksDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 12,
  },
  tasksTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 2,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // With the card's padding beside it, 48 across as well.
  taskCheckbox: {
    width: 32,
    height: 48,
    justifyContent: 'center',
  },
  // The title starts a session, so the whole height of the row belongs to it.
  taskTextContainer: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  taskText: {
    fontSize: 14,
    color: '#FFFFFF',
  },
  taskTextCompleted: {
    color: 'rgba(255, 255, 255, 0.4)',
    textDecorationLine: 'line-through',
  },
  taskTextNextStep: {
    color: '#A78BFA',
    fontWeight: '500',
  },
  playButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#7C4DEB',
  },
  playGlyph: {
    marginLeft: 2,
  },
  addTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  addTaskInput: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  addTaskButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    minHeight: 36,
    marginTop: 14,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  deleteButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
  },
});
