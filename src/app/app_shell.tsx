'use client'
import React, { createContext, useLayoutEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

import styles from './styles/page.module.css'
import { AllSliders } from './sliders'
import Footer from './footer'

export interface AppStateTypes {
    neverHovered: boolean,
    setNeverHovered: (v: boolean) => void;
    pathname: string;
}

// Whether the home page's intro (sliders fade-in, orb fly-out-and-return)
// should play — true only the very first time a session arrives at "/", never
// again on later return visits. Consumed by home_page.tsx via useContext,
// since {children} is opaque and can't otherwise receive a prop from here.
export const AppIntroContext = createContext(false)

// Whether the user has ever hovered, focused, or clicked a course pill on
// the education page — gates that page's first-pill ripple hint the same
// way neverHovered/shouldBounce above gates the slider bounce. Lived here
// (rather than as local state in education.tsx) for the same reason
// AppIntroContext does: the <div key={pathname}> wrapper below remounts
// education.tsx on every navigation away and back, so state living there
// would forget the interaction each time; state living in AppShell itself
// survives that remount, while still resetting on an actual page reload
// (unlike sessionStorage, which would survive that too).
export const EducationCoursesInteractedContext = createContext<{
    hasInteracted: boolean;
    markInteracted: () => void;
}>({ hasInteracted: false, markInteracted: () => {} })

export default function AppShell({ children }: { children: React.ReactNode }) {
    const [neverHovered, setNeverHovered] = useState(true)
    const pathname = usePathname()

    const appState: AppStateTypes = {
        neverHovered,
        setNeverHovered,
        pathname
    }

    const [hasInteractedWithCourses, setHasInteractedWithCourses] = useState(false)
    const educationCoursesInteracted = {
        hasInteracted: hasInteractedWithCourses,
        markInteracted: () => setHasInteractedWithCourses(true)
    }

    // hasShownIntroRef tracks "ever shown, this session" without triggering a
    // re-render itself. playIntro is the per-visit decision, updated only
    // when pathname actually changes (not on every re-render — e.g.
    // neverHovered flipping on hover — which would otherwise yank the intro
    // classes off mid-animation the moment anything else here re-renders).
    // useLayoutEffect (not useEffect) so the very first home page load
    // doesn't flash the settled look for a frame before jumping to the
    // intro's starting position.
    //
    // lastPathnameRef guards against React's dev-only Strict Mode, which
    // double-invokes an effect on a component's initial mount (mount →
    // simulated cleanup → mount again) without resetting refs in between.
    // Without this guard, that second invocation would see
    // hasShownIntroRef.current already flipped true by the first one and
    // immediately re-decide playIntro back to false, so the intro would
    // silently never play. Skipping a second invocation for a pathname
    // that hasn't actually changed makes the effect idempotent against that
    // replay while still reacting normally to real navigation.
    const hasShownIntroRef = useRef(false)
    const lastPathnameRef = useRef<string | null>(null)
    const [playIntro, setPlayIntro] = useState(false)

    useLayoutEffect(() => {
        if (lastPathnameRef.current === pathname) return
        lastPathnameRef.current = pathname

        if (pathname === '/' && !hasShownIntroRef.current) {
            setPlayIntro(true)
            hasShownIntroRef.current = true
        } else {
            setPlayIntro(false)
        }
    }, [pathname])

    return (
        <div className={styles.page}>
            {/* AllSliders (a <nav>) and Footer (a <footer>) are siblings of
                <main>, not nested inside it — <main> should hold only the
                page's own unique content; site-wide navigation and footer
                chrome are separate top-level landmarks, not part of it. */}
            <main className={styles.main}>
                <AppIntroContext.Provider value={playIntro}>
                    <EducationCoursesInteractedContext.Provider value={educationCoursesInteracted}>
                        {/* key={pathname} forces this wrapper (and so its fade-in
                            animation) to remount on every navigation — a plain,
                            unkeyed wrapper would only ever play the animation once,
                            since the wrapper element itself persists across
                            navigation even though {children} underneath it swaps. */}
                        <div key={pathname} className={styles.pageFadeIn}>
                            {children}
                        </div>
                    </EducationCoursesInteractedContext.Provider>
                </AppIntroContext.Provider>
            </main>
            <div className={playIntro ? styles.sliderFadeIn : undefined}>
                <AllSliders appState={appState}/>
            </div>
            <Footer/>
        </div>
    )
}
