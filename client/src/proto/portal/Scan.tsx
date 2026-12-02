import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'
import { Camera, CameraOff, ChevronRight, ImageUp, Loader2, MapPin, MapPinOff, Search } from 'lucide-react'
import { PortalShell } from './PortalShell'
import { askDevice, denyLocation, locationErrorMessage, resolveLocationForCheck, resetLocation, simulateCounty, useLocationConsent } from './location'
import { COUNTIES } from '../lib/geo'
import { verifyQr } from '../store'
import { go, href } from '../router'
import { Btn, inputCls } from '../ui'
import { t as tr } from '../i18n'

type QrDetector = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>
}

function getQrDetector(): QrDetector | null {
  const BD = (window as unknown as { BarcodeDetector?: new (opts?: { formats?: string[] }) => QrDetector }).BarcodeDetector
  if (!BD) return null
  try {
    return new BD({ formats: ['qr_code'] })
  } catch {
    return null
  }
}

/** Boost contrast in-place on RGBA ImageData so glared/dim screen photos decode cleanly with jsQR. */
function boostContrast(imgData: ImageData): Uint8ClampedArray {
  const d = new Uint8ClampedArray(imgData.data)
  let min = 255
  let max = 0
  for (let i = 0; i < d.length; i += 4) {
    const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8
    if (lum < min) min = lum
    if (lum > max) max = lum
  }
  const span = Math.max(1, max - min)
  const scale = 255 / span
  for (let i = 0; i < d.length; i += 4) {
    const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8
    const v = Math.max(0, Math.min(255, ((lum - min) * scale) | 0))
    d[i] = d[i + 1] = d[i + 2] = v
  }
  return d
}

function scanCanvasRegion(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  enhance = false,
): string | null {
  const imgData = ctx.getImageData(0, 0, w, h)
  const direct = jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' })
  if (direct?.data) return direct.data
  if (enhance) {
    const boosted = boostContrast(imgData)
    const retry = jsQR(boosted, w, h, { inversionAttempts: 'attemptBoth' })
    if (retry?.data) return retry.data
  }
  return null
}

function decodeImageWithJsQR(img: HTMLImageElement): string | null {
  const c = document.createElement('canvas')
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  const maxDim = Math.max(img.width, img.height)
  const targets = [Math.min(1, 1800 / maxDim), Math.min(1, 1000 / maxDim), Math.min(1, 640 / maxDim)]

  // Pass 1-3: full image at multiple scales (handles screen moire & high-res photos)
  for (const scale of targets) {
    const w = Math.max(1, Math.round(img.width * scale))
    const h = Math.max(1, Math.round(img.height * scale))
    c.width = w
    c.height = h
    ctx.drawImage(img, 0, 0, w, h)
    const hit = scanCanvasRegion(ctx, w, h, scale === targets[1])
    if (hit) return hit
  }

  // Pass 4: crops (center viewfinder & right-hand certificate seal area)
  const crops: Array<[number, number, number, number]> = [
    [0.15, 0.15, 0.7, 0.7],
    [0.55, 0.2, 0.45, 0.7],
  ]
  for (const [rx, ry, rw, rh] of crops) {
    const sx = Math.round(img.width * rx)
    const sy = Math.round(img.height * ry)
    const sw = Math.max(1, Math.round(img.width * rw))
    const sh = Math.max(1, Math.round(img.height * rh))
    const scale = Math.min(1, 1000 / Math.max(sw, sh))
    const w = Math.max(1, Math.round(sw * scale))
    const h = Math.max(1, Math.round(sh * scale))
    c.width = w
    c.height = h
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
    const hit = scanCanvasRegion(ctx, w, h, true)
    if (hit) return hit
  }

  return null
}

