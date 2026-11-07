import type { RoutineStep, SessionExercise, WorkoutSection, WorkoutTemplate } from './types'

function createTemplateExerciseId(templateId: string) {
  const suffix = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  return `${templateId}-custom-${suffix}`
}

export function createTemplateStep(templateId: string, exerciseId: string, section: WorkoutSection): RoutineStep {
  const targetSets = section === 'strength' || section === 'core' ? 3 : 1
  return {
    templateExerciseId: createTemplateExerciseId(templateId),
    exerciseId,
    section,
    targetSets,
    prescription: targetSets === 1 ? '1 Durchgang' : `${targetSets} Arbeitssätze`,
    note: '',
    restSeconds: 150,
  }
}

export function addTemplateStep(template: WorkoutTemplate, step: RoutineStep, afterTemplateExerciseId?: string): WorkoutTemplate {
  const steps = [...template.steps]
  const afterIndex = afterTemplateExerciseId
    ? steps.findIndex((item) => item.templateExerciseId === afterTemplateExerciseId)
    : -1
  if (afterIndex >= 0) steps.splice(afterIndex + 1, 0, step)
  else {
    const section = step.section ?? (template.kind === 'routine' ? 'routine' : 'strength')
    const lastSectionIndex = steps.reduce((lastIndex, item, index) =>
      (item.section ?? (template.kind === 'routine' ? 'routine' : 'strength')) === section ? index : lastIndex, -1)
    steps.splice(lastSectionIndex + 1, 0, step)
  }
  return { ...template, steps }
}

export function updateTemplateStep(template: WorkoutTemplate, templateExerciseId: string, updates: Partial<RoutineStep>): WorkoutTemplate {
  return {
    ...template,
    steps: template.steps.map((step) => step.templateExerciseId === templateExerciseId ? { ...step, ...updates } : step),
  }
}

export function removeTemplateStep(template: WorkoutTemplate, templateExerciseId: string): WorkoutTemplate {
  return { ...template, steps: template.steps.filter((step) => step.templateExerciseId !== templateExerciseId) }
}

export function moveTemplateStep(template: WorkoutTemplate, templateExerciseId: string, direction: -1 | 1): WorkoutTemplate {
  const steps = [...template.steps]
  const currentIndex = steps.findIndex((step) => step.templateExerciseId === templateExerciseId)
  if (currentIndex < 0) return template
  const section = steps[currentIndex].section ?? (template.kind === 'routine' ? 'routine' : 'strength')
  const sectionIndexes = steps
    .map((step, index) => ({ step, index }))
    .filter(({ step }) => (step.section ?? (template.kind === 'routine' ? 'routine' : 'strength')) === section)
    .map(({ index }) => index)
  const position = sectionIndexes.indexOf(currentIndex)
  const targetIndex = sectionIndexes[position + direction]
  if (targetIndex === undefined) return template
  ;[steps[currentIndex], steps[targetIndex]] = [steps[targetIndex], steps[currentIndex]]
  return { ...template, steps }
}

export function applySessionExerciseToTemplate(
  template: WorkoutTemplate,
  exercise: SessionExercise,
  afterTemplateExerciseId?: string,
): { template: WorkoutTemplate; templateExerciseId: string } {
  const existingId = exercise.templateExerciseId
  const updates: Partial<RoutineStep> = {
    exerciseId: exercise.exerciseId,
    section: exercise.section,
    prescription: exercise.prescription,
    note: exercise.note,
    targetSets: exercise.targetSets,
    restSeconds: exercise.restSeconds,
  }
  if (existingId && template.steps.some((step) => step.templateExerciseId === existingId)) {
    const existingStep = template.steps.find((step) => step.templateExerciseId === existingId)!
    const permanentUpdates = exercise.source === 'replacement' ? { ...updates, note: existingStep.note } : updates
    return { template: updateTemplateStep(template, existingId, permanentUpdates), templateExerciseId: existingId }
  }
  const step = { ...createTemplateStep(template.id, exercise.exerciseId, exercise.section), ...updates }
  return {
    template: addTemplateStep(template, step, afterTemplateExerciseId),
    templateExerciseId: step.templateExerciseId!,
  }
}
