import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { resolveExerciseVideoPaths } from '@/lib/exerciseVideos';
import { requireAdmin } from '@/lib/auth/session';

const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const slug = String(formData.get('slug') || '').toLowerCase().trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'A valid MP4 or WebM video file is required.' },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    const isMp4 = file.type === 'video/mp4' || lowerName.endsWith('.mp4');
    const isWebm = file.type === 'video/webm' || lowerName.endsWith('.webm');

    if (!isMp4 && !isWebm) {
      return NextResponse.json(
        { success: false, error: 'Only MP4 and WebM video files are supported.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Video file exceeds the 25 MB limit.' },
        { status: 413 }
      );
    }

    const spec = resolveExerciseVideoPaths(slug);
    const baseName = spec.expectedFileName.replace(/\.(mp4|webm)$/i, '');
    const targetFileName = `${baseName}${isWebm ? '.webm' : '.mp4'}`;
    const targetDir = path.join(process.cwd(), 'public', 'videos');
    const targetPath = path.join(targetDir, targetFileName);

    try {
      await fs.mkdir(targetDir, { recursive: true });
      const arrayBuffer = await file.arrayBuffer();
      await fs.writeFile(targetPath, Buffer.from(arrayBuffer));

      return NextResponse.json({
        success: true,
        url: `/videos/${targetFileName}`,
        fileName: targetFileName,
      });
    } catch {
      return NextResponse.json(
        {
          success: false,
          code: 'READONLY_FS',
          error: `This hosting filesystem is read-only. Place ${targetFileName} in public/videos/ and redeploy.`,
        },
        { status: 501 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save exercise video.' },
      { status: 500 }
    );
  }
}
