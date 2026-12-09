'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  RefreshCw,
  Zap,
  ZapOff,
  Upload,
  X,
  RotateCcw,
  Sparkles,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  captureVideoFrameToDataUrl,
  optimizeImageFileToDataUrl,
} from '@/lib/nutrition/imageOptimizer';

interface CameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalyzeImage: (dataUrl: string, mimeType: string) => Promise<void> | void;
  isAnalyzing: boolean;
  initialCapturedImage?: { dataUrl: string; mimeType: string } | null;
}

export function CameraScannerModal({
  isOpen,
  onClose,
  onAnalyzeImage,
  isAnalyzing,
  initialCapturedImage = null,
}: CameraScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [capturedPreview, setCapturedPreview] = useState<{
    dataUrl: string;
    mimeType: string;
  } | null>(initialCapturedImage);

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
    setTorchEnabled(false);
    setTorchSupported(false);
  }, []);

  const startCamera = useCallback(
    async (targetFacing: 'environment' | 'user') => {
      stopCameraTracks();
      setCameraError(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Live camera access is unavailable in this browser or requires a secure HTTPS / localhost connection. You can still upload a food image below.'
        );
        return;
      }

      try {
        // Request rear camera by default, falling back gracefully on desktop/single-cam devices
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        // Check torch capability and available video inputs
        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
          };
          setTorchSupported(Boolean(caps?.torch));
        }

        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoInputs.length > 1);
        } catch {
          setHasMultipleCameras(true);
        }

        setCameraReady(true);
      } catch (err: any) {
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Please allow camera access in your browser settings or upload a food image instead.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(
            'No camera device was detected on this device. Use the Upload Food Image option below.'
          );
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setCameraError(
            'Your camera is currently being used by another application. Close the other app or upload an image.'
          );
        } else {
          setCameraError(
            err?.message || 'Unable to access camera. You can upload a food image instead.'
          );
        }
      }
    },
    [stopCameraTracks]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCameraTracks();
      setCapturedPreview(null);
      setCameraError(null);
      return;
    }

    if (initialCapturedImage) {
      setCapturedPreview(initialCapturedImage);
      stopCameraTracks();
      return;
    }

    startCamera(facingMode);

    return () => {
      stopCameraTracks();
    };
  }, [isOpen, facingMode, initialCapturedImage, startCamera, stopCameraTracks]);

  if (!isOpen) return null;

  const handleToggleCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
  };

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()?.[0];
    if (!track || !torchSupported) return;
    const nextTorch = !torchEnabled;
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet],
      });
      setTorchEnabled(nextTorch);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current || !cameraReady) return;
    try {
      const captured = captureVideoFrameToDataUrl(videoRef.current, 1280, 0.85);
      stopCameraTracks();
      setCapturedPreview(captured);
    } catch (err: any) {
      setCameraError(err?.message || 'Could not capture frame from camera.');
    }
  };

  const handleRetake = () => {
    setCapturedPreview(null);
    startCamera(facingMode);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setCameraError(null);
      const optimized = await optimizeImageFileToDataUrl(file, 1280, 0.85);
      stopCameraTracks();
      setCapturedPreview(optimized);
    } catch (err: any) {
      setCameraError(err?.message || 'Failed to read selected image.');
    }
  };

  const handleCloseModal = () => {
    stopCameraTracks();
    setCapturedPreview(null);
    onClose();
  };

  const handleAnalyzeClick = async () => {
    if (!capturedPreview || isAnalyzing) return;
    await onAnalyzeImage(capturedPreview.dataUrl, capturedPreview.mimeType);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl p-2 sm:p-4">
      <div className="relative w-full max-w-2xl rounded-3xl glass-modal border border-emerald-500/30 overflow-hidden shadow-2xl flex flex-col max-h-[95vh]">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/90 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white font-heading">
                AI Food Camera Scanner
              </h2>
              <p className="text-[11px] text-slate-400">
                {capturedPreview
                  ? 'Review your meal photo before AI analysis'
                  : `Live ${facingMode === 'environment' ? 'Rear' : 'Front'} Camera Preview`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseModal}
            disabled={isAnalyzing}
            className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors disabled:opacity-40"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport / Preview */}
        <div className="relative bg-black flex-1 min-h-[340px] sm:min-h-[420px] flex items-center justify-center overflow-hidden">
          {capturedPreview ? (
            <img
              src={capturedPreview.dataUrl}
              alt="Captured food preview"
              className="w-full h-full max-h-[60vh] object-contain bg-black"
            />
          ) : cameraError ? (
            <div className="p-8 text-center max-w-md space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                <AlertCircle className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-white">Camera Unavailable</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{cameraError}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Camera
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-dark-bg text-xs font-extrabold flex items-center gap-2"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Food Photo
                </button>
              </div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className={`w-full h-full max-h-[60vh] object-cover ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />

              {/* Glowing Cyan & Purple AI Scanner Viewfinder Reticle */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-64 h-64 sm:w-72 sm:h-72 relative rounded-2xl shadow-[0_0_40px_-8px_rgba(6,214,199,0.35)]">
                  <span className="absolute top-0 left-0 w-9 h-9 border-t-4 border-l-4 border-[#06D6C7] rounded-tl-2xl drop-shadow-[0_0_8px_rgba(6,214,199,0.8)]" />
                  <span className="absolute top-0 right-0 w-9 h-9 border-t-4 border-r-4 border-[#8B5CF6] rounded-tr-2xl drop-shadow-[0_0_8px_rgba(139,92,246,0.8)]" />
                  <span className="absolute bottom-0 left-0 w-9 h-9 border-b-4 border-l-4 border-[#8B5CF6] rounded-bl-2xl drop-shadow-[0_0_8px_rgba(139,92,246,0.8)]" />
                  <span className="absolute bottom-0 right-0 w-9 h-9 border-b-4 border-r-4 border-[#06D6C7] rounded-br-2xl drop-shadow-[0_0_8px_rgba(6,214,199,0.8)]" />
                  <div className="absolute inset-x-3 h-0.5 bg-gradient-to-r from-[#06D6C7] via-[#3B82F6] to-[#8B5CF6] shadow-[0_0_16px_rgba(6,214,199,0.9)] animate-scan-beam" />
                </div>
              </div>

              {!cameraReady && (
                <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-3 text-slate-300">
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
                  <span className="text-xs font-medium">Requesting camera permission...</span>
                </div>
              )}

              {/* Top Overlay Quick Controls: Torch & Switch Camera */}
              <div className="absolute top-3 right-3 flex items-center gap-2">
                {torchSupported && (
                  <button
                    type="button"
                    onClick={handleToggleTorch}
                    className={`p-2.5 rounded-full backdrop-blur-md border transition-colors ${
                      torchEnabled
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:bg-slate-800'
                    }`}
                    title={torchEnabled ? 'Turn flash off' : 'Turn flash on'}
                  >
                    {torchEnabled ? <Zap className="w-4 h-4" /> : <ZapOff className="w-4 h-4" />}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleCamera}
                  className="px-3 py-2 rounded-full bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  title={
                    hasMultipleCameras
                      ? 'Switch between front and rear camera'
                      : 'Toggle front / rear camera'
                  }
                >
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{facingMode === 'environment' ? 'Rear' : 'Front'}</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Bottom Action Controls */}
        <div className="px-5 py-4 border-t border-slate-800/90 bg-slate-950/90">
          {capturedPreview ? (
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={handleRetake}
                disabled={isAnalyzing}
                className="w-full sm:flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm border border-slate-700 flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
              >
                <RotateCcw className="w-4 h-4" />
                Retake
              </button>

              <button
                type="button"
                onClick={handleAnalyzeClick}
                disabled={isAnalyzing}
                className="btn-neon-primary w-full sm:flex-[2] py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing Meal &amp; Nutrition...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Analyze Food</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>Upload Image</span>
              </button>

              {/* Circular Capture Button */}
              <button
                type="button"
                onClick={handleCapturePhoto}
                disabled={!cameraReady}
                aria-label="Capture food photo"
                className="w-16 h-16 rounded-full bg-white/10 border-4 border-[#06D6C7] p-1 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform disabled:opacity-40 disabled:cursor-not-allowed shadow-glow-neon"
              >
                <span className="w-full h-full rounded-full bg-gradient-to-tr from-[#06D6C7] via-[#3B82F6] to-[#8B5CF6] block" />
              </button>

              <div className="w-28 text-right hidden sm:block">
                <span className="text-[11px] text-slate-400 block">Center plate in frame</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
