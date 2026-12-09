export interface ExerciseVideoSpec {
  slug: string;
  exerciseName: string;
  localPath: string;
  webmPath: string;
  fileName: string;
  movementSummary: string;
}

export const EXERCISE_VIDEO_CATALOG: Record<string, ExerciseVideoSpec> = {
  'push-ups': {
    slug: 'push-ups',
    exerciseName: 'Standard Push-ups',
    localPath: '/videos/pushups.webm',
    webmPath: '/videos/pushups.mp4',
    fileName: 'pushups.webm',
    movementSummary: 'Body lowering smoothly toward the floor and pressing back up in high plank.',
  },
  'pike-push-ups': {
    slug: 'pike-push-ups',
    exerciseName: 'Pike Push-ups',
    localPath: '/videos/pike-pushups.webm',
    webmPath: '/videos/pike-pushups.mp4',
    fileName: 'pike-pushups.webm',
    movementSummary: 'Inverted V pike stance bending elbows diagonally and pressing overhead.',
  },
  'diamond-push-ups': {
    slug: 'diamond-push-ups',
    exerciseName: 'Diamond Push-ups',
    localPath: '/videos/diamond-pushups.webm',
    webmPath: '/videos/diamond-pushups.mp4',
    fileName: 'diamond-pushups.webm',
    movementSummary: 'Close-grip diamond hand placement lowering chest and locking out triceps.',
  },
  'forearm-plank': {
    slug: 'forearm-plank',
    exerciseName: 'Isometric Forearm Plank',
    localPath: '/videos/plank.webm',
    webmPath: '/videos/plank.mp4',
    fileName: 'plank.webm',
    movementSummary: 'Rigid forearm plank alignment with steady breathing and braced core.',
  },
  'bicycle-crunches': {
    slug: 'bicycle-crunches',
    exerciseName: 'Bicycle Crunches',
    localPath: '/videos/bicycle-crunches.webm',
    webmPath: '/videos/bicycle-crunches.mp4',
    fileName: 'bicycle-crunches.webm',
    movementSummary: 'Alternating elbow-to-opposite-knee rotational abdominal crunch motion.',
  },
  'mountain-climbers': {
    slug: 'mountain-climbers',
    exerciseName: 'Mountain Climbers',
    localPath: '/videos/mountain-climbers.webm',
    webmPath: '/videos/mountain-climbers.mp4',
    fileName: 'mountain-climbers.webm',
    movementSummary: 'High-plank alternating knee drives toward the chest in rhythmic tempo.',
  },
  'sit-ups': {
    slug: 'sit-ups',
    exerciseName: 'Standard Abdominal Sit-ups',
    localPath: '/videos/situps.webm',
    webmPath: '/videos/situps.mp4',
    fileName: 'situps.webm',
    movementSummary: 'Controlled abdominal flexion lifting torso toward bent knees and lowering.',
  },
  'bodyweight-squats': {
    slug: 'bodyweight-squats',
    exerciseName: 'Bodyweight Air Squats',
    localPath: '/videos/squats.webm',
    webmPath: '/videos/squats.mp4',
    fileName: 'squats.webm',
    movementSummary: 'Controlled hip-back descent to parallel squat depth and standing lockout.',
  },
  'jump-squats': {
    slug: 'jump-squats',
    exerciseName: 'Explosive Jump Squats',
    localPath: '/videos/jump-squats.webm',
    webmPath: '/videos/jump-squats.mp4',
    fileName: 'jump-squats.webm',
    movementSummary: 'Squat descent followed by explosive vertical jump and soft knee landing.',
  },
  'walking-lunges': {
    slug: 'walking-lunges',
    exerciseName: 'Walking Lunges',
    localPath: '/videos/lunges.webm',
    webmPath: '/videos/lunges.mp4',
    fileName: 'lunges.webm',
    movementSummary: 'Alternating forward step into 90-degree knee flexion and drive through front heel.',
  },
  burpees: {
    slug: 'burpees',
    exerciseName: 'Full Body Burpees',
    localPath: '/videos/burpees.webm',
    webmPath: '/videos/burpees.mp4',
    fileName: 'burpees.webm',
    movementSummary: 'Squat to plank, push-up, jump feet forward, and vertical jump.',
  },
  'jumping-jacks': {
    slug: 'jumping-jacks',
    exerciseName: 'Jumping Jacks',
    localPath: '/videos/jumping-jacks.webm',
    webmPath: '/videos/jumping-jacks.mp4',
    fileName: 'jumping-jacks.webm',
    movementSummary: 'Arms and legs jumping apart overhead and returning together rhythmically.',
  },
  'bicep-curls': {
    slug: 'bicep-curls',
    exerciseName: 'Bicep Curls',
    localPath: '/videos/bicep-curls.webm',
    webmPath: '/videos/bicep-curls.mp4',
    fileName: 'bicep-curls.webm',
    movementSummary: 'Controlled dumbbell curling flexion with elbows pinned to torso.',
  },
  'shoulder-press': {
    slug: 'shoulder-press',
    exerciseName: 'Shoulder Press',
    localPath: '/videos/shoulder-press.webm',
    webmPath: '/videos/shoulder-press.mp4',
    fileName: 'shoulder-press.webm',
    movementSummary: 'Overhead pressing movement from shoulder level to full arm extension.',
  },
};

export function resolveExerciseVideoPaths(slug?: string, explicitVideoUrl?: string): {
  primaryUrl: string;
  secondaryUrl?: string;
  expectedFileName: string;
  movementSummary?: string;
} {
  const cleanSlug = (slug || '').toLowerCase().trim();
  const catalogSpec = EXERCISE_VIDEO_CATALOG[cleanSlug];

  if (explicitVideoUrl && explicitVideoUrl.trim().length > 0) {
    const trimmed = explicitVideoUrl.trim();
    const isMp4 = trimmed.toLowerCase().endsWith('.mp4');
    const isWebm = trimmed.toLowerCase().endsWith('.webm');
    return {
      primaryUrl: trimmed,
      secondaryUrl: isMp4
        ? trimmed.replace(/\.mp4$/i, '.webm')
        : isWebm
        ? trimmed.replace(/\.webm$/i, '.mp4')
        : undefined,
      expectedFileName: catalogSpec?.fileName || `${cleanSlug || 'exercise'}.webm`,
      movementSummary: catalogSpec?.movementSummary,
    };
  }

  if (catalogSpec) {
    return {
      primaryUrl: catalogSpec.localPath,
      secondaryUrl: catalogSpec.webmPath,
      expectedFileName: catalogSpec.fileName,
      movementSummary: catalogSpec.movementSummary,
    };
  }

  const fallbackName = cleanSlug || 'exercise';
  return {
    primaryUrl: `/videos/${fallbackName}.mp4`,
    secondaryUrl: `/videos/${fallbackName}.webm`,
    expectedFileName: `${fallbackName}.mp4`,
  };
}
