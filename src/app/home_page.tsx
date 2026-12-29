'use client'
import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'

import styles from './styles/home_page.module.css'
import { TintedVector } from './mask_functions'
import { GreenOrb, RedOrb, YellowOrb, BlueOrb, IntroOrbIcon, sliderColors } from './sliders'
import { AppIntroContext } from './app_shell'

// Shrinks the ref'd element (as one unit, via a CSS custom property the
// caller applies through a transform: scale()) so it always fits within the
// viewport height instead of needing to scroll. scrollHeight is a layout
// metric — unaffected by the element's own transform — so this reads the
// content's true/natural height regardless of whatever scale is already
// applied, and never scales UP past 1, so content that already fits renders
// at its normal size. useLayoutEffect (not useEffect) so the correct scale is
// set before the first paint, rather than flashing at natural size for a
// frame first.
function useScaleToFit<T extends HTMLElement>(cssVar: string) {
    const ref = useRef<T>(null)

    useLayoutEffect(() => {
        const measure = () => {
            if (!ref.current) return
            const scale = Math.min(1, window.innerHeight / ref.current.scrollHeight)
            ref.current.style.setProperty(cssVar, `${scale}`)
        }
        measure()
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [cssVar])

    return ref
}

// Measures .overview's own rendered height and writes it back as a custom
// property on that same element — home_page.module.css's mobile
// .overviewBackground rule reads it back via var() to size itself, instead
// of the more obvious top:0/left:0/right:0/bottom:0 "stretch to fill"
// technique (tried first): that only reliably resolves against a
// containing block with a genuinely DEFINITE height, and .overview's mobile
// height is auto (min-height:100vh, but actually taller once
// .overviewContent's real, stacked-on-mobile content exceeds that) — a real
// browser was confirmed (not just suspected) to leave .overviewBackground
// stuck at exactly 100vh regardless of how much taller .overview's own
// content actually made it, the same category of auto-height stretch bug
// already hit (and fixed the same way — measure, don't rely on CSS
// alone) for the resume box and the footer background elsewhere in this
// codebase. Runs unconditionally (not gated to mobile) since it's cheap and
// the resulting property is simply unused by desktop's own
// .overviewBackground rule.
function useMeasuredHeight<T extends HTMLElement>(cssVar: string) {
    const ref = useRef<T>(null)

    useLayoutEffect(() => {
        const measure = () => {
            if (!ref.current) return
            ref.current.style.setProperty(cssVar, `${ref.current.getBoundingClientRect().height}px`)
        }
        measure()
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [cssVar])

    return ref
}

// Each mobileMaskSize matches the mobile --mask-size of the page that uses the
// same pattern (experience, projects, about, education, in that order).
const overviewBackgrounds: {src: string, maskSize: string, mobileMaskSize: string}[] = [
        { src: "/masks/Green-Memphis.svg", maskSize: "60%", mobileMaskSize: "95%" },
        { src: "/masks/Red-Squiggles.svg", maskSize: "75%", mobileMaskSize: "115%" },
        { src: "/masks/Yellow-Memphis.svg", maskSize: "80%", mobileMaskSize: "780px 392px" },
        { src: "/masks/Blue-Squiggles.svg", maskSize: "45%", mobileMaskSize: "100%" }
    ]

function OverviewSection() {
    const contentRef = useScaleToFit<HTMLDivElement>('--overview-scale')
    const overviewRef = useMeasuredHeight<HTMLDivElement>('--overview-real-height')

    const [background, setBackground] = useState(0)

    const changeBackground = () => {
        setBackground((background + 1) % 4);
    }

    return (
        <div className={styles.overview} ref={overviewRef}>
            {/* Outside .overviewContent on purpose — this is a full-bleed 100vw/100vh
                backdrop, so it shouldn't shrink along with the scaled content. */}
            {/* maskSize was 'cover' — the minimum scale needed to fill this
                box with zero gaps, preserving aspect ratio. Green-Memphis.svg
                is close to a 2:1 rectangle (942.91x469.31) but this box is
                usually shorter/wider than that relative to its own width, so
                'cover' had to scale the artwork up a lot (matching the box's
                height, cropping width) — reading as too zoomed in. An
                explicit, smaller "Wpx Hpx" tile (same aspect ratio) plus
                repeat tiles it instead of cropping a single oversized
                instance — still zero gaps (repeat covers infinitely in both
                directions), just a visibly smaller, calmer repeat. */}
            <TintedVector src={overviewBackgrounds[background].src} color='#D4D5E9' width='100vw' height='calc(100vh + 36px)' maskSize={overviewBackgrounds[background].maskSize} repeat className={styles.overviewBackground} style={{'--mobile-mask-size': overviewBackgrounds[background].mobileMaskSize} as React.CSSProperties}/>
            <div className={styles.overviewContent} ref={contentRef}>
                <div className={styles.upperSection}>
                    <div className={styles.blurb}>
                        <p>Hi! I&#39;m Amanda. I build things that make people&#39;s lives easier. I am energized by untangling complex problems and turning creative ideas into technology people can actually use.</p>
                    </div>
                    <div className={styles.headshotContainer} onClick={changeBackground}>
                        {/* Explicit width/height (the source file's real
                            2401x3600) instead of fill — fill's own
                            object-fit:cover would re-crop against this
                            container's square-ish box using ITS OWN default
                            crop point, different from the specific
                            scale/translate/rotate below that was tuned by
                            eye to center the face well within the circular
                            mask. sizes tells Next.js how big this actually
                            renders on screen, so it can serve a properly
                            downscaled image instead of the full source.
                            210px/18.75vw (not .headshotContainer's own raw
                            140px/12.5vw) — .headshot's own transform:
                            scale(1.5) below enlarges the rendered image by
                            1.5x for its crop/positioning, so the container's
                            raw size understates how much actual resolution
                            is needed; requesting for the container alone
                            visibly softened once upscaled 1.5x. 1.5x'd here
                            (140→210, 12.5→18.75) keeps it sharp through that
                            scale-up — same fix as about.tsx's own headshot,
                            which has the identical scale-then-crop setup.
                            quality raised from next/image's own default (75)
                            for the same reason, allowlisted in
                            next.config.ts. */}
                        <Image
                            src="/headshot.jpg"
                            alt="Amanda Robinson smiling against a dark background"
                            width={2401}
                            height={3600}
                            sizes="(max-width: 700px) 210px, 18.75vw"
                            quality={90}
                            className={styles.headshot}
                        />
                    </div>
                </div>
                <div className={styles.lowerSection}>
                    <div className={styles.techStacks}>
                        <h2 className={styles.sectionTitle}>Technology Stacks</h2>
                        <div className={styles.bodyText}>
                            <b>Languages: </b>
                            <p>Java, Python, TypeScript, SQL, HTML/CSS, C++, C</p>
                            <b>Frameworks/Libraries: </b>
                            <p>React.js, Next.js, Node.js/Express, PyTorch, PySide6</p>
                            <b>Tools: </b>
                            <p>Git, VS Code, Claude Code, Warp, Linux</p>
                            <b>Other: </b>
                            <p>Machine Learning, NLP, AWS, Figma</p>
                        </div>
                    </div>
                    <div className={styles.education}>
                        <h2 className={styles.sectionTitle}>Education</h2>
                        <div className={styles.bodyText}>
                            <b>Worcester Polytechnic Institute</b>
                            <p style={{fontWeight: 350}}>Aug 2024 &ndash; Dec 2027</p>
                            <p>B.S. Computer Science</p>
                            <p>Minor in Economics</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}


// Each orb's size is now defined purely in CSS (see .redOrb etc. in
// home_page.module.css) — this reads back the real rendered pixel width of
// that box via a ref, since TintedVector still needs an actual number (not a
// CSS clamp() string) to size the mask so it fills the frame correctly. The
// resize listener keeps it in sync as the CSS clamp() value changes; `initial`
// is just the SSR-safe/first-paint guess (each orb's own clamp() preferred
// value) before the ref can be measured.
function useElementWidth<T extends HTMLElement>(initial: number) {
    const ref = useRef<T>(null)
    const [width, setWidth] = useState(initial)

    useEffect(() => {
        const measure = () => {
            // Computed width, not getBoundingClientRect() — the latter includes
            // the intro's own scale(), so a resize mid-animation would record
            // the wrong size and the orbs would miss their sliders.
            if (ref.current) setWidth(parseFloat(getComputedStyle(ref.current).width))
        }
        measure()
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [])

    return [ref, width] as const
}

export default function HomePage() {
    const playIntro = useContext(AppIntroContext)
    const [redOrbRef, redOrbWidth] = useElementWidth<HTMLDivElement>(275)
    const [yellowOrbRef, yellowOrbWidth] = useElementWidth<HTMLDivElement>(425)
    const [greenOrbRef, greenOrbWidth] = useElementWidth<HTMLDivElement>(350)
    const [blueOrbRef, blueOrbWidth] = useElementWidth<HTMLDivElement>(300)

    return (
        <div className={styles.home}>
            {/* Explicit "Wpx Hpx" (not the old "70%") — cow-blobs.svg is
                itself a dense pre-drawn pattern of many small blobs baked
                into one tile, so a lone "70%" (which resolves against this
                element's own, often 1000px+, rendered box) still tiled that
                busy artwork small and dense. 420px is a deliberately bigger
                tile — same idea as footer.tsx's own maskSize bump — so each
                repeat reads as fewer, larger, calmer shapes instead of a busy
                micro-pattern. */}
            <TintedVector src="/masks/cow-blobs.svg" color='#F7EEE3' repeat maskSize="840px 840px" className={styles.homeBackground}/>
            <div className={styles.orbs}>
                <div className={`${styles.redOrb} ${playIntro ? styles.redOrbIntro : ''}`} ref={redOrbRef}>
                    {playIntro && <div className={styles.orbIntroBorder} style={{backgroundColor: sliderColors.red.outline}} />}
                    <RedOrb size={`${redOrbWidth}px`} className={`${styles.orbShadowRed} ${playIntro ? styles.orbShadowRedIntro : ''}`} />
                    {playIntro && <IntroOrbIcon color="red" className={styles.orbIntroIconLeft} />}
                </div>
                <div className={`${styles.yellowOrb} ${playIntro ? styles.yellowOrbIntro : ''}`} ref={yellowOrbRef}>
                    {playIntro && <div className={styles.orbIntroBorder} style={{backgroundColor: sliderColors.yellow.outline}} />}
                    <YellowOrb size={`${yellowOrbWidth}px`} className={`${styles.orbShadowYellow} ${playIntro ? styles.orbShadowYellowIntro : ''}`} />
                    {playIntro && <IntroOrbIcon color="yellow" className={styles.orbIntroIconRight} />}
                </div>
                <div className={`${styles.greenOrb} ${playIntro ? styles.greenOrbIntro : ''}`} ref={greenOrbRef}>
                    {playIntro && <div className={styles.orbIntroBorder} style={{backgroundColor: sliderColors.green.outline}} />}
                    <GreenOrb size={`${greenOrbWidth}px`} className={`${styles.orbShadowGreen} ${playIntro ? styles.orbShadowGreenIntro : ''}`} />
                    {playIntro && <IntroOrbIcon color="green" className={styles.orbIntroIconLeft} />}
                </div>
                <div className={`${styles.blueOrb} ${playIntro ? styles.blueOrbIntro : ''}`} ref={blueOrbRef}>
                    {playIntro && <div className={styles.orbIntroBorder} style={{backgroundColor: sliderColors.blue.outline}} />}
                    <BlueOrb size={`${blueOrbWidth}px`} className={`${styles.orbShadowBlue} ${playIntro ? styles.orbShadowBlueIntro : ''}`} />
                    {playIntro && <IntroOrbIcon color="blue" className={styles.orbIntroIconRight} />}
                </div>
            </div>
            {/* <div className={styles.sliders}>
                <AllSliders height='285px'/>
            </div> */}
            <header className={styles.mainText}>
                <div className={styles.nameSection}>
                    <div className={styles.blobMask}>
                        {/* Sized as a fixed ratio of --text-block-width (defined in
                            home_page.module.css on .nameSection, the same value
                            .nameStack's own width uses) instead of its own independent
                            clampPx call, so the blob always stays proportional to the
                            name text rather than scaling on a separate formula. 827.5/900
                            preserves the original blob-to-text-block size ratio. */}
                        <TintedVector
                            src="/masks/Blob.svg"
                            color="#FFB2B3"
                            width="calc(var(--text-block-width) * 827.5 / 900)"
                            style={{opacity: "80%"}}
                        />
                    </div>
                    <svg
                        className={styles.nameStack}
                        viewBox="0 0 900 300"
                        role="img"
                        aria-label="Amanda Robinson"
                    >
                        <text x="50%" y="128" textAnchor="middle" className={styles.svgNameText} fill="#5B5F97" stroke="#F5DFB4" strokeWidth="4">Amanda</text>
                        <text x="50%" y="272" textAnchor="middle" className={styles.svgNameText} fill="#5B5F97" stroke="#F5DFB4" strokeWidth="4">Robinson</text>
                    </svg>
                </div>
                <div className={styles.subtitleSection}>
                    <p className={styles.subtitle}>Creative & practical software where every piece&nbsp;fits</p>
                </div>
            </header>
            <OverviewSection/>
        </div>
    )
}
