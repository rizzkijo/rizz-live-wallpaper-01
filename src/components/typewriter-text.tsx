import * as React from "react"
import { useInView } from "motion/react"
import { cn } from "@/lib/utils"

type TypewriterTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "span"

type TypewriterTextProps = {
  text: string
  /** Durasi total (ms) — default 1000 */
  duration?: number
  /** Jeda sebelum mulai mengetik (ms) — default 0 */
  delay?: number
  loop?: boolean
  delayLoop?: number
  /** Jeda sebelum mulai ulang loop (ms). Default mengikuti durasi per karakter */
  loopRestartDelay?: number
  tag?: TypewriterTag
  wrapperClassname?: string
  className?: string
  /** Proporsi elemen terlihat untuk mulai (0..1). Default 0.25 */
  inViewAmount?: number
  /** true = jalankan sekali saat pertama terlihat */
  once?: boolean
  /** Tampilkan caret — default true */
  showCaret?: boolean
  /** Tambahkan kelas kustom untuk caret */
  caretClassName?: string
  caretSymbol?: string
}

export function TypewriterText({
  text,
  duration = 1000,
  delay = 0,
  loop = false,
  delayLoop = 800,
  loopRestartDelay,
  tag = "span",
  wrapperClassname,
  className,
  inViewAmount = 0.25,
  once = false,
  showCaret = false,
  caretClassName,
  caretSymbol = "_",
}: TypewriterTextProps) {
  const wrapperRef = React.useRef<HTMLDivElement | null>(null)
  const isInView = useInView(wrapperRef, { amount: inViewAmount, once })

  const [count, setCount] = React.useState(0)
  const len = text.length

  // ---- Reduced motion ----
  const [reduced, setReduced] = React.useState(false)
  React.useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    const apply = () => setReduced(!!mq?.matches)
    apply()
    mq?.addEventListener?.("change", apply)
    return () => mq?.removeEventListener?.("change", apply)
  }, [])

  const showBlinkCaret = showCaret && !reduced

  // ---- Timer (anti-leak) ----
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }

  // ---- Animasi ketik saat in-view ----
  React.useEffect(() => {
    clearTimer()

    if (!isInView) {
      setCount(0)
      return
    }
    if (reduced) {
      setCount(len)
      return
    }
    if (duration <= 0 || len === 0) {
      setCount(len)
      return
    }

    let cancelled = false
    const base = Math.max(1, Math.floor(duration / Math.max(1, len)))
    const extraDelay = (ch: string) => (ch === "." ? 180 : ch === "," ? 110 : 0)

    const tick = (i: number) => {
      if (cancelled) return

      if (document.visibilityState === "hidden") {
        timeoutRef.current = setTimeout(() => tick(i), 200)
        return
      }

      if (i <= len) {
        setCount(i)
        const d = base + extraDelay(text[i - 1] ?? "")
        timeoutRef.current = setTimeout(() => tick(i + 1), d)
      } else if (loop) {
        const restartDelayMs = Math.max(0, loopRestartDelay ?? base)
        timeoutRef.current = setTimeout(() => {
          if (!cancelled) setCount(0)
          timeoutRef.current = setTimeout(() => tick(1), restartDelayMs)
        }, Math.max(0, delayLoop))
      }
    }

    const start = () => {
      setCount(0)
      tick(1)
    }

    if (delay > 0) {
      timeoutRef.current = setTimeout(start, delay)
    } else {
      start()
    }

    return () => {
      cancelled = true
      clearTimer()
    }
  }, [isInView, text, duration, delay, loop, delayLoop, loopRestartDelay, len, reduced])

  // ---- Auto min-height & min-width (hindari layout shift) ----
  const measureRef = React.useRef<HTMLElement | null>(null)
  const [minH, setMinH] = React.useState<number | undefined>(undefined)
  const [measureW, setMeasureW] = React.useState<number>(0)

  const recalcFromMeasure = React.useCallback(() => {
    const el = measureRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const newH = Math.max(0, Math.round(rect.height))
    setMinH(prev => (prev === newH ? prev : newH))
  }, [])

  // Sync width pengukur = lebar wrapper
  React.useEffect(() => {
    const wrap = wrapperRef.current
    if (!wrap) return
    const updateW = () => setMeasureW(Math.max(0, Math.round(wrap.clientWidth)))
    updateW()
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => updateW())
      ro.observe(wrap)
      return () => ro.disconnect()
    }
  }, [])

  // Re-measure saat teks/kelas/tag berubah atau width berubah
  React.useEffect(() => {
    const id = requestAnimationFrame(recalcFromMeasure)
    return () => cancelAnimationFrame(id)
  }, [text, className, tag, measureW, recalcFromMeasure])

  const typed = text.slice(0, count)
  const caretNode = showBlinkCaret ? (
    <span aria-hidden className={cn("tw-caret", caretClassName)}>{caretSymbol}</span>
  ) : null

  const content = React.createElement(tag, { className: cn("relative w-full", className) }, typed, caretNode)

  const measureStyle: React.CSSProperties = {
    position: "absolute",
    left: 0,
    top: 0,
    width: measureW ? `${measureW}px` : undefined,
    visibility: "hidden",
    pointerEvents: "none",
    whiteSpace: "normal",
    zIndex: 0,
  }

  const renderMeasure = () => {
    switch (tag) {
      case "h1":
        return (
          <h1
            ref={measureRef as React.MutableRefObject<HTMLHeadingElement | null>}
            className={cn("w-full", className)}
            style={measureStyle}
          >
            {text}
          </h1>
        )
      case "h2":
        return (
          <h2
            ref={measureRef as React.MutableRefObject<HTMLHeadingElement | null>}
            className={cn("w-full", className)}
            style={measureStyle}
          >
            {text}
          </h2>
        )
      case "h3":
        return (
          <h3
            ref={measureRef as React.MutableRefObject<HTMLHeadingElement | null>}
            className={cn("w-full", className)}
            style={measureStyle}
          >
            {text}
          </h3>
        )
      case "h4":
        return (
          <h4
            ref={measureRef as React.MutableRefObject<HTMLHeadingElement | null>}
            className={cn("w-full", className)}
            style={measureStyle}
          >
            {text}
          </h4>
        )
      case "h5":
        return (
          <h5
            ref={measureRef as React.MutableRefObject<HTMLHeadingElement | null>}
            className={cn("w-full", className)}
            style={measureStyle}
          >
            {text}
          </h5>
        )
      case "h6":
        return (
          <h6
            ref={measureRef as React.MutableRefObject<HTMLHeadingElement | null>}
            className={cn("w-full", className)}
            style={measureStyle}
          >
            {text}
          </h6>
        )
      case "p":
        return (
          <p ref={measureRef as React.MutableRefObject<HTMLParagraphElement | null>} className={cn("w-full", className)} style={measureStyle}>
            {text}
          </p>
        )
      case "span":
        return (
          <span ref={measureRef as React.MutableRefObject<HTMLSpanElement | null>} className={cn("w-full", className)} style={measureStyle}>
            {text}
          </span>
        )
      default:
        return null
    }
  }

  return (
    <div ref={wrapperRef} className={cn("w-full relative", wrapperClassname)} style={{ minHeight: minH }}>
      {content}
      {renderMeasure()}
      <style>{`
      .tw-caret {
        display: inline-block;
        animation: tw-caret-blink 1s steps(1,end) infinite;
      }
      @keyframes tw-caret-blink { 50% { opacity: 0; } }
      `}</style>
    </div>
  )
}
