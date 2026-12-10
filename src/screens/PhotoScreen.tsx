import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { preloadClothingModel } from '../ai/identify'
import figureIcon from '../assets/figma/photo-figure.svg'
import { StepDots } from '../components/onboarding'
import { CHALLENGE_DAYS } from '../data/stats'
import { routeHref } from '../navigation'

type Props = {
  day: number
  // true until day 1 is saved: shows the onboarding dots and "This starts
  // your 30 days". The "+" tab reuses this screen on later days.
  firstDay: boolean
  onPhoto: (photo: Blob) => void
  // In a rush: go straight to picking pieces, with no photo.
  onSkip: () => void
}

// intro    = the Figma frame: explains the step, camera is off
// starting = waiting for the browser's camera permission
// live     = camera preview showing in the frame
// error    = no camera, or permission was refused
type Mode = 'intro' | 'starting' | 'live' | 'error'

// Figma: "04 Day 1: photo of your outfit"
// Two ways to add a photo: take one with the camera, or upload one.
// Either way, the photo is only kept in memory and is never saved.
//
// After taking or choosing a photo, a review state shows it first, with
// "Use this photo", "Retake" / "Choose another" and "Cancel". Only "Use
// this photo" passes it on (onPhoto); until then it lives in this screen's
// state, and discarding it frees it.
export default function PhotoScreen({ day, firstDay, onPhoto, onSkip }: Props) {
  const [mode, setMode] = useState<Mode>('intro')
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const leftScreen = useRef(false)
  // The photo waiting for review, or null while taking one.
  // source decides the second button: "Retake" or "Choose another".
  const [review, setReview] = useState<{ blob: Blob; url: string; source: 'camera' | 'upload' } | null>(null)

  // Free the preview's temporary URL once it's replaced or discarded.
  const reviewUrl = review?.url
  useEffect(() => {
    if (!reviewUrl) return
    return () => URL.revokeObjectURL(reviewUrl)
  }, [reviewUrl])

  // Entering or leaving review changes the heading: move focus to it, so
  // screen readers announce the new state (the old button just vanished).
  // (Compared with the last value, so it only runs on a real change, not
  // when React runs effects twice in development.)
  const reviewing = review !== null
  const wasReviewing = useRef(reviewing)
  useEffect(() => {
    if (wasReviewing.current === reviewing) return
    wasReviewing.current = reviewing
    document.querySelector<HTMLElement>('main h1')?.focus()
  }, [reviewing])

  function startReview(blob: Blob, source: 'camera' | 'upload') {
    stopCamera()
    setMode('intro')
    setReview({ blob, url: URL.createObjectURL(blob), source })
  }

  function stopCamera() {
    // Stopping every track turns the camera (and its light) off.
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }

  // Start downloading the outfit AI now, while you take the photo, so it's
  // ready on the next screen. (After the first time, the browser has it
  // saved, so this is quick.)
  useEffect(() => {
    preloadClothingModel()
  }, [])

  // Turn the camera off when the user leaves this screen.
  useEffect(() => {
    leftScreen.current = false
    return () => {
      leftScreen.current = true
      stopCamera()
    }
  }, [])

  // Once the <video> is on screen, connect the camera stream to it.
  useEffect(() => {
    if (mode === 'live' && videoRef.current) videoRef.current.srcObject = streamRef.current
  }, [mode])

  async function openCamera() {
    // getUserMedia only exists on secure pages (https or localhost).
    if (!navigator.mediaDevices?.getUserMedia) {
      setMode('error')
      return
    }
    setMode('starting')
    try {
      // facingMode "environment" = the back camera. `ideal` means "if there
      // is one", so laptops still use their front camera.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      // If the user left while the permission prompt was open, turn it off.
      if (leftScreen.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      setMode('live')
    } catch {
      // The user said no, or there's no camera.
      setMode('error')
    }
  }

  function closeCamera() {
    stopCamera()
    setMode('intro')
  }

  // Copy the current video frame onto a <canvas>, then turn it into a JPEG.
  function takePhoto() {
    const video = videoRef.current
    if (!video || video.videoWidth === 0) return // camera not ready yet
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (blob) startReview(blob, 'camera')
      },
      'image/jpeg',
      0.9,
    )
  }

  function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so choosing the same file again still works
    if (file) startReview(file, 'upload') // a File is a kind of Blob
  }

  if (review) {
    return (
      <div data-dark-screen className="flex flex-1 flex-col gap-4 bg-night px-6 pt-19 pb-6">
        <div className="flex items-center justify-between">
          {firstDay ? <StepDots active={2} dark /> : <span />}
          <p className="text-sm leading-[1.4] font-semibold text-ash">
            Day {day} of {CHALLENGE_DAYS}
          </p>
        </div>

        <h1 tabIndex={-1} className="text-[29px] leading-[1.15] font-extrabold text-paper">
          Use this photo?
        </h1>
        <p className="text-[16px] leading-[1.4] text-ash">Check it’s the outfit you want to log. Nothing is saved yet.</p>

        {/* The photo, shown whole (object-contain), on black. */}
        <div className="relative mt-6 flex min-h-[300px] flex-1 items-center justify-center overflow-hidden rounded-[22px] bg-black">
          <img src={review.url} alt="The photo you just took or chose" className="absolute inset-0 size-full object-contain" />
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onPhoto(review.blob)}
            className="flex h-[52px] w-full items-center justify-center rounded-[14px] bg-paper text-base font-bold text-night hover:bg-white"
          >
            Use this photo
          </button>
          {review.source === 'camera' ? (
            <button
              type="button"
              onClick={() => {
                setReview(null)
                void openCamera()
              }}
              className="flex h-[52px] w-full items-center justify-center rounded-[14px] bg-white/10 text-base font-bold text-paper hover:bg-white/15"
            >
              Retake
            </button>
          ) : (
            // Same hidden-file-input pattern as "Upload a photo instead".
            <label className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[14px] bg-white/10 text-base font-bold text-paper hover:bg-white/15 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-400">
              Choose another
              <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
            </label>
          )}
          <button
            type="button"
            onClick={() => setReview(null)}
            className="flex h-11 items-center justify-center text-[16px] font-semibold text-ash underline underline-offset-4"
          >
            Cancel
          </button>
        </div>
      </div>
    )
  }

  const shutterLabel = mode === 'live' ? 'Take photo' : 'Open camera'

  return (
    <div data-dark-screen className="flex flex-1 flex-col gap-4 bg-night px-6 pt-19 pb-6">
      <div className="flex items-center justify-between">
        {firstDay ? <StepDots active={2} dark /> : <span />}
        <p className="text-sm leading-[1.4] font-semibold text-ash">
          Day {day} of {CHALLENGE_DAYS}
        </p>
      </div>

      <h1 tabIndex={-1} className="text-[29px] leading-[1.15] font-extrabold text-paper">
        Take a photo of your outfit right now
      </h1>
      <p className="text-[16px] leading-[1.4] text-ash">
        {firstDay ? 'Mirror selfies work. This starts your 30 days.' : 'Mirror selfies work.'}
      </p>

      {/* The viewfinder: the Figma figure until the camera is on. mt-16
          gives it more room under the text above. */}
      <div className="relative mt-16 flex min-h-[300px] flex-1 items-center justify-center overflow-hidden rounded-[22px] border-2 border-dashed border-[#6a6a6a]">
        {mode === 'live' ? (
          <>
            {/* playsInline stops iPhones from opening the video full screen. */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              aria-label="Camera preview"
              className="absolute inset-0 size-full object-cover"
            />
            <button
              type="button"
              onClick={closeCamera}
              className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-black/60 text-xl text-paper"
            >
              <span aria-hidden="true">✕</span>
              <span className="sr-only">Close camera</span>
            </button>
          </>
        ) : mode === 'error' ? (
          <p role="alert" className="max-w-[260px] text-center text-[16px] leading-[1.4] text-paper">
            We couldn’t open your camera. Check that this site is allowed to use it, or upload a
            photo instead.
          </p>
        ) : (
          <>
            <img src={figureIcon} width={150} height={285} alt="" />
            {mode === 'starting' && (
              <p role="status" className="absolute bottom-4 text-[16px] text-ash">
                Starting camera…
              </p>
            )}
          </>
        )}
      </div>

      {/* The shutter: the first press opens the camera, the second takes
          the photo. Its name changes so screen readers say what it'll do. */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={mode === 'live' ? takePhoto : openCamera}
          disabled={mode === 'starting'}
          className="flex size-[78px] items-center justify-center rounded-full border-4 border-paper disabled:opacity-50"
        >
          <span className="size-[60px] rounded-full bg-paper" />
          <span className="sr-only">{shutterLabel}</span>
        </button>
      </div>

      {/* A quiet reassurance: muted, small, below the shutter so it
          doesn't compete with it. */}
      <p className="-mt-1 flex items-center justify-center gap-1.5 text-[13px] leading-[1.4] text-[#9a9a96]">
        <svg aria-hidden="true" width={14} height={14} viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 3.25 5.42 6.5v5.96c0 4.6 3.2 8.6 7.58 10.29 4.38-1.69 7.58-5.69 7.58-10.29V6.5L13 3.25Z" />
          <path d="m9.75 13 2.17 2.17 4.33-4.34" />
        </svg>
        Your photo, your choice. Review before saving.
      </p>

      {/* The three text links sit closer together (gap-1), which makes up
          for the viewfinder's extra top margin, so the viewfinder and
          shutter move down instead of getting smaller. */}
      <div className="flex flex-col gap-1">
        {/* Upload: a <label> for a hidden file input. With no `capture`
            attribute, phones offer the photo library (and the camera too). */}
        <label className="flex h-11 cursor-pointer items-center justify-center rounded-[14px] text-[16px] font-semibold text-paper underline underline-offset-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-400">
          Upload a photo instead
          <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
        </label>

        {/* In a rush: log today's outfit by picking pieces, no photo. The
            pick screens already work without one (the AI step just stays off). */}
        <button
          type="button"
          onClick={() => {
            stopCamera()
            onSkip()
          }}
          className="flex h-11 items-center justify-center rounded-[14px] text-[16px] font-semibold text-paper underline underline-offset-4"
        >
          In a rush? Log without a photo
        </button>

        <a
          href={routeHref('home')}
          className="flex h-11 items-center justify-center rounded-[14px] text-[16px] font-semibold text-paper"
        >
          Not dressed yet? Remind me later
        </a>
      </div>
    </div>
  )
}
