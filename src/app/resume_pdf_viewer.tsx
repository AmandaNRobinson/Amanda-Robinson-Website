'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'

import styles from './styles/resume.module.css'
import { useIsMobile } from './use_is_mobile'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
).toString()

// On mobile the page is drawn wider than its frame to crop the PDF's blank
// side margins (see .pdfFrame canvas in resume.module.css). Rendering at that
// same scale keeps the text sharp.
const MOBILE_PAGE_SCALE = 1.08

export default function ResumePdfViewer() {
    const isMobile = useIsMobile()
    const containerRef = useRef<HTMLDivElement>(null)
    const [pageWidth, setPageWidth] = useState(0)
    const [numPages, setNumPages] = useState(0)

    useEffect(() => {
        if (!containerRef.current) return
        const measure = () => {
            if (!containerRef.current) return
            // Width-only (not also height-constrained) — .pdfContainer below
            // scrolls vertically now, so pages render at the full box width
            // and simply stack taller than the box when there's more than
            // one, instead of everything having to be shrunk to fit a
            // single fixed-height view. No border to subtract here anymore
            // — it's on .resume (the fixed frame around this scrolling
            // container), not inside it, so clientWidth is already the full
            // space pages can use.
            setPageWidth(containerRef.current.clientWidth)
        }
        // Measured once synchronously up front — ResizeObserver is supposed
        // to guarantee an initial callback as soon as .observe() is called
        // (reporting the element's current size even before anything
        // actually changes), but that didn't hold up reliably in testing,
        // leaving pageWidth stuck at 0 and the whole PDF never mounting at
        // all. This direct call is the same safety net the previous
        // window-'resize' version had (it also measured once immediately
        // before ever relying on the 'resize' event), just restated here so
        // first render doesn't depend on the observer firing at all.
        measure()
        // ResizeObserver (not a window 'resize' listener) — this container's
        // width also changes from resume.tsx's expand/collapse toggle, which
        // resizes .resume via a CSS class swap and fires no 'resize' event
        // at all (that only fires for the actual browser viewport). A
        // ResizeObserver reacts to the element's own rendered size changing
        // for any reason, covering both cases with one mechanism.
        // Settle-debounced (150ms after the last callback, not per-frame) —
        // .resume animates its width/height on the expand toggle, so this
        // fires continuously for the whole transition; re-rendering the PDF
        // canvas on every intermediate frame would be wasted, janky work.
        // Waiting for the resize to actually stop means one real re-render
        // instead of dozens, at the cost of the page briefly staying at its
        // old size for the last ~150ms of the animation — imperceptible
        // next to the box's own motion.
        let timeoutId: number
        const observer = new ResizeObserver(() => {
            clearTimeout(timeoutId)
            timeoutId = window.setTimeout(measure, 150)
        })
        observer.observe(containerRef.current)
        return () => {
            clearTimeout(timeoutId)
            observer.disconnect()
        }
    }, [])

    return (
        <div ref={containerRef} className={styles.pdfContainer}>
            {pageWidth > 0 && (
                <Document
                    file="/AmandaRobinsonResume.pdf"
                    onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                    className={styles.pdfFrame}
                    // Without this, react-pdf shows nothing at all while the
                    // pdf.js library itself (and its separate worker script)
                    // downloads, parses, and initializes — the actual bulk of
                    // "takes a while to load" for a file this small (73KB):
                    // the PDF's own bytes aren't the bottleneck, the renderer
                    // is. A real loading state doesn't make that faster, but
                    // it means the page doesn't just look broken/blank for
                    // that stretch.
                    loading={<p className={styles.pdfLoading}>Loading resume…</p>}
                >
                    {Array.from({ length: numPages }, (_, i) => (
                        <Page
                            key={i}
                            pageNumber={i + 1}
                            width={isMobile ? pageWidth * MOBILE_PAGE_SCALE : pageWidth}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                            // Was capped at 1.5 (down from react-pdf's own
                            // default of the real window.devicePixelRatio) to
                            // cut canvas rasterization work on high-DPI
                            // screens — reverted, confirmed visibly blurry in
                            // practice on a real device. This is read text on
                            // a resume, where looking noticeably soft is a
                            // worse tradeoff than the render-time savings;
                            // left at react-pdf's own default (full device
                            // sharpness) instead.
                        />
                    ))}
                </Document>
            )}
        </div>
    )
}
