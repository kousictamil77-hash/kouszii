# FitPlanner Exercise Video Assets (`public/videos/`)

Place short, compressed MP4 (H.264) or WebM exercise demonstration videos in this directory.
Each file is automatically connected to its corresponding exercise card in FitPlanner:

| Exercise | Slug | Expected Video File (`.mp4` or `.webm`) |
| --- | --- | --- |
| Standard Push-ups | `push-ups` | `public/videos/pushups.mp4` |
| Pike Push-ups | `pike-push-ups` | `public/videos/pike-pushups.mp4` |
| Diamond Push-ups | `diamond-push-ups` | `public/videos/diamond-pushups.mp4` |
| Isometric Forearm Plank | `forearm-plank` | `public/videos/plank.mp4` |
| Bicycle Crunches | `bicycle-crunches` | `public/videos/bicycle-crunches.mp4` |
| Mountain Climbers | `mountain-climbers` | `public/videos/mountain-climbers.mp4` |
| Standard Abdominal Sit-ups | `sit-ups` | `public/videos/situps.mp4` |
| Bodyweight Air Squats | `bodyweight-squats` | `public/videos/squats.mp4` |
| Explosive Jump Squats | `jump-squats` | `public/videos/jump-squats.mp4` |
| Walking Lunges | `walking-lunges` | `public/videos/lunges.mp4` |
| Full Body Burpees | `burpees` | `public/videos/burpees.mp4` |
| Jumping Jacks | `jumping-jacks` | `public/videos/jumping-jacks.mp4` |
| Bicep Curls (Custom) | `bicep-curls` | `public/videos/bicep-curls.mp4` |
| Shoulder Press (Custom) | `shoulder-press` | `public/videos/shoulder-press.mp4` |

## Recommended Video Specs for Mobile & Desktop
- Format: `.mp4` (H.264 baseline/main profile + faststart) or `.webm` (VP9)
- Duration: 4–10 seconds looping clip
- Resolution: 720p (1280×720) or 480p for fast mobile loading
- Reference Image: Use each exercise's existing `image_url` photo in `lib/mockData.ts` as the visual reference frame when generating externally with AI image-to-video tools.