function DemoCountyPicker({
  currentCounty,
  embedded = false,
}: {
  currentCounty?: string
  embedded?: boolean
}) {
  const [picked, setPicked] = useState(currentCounty || 'Mombasa')
  return (
    <div
      className={
        embedded
          ? 'mt-3.5 border-t border-dashed border-[var(--bd-E1E8E6)] pt-3.5'
          : 'mt-4 rounded-[12px] border border-dashed border-[var(--bd-CBD8DC)] bg-[var(--bg-F7FAF9)] p-3.5'
      }
    >
      <div className="text-[12px] font-bold text-[var(--fg-173B57)]">
        {tr('Simulate a location')}
      </div>
      <div className="mt-2.5 flex gap-2">
        <select
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
          className={inputCls + ' py-2 text-[13px]'}
          aria-label={tr('County')}
        >
          {COUNTIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <Btn type="button" kind="secondary" className="shrink-0" onClick={() => simulateCounty(picked)}>
          {tr('Use')}
        </Btn>
      </div>
    </div>
  )
}

function ConsentCard() {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <div className="mx-auto max-w-[560px] rounded-[22px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-[0_20px_50px_-22px_rgba(11,37,69,0.16)] sm:p-7">
      <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
        <MapPin size={22} />
      </span>
      <h1 className="mt-3 font-[Lexend] text-[21px] font-extrabold tracking-[-0.3px]">
        {tr('Share your location for this check?')}
      </h1>
      <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
        {tr('It helps the regulator spot fake certificates being used in more than one place. Your location is rounded to about 110 m and is never linked to your name. You can say no and still verify.')}
      </p>
      {err && (
        <p className="mt-3 rounded-[10px] bg-[var(--bg-FDF3E1)] px-3 py-2 text-[13px] text-[var(--fg-93600F)]">
          {tr(err)}
        </p>
      )}
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        <Btn
          full
          disabled={busy}
          onClick={async () => {
            setErr('')
            setBusy(true)
            const r = await askDevice()
            setBusy(false)
            if (r !== 'ok') setErr(locationErrorMessage(r))
          }}
        >
          {busy ? <Loader2 className="animate-spin" size={18} /> : <MapPin size={18} />}
          {tr('Allow location')}
        </Btn>
        <Btn full kind="secondary" onClick={denyLocation}>
          <MapPinOff size={18} />
          {tr('Not now')}
        </Btn>
      </div>
      <DemoCountyPicker />
    </div>
  )
}

export default function Scan() {
  const consent = useLocationConsent()
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [cam, setCam] = useState<'off' | 'starting' | 'on' | 'error'>('off')
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [msg, setMsg] = useState('')
  const done = useRef(false)

  async function handle(text: string) {
    if (done.current) return
    done.current = true
    setBusy(true)
    const loc = await resolveLocationForCheck()
    const id = await verifyQr(text, loc)
    if (id) go(`/result/${id}`)
    else { done.current = false; setBusy(false) }
  }

  useEffect(() => {
    if (consent.mode === 'ask') return
    let stream: MediaStream | null = null
    let timer = 0
    let stopped = false
    let frameCount = 0
    const detector = getQrDetector()
    setCam('starting')
    navigator.mediaDevices
      ?.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      })
      .then((s) => {
        if (stopped) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        const v = video.current!
        v.srcObject = s
        v.play().catch(() => { })
        setCam('on')
        const tick = async () => {
          if (stopped || done.current) return
          const c = canvas.current
          if (c && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            if (detector) {
              try {
                const hits = await detector.detect(v)
                const raw = hits.find((h) => h.rawValue)?.rawValue
                if (raw) return void handle(raw)
              } catch {
                // Fall back to jsQR below if native detector rejects a frame
              }
            }

            const vw = v.videoWidth
            const vh = v.videoHeight
            const ctx = c.getContext('2d', { willReadFrequently: true })!
            frameCount++

            // Scan center viewfinder region first at full camera detail
            const side = Math.round(Math.min(vw, vh) * 0.72)
            const sx = Math.round((vw - side) / 2)
            const sy = Math.round((vh - side) / 2)
            const targetSide = Math.min(side, 960)
            c.width = targetSide
            c.height = targetSide
            ctx.drawImage(v, sx, sy, side, side, 0, 0, targetSide, targetSide)
            const centerHit = scanCanvasRegion(ctx, targetSide, targetSide, frameCount % 2 === 0)
            if (centerHit) return void handle(centerHit)

            // Every 3rd frame, also scan the full frame (scaled) in case QR is off-center
            if (frameCount % 3 === 0) {
              const scale = Math.min(1, 960 / Math.max(vw, vh))
              const fw = Math.max(1, Math.round(vw * scale))
              const fh = Math.max(1, Math.round(vh * scale))
              c.width = fw
              c.height = fh
              ctx.drawImage(v, 0, 0, fw, fh)
              const fullHit = scanCanvasRegion(ctx, fw, fh, false)
              if (fullHit) return void handle(fullHit)
            }
          }
          if (!stopped && !done.current) timer = window.setTimeout(tick, 90)
        }
        void tick()
      })
      .catch(() => setCam('error'))
    if (!navigator.mediaDevices) setCam('error')
    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [consent.mode])

  async function upload(file: File) {
    setMsg('')
    setBusy(true)
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = async () => {
      try {
        const detector = getQrDetector()
        if (detector) {
          try {
            const hits = await detector.detect(img)
            const raw = hits.find((h) => h.rawValue)?.rawValue
            if (raw) {
              URL.revokeObjectURL(url)
              await handle(raw)
              return
            }
          } catch {
            // Fall through to multi-pass jsQR
          }
        }
        const decoded = decodeImageWithJsQR(img)
        URL.revokeObjectURL(url)
        if (decoded) {
          await handle(decoded)
        } else {
          setBusy(false)
          setMsg('No QR code was found in that image. Try a closer, sharper picture.')
        }
      } catch {
        URL.revokeObjectURL(url)
        setBusy(false)
        setMsg('No QR code was found in that image. Try a closer, sharper picture.')
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      setBusy(false)
      setMsg('No QR code was found in that image. Try a closer, sharper picture.')
    }
    img.src = url
  }

  return (
    <PortalShell wide back="/" title={tr('Scan QR code')}>
      <div className="mx-auto max-w-[1060px] px-5 py-6 sm:px-8 sm:py-8">
        <div className="mb-6">
          <h1 className="font-[Lexend] text-[26px] font-extrabold tracking-[-0.6px] text-[var(--fg-173B57)] sm:text-[30px]">
            {tr('Scan a QR Certificate')}
          </h1>
          <p className="mt-1 max-w-[660px] text-[14px] text-[var(--fg-5D7380)]">
            {tr('Point your camera at the QR code on the practitioner or facility certificate, or upload a clear photo of it.')}
          </p>
        </div>

        {consent.mode === 'ask' ? (
          <ConsentCard />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
            {/* Left Column: Camera Viewfinder */}
            <div className="flex flex-col lg:col-span-7">
              <div className="relative aspect-square w-full overflow-hidden rounded-[24px] bg-[#0B2545] shadow-[0_20px_50px_-22px_rgba(11,37,69,0.35)] ring-1 ring-[var(--bd-E1E8E6)] sm:aspect-[4/3]">
                <video ref={video} playsInline muted className={`h-full w-full object-cover ${cam === 'on' ? '' : 'hidden'}`} />
                <canvas ref={canvas} className="hidden" />

                {/* Centered Reticle Box (corner brackets + camera status text strictly contained inside) */}
                <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center p-6 sm:p-8">
                  <div className="relative flex aspect-square w-[76%] max-w-[272px] flex-col items-center justify-center rounded-[20px] px-6 py-5 text-center shadow-[0_0_0_9999px_rgba(6,22,42,0.5)]">
                    {[
                      'left-0 top-0 border-l-4 border-t-4 rounded-tl-[20px]',
                      'right-0 top-0 border-r-4 border-t-4 rounded-tr-[20px]',
                      'left-0 bottom-0 border-l-4 border-b-4 rounded-bl-[20px]',
                      'right-0 bottom-0 border-r-4 border-b-4 rounded-br-[20px]',
                    ].map((c) => (
                      <span key={c} className={`absolute h-8 w-8 border-[var(--bd-78DCC4)] ${c}`} />
                    ))}

                    {cam !== 'on' && (
                      cam === 'error' ? (
                        <div className="flex max-w-full flex-col items-center">
                          <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-white/10 text-[var(--fg-78DCC4)]">
                            <CameraOff size={22} />
                          </span>
                          <p className="mt-3 text-[14.5px] font-bold text-white">{tr('Camera not available')}</p>
                          <p className="mt-1.5 text-[12px] leading-relaxed text-white/75">
                            {tr('Allow camera access in your browser, or upload a photo of the QR code.')}
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center">
                          <Loader2 size={28} className="animate-spin text-[var(--fg-78DCC4)]" />
                          <p className="mt-3 text-[13.5px] font-medium text-white/85">{tr('Starting camera…')}</p>
                        </div>
                      )
                    )}
                  </div>
                </div>

                {busy && (
                  <div className="absolute inset-0 z-20 grid place-items-center bg-[var(--bg-0C2A40)]/85 text-white">
                    <div className="text-center">
                      <Loader2 className="mx-auto animate-spin" size={30} />
                      <p className="mt-3 text-[14px] font-semibold">{tr('Checking signature and licence…')}</p>
                    </div>
                  </div>
                )}
              </div>

              <p className="mt-3 flex items-center justify-center gap-2 text-center text-[13px] text-[var(--fg-5D7380)]">
                <Camera size={15} />
                {tr('Point the camera at the QR code on the certificate')}
              </p>
            </div>

            {/* Right Column: Upload Dropzone, Location & Registry Fallback */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              <label
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  const file = e.dataTransfer.files?.[0]
                  if (file) void upload(file)
                }}
                className={`flex flex-1 cursor-pointer flex-col items-center justify-center rounded-[22px] border-2 border-dashed p-6 text-center transition-colors ${dragging
                    ? 'border-[var(--bd-159F98)] bg-[var(--bg-E3F5F2)]'
                    : 'border-[var(--bd-CBD8DC)] bg-[var(--surface)] hover:border-[var(--bd-159F98)] hover:bg-[var(--bg-F7FAF9)]'
                  }`}
              >
                <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
                  <ImageUp size={22} />
                </span>
                <span className="mt-3 font-[Lexend] text-[16px] font-bold text-[var(--fg-173B57)]">
                  {tr('Upload a photo of the QR code')}
                </span>
                <span className="mt-1 text-[12.5px] text-[var(--fg-5D7380)]">
                  {tr('PNG, JPG, or a screenshot of the certificate QR.')}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file) void upload(file)
                  }}
                />
                {msg && (
                  <p className="mt-3 rounded-[10px] bg-[var(--bg-FDF3E1)] px-3 py-2 text-[12.5px] font-medium text-[var(--fg-93600F)]">
                    {tr(msg)}
                  </p>
                )}
              </label>

              <div className="rounded-[20px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="flex items-center gap-2 font-medium text-[var(--fg-3D5563)]">
                    {consent.mode === 'granted' ? (
                      <>
                        <MapPin size={15} className="text-[var(--fg-159F98)]" />
                        {tr('Location shared')}
                        {consent.source === 'simulated' && consent.loc?.county ? ` · ${consent.loc.county}` : ''}
                      </>
                    ) : (
                      <>
                        <MapPinOff size={15} className="text-[var(--fg-7C909B)]" />
                        {tr('Location not shared')}
                      </>
                    )}
                  </span>
                  <button type="button" onClick={resetLocation} className="font-semibold text-[var(--fg-159F98)] hover:underline">
                    {tr('Change')}
                  </button>
                </div>
                <DemoCountyPicker currentCounty={consent.loc?.county} embedded />
              </div>

              <a
                href={href('/search')}
                className="flex items-center justify-between rounded-[16px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] px-4 py-3 text-[13.5px] font-semibold text-[var(--fg-173B57)] transition-colors hover:bg-[var(--bg-F2F6F7)]"
              >
                <span className="flex items-center gap-2.5">
                  <Search size={16} className="text-[var(--fg-159F98)]" />
                  {tr('Search the register')}
                </span>
                <ChevronRight size={16} className="text-[var(--fg-7C909B)]" />
              </a>
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  )
}
