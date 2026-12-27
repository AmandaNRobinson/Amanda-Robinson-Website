'use client'
import React, { useEffect, useRef, useState } from 'react'

import styles from './styles/projects.module.css'
import { TintedVector } from './mask_functions'
import { useIsMobile } from './use_is_mobile'

// A project whose preview is a live site embedded in an <iframe> on desktop,
// swapped for a static screenshot + "Open the live demo" link on mobile.
// ShopComp (a <video> preview) doesn't fit this shape and has its own
// renderShopComp below.
interface project {
    key: string;                   // activeProject id + per-project CSS class (styles[key])
    title: string;                 // panel title, also its aria-label
    githubLink: string;            // title links here while the panel is open
    liveUrl: string;               // iframe src and the mobile "Open the live demo" link
    iframeTitle: string;           // iframe title attribute (accessible name)
    mobileImage: string;           // screenshot shown in place of the iframe on mobile
    mobileImageAlt: string;
    description: React.ReactNode;  // may contain inline links
    technologies: string;          // rendered as the italic "Technologies: ..." line
}

const projects: project[] = [
    {
        key: 'intervle',
        title: 'Intervle',
        githubLink: 'https://github.com/AmandaNRobinson/Intervle-wordle-game',
        liveUrl: 'https://intervle.fun/',
        iframeTitle: 'Intervle: A Wordle Spin-off',
        mobileImage: '/projects/intervle.jpg',
        mobileImageAlt: 'Screenshot of the Intervle word game',
        description: <>My first real web design project back in 2023, <a href='https://intervle.fun/' target="_blank" rel="noopener noreferrer">Intervle</a> is a responsive web game inspired by everybody&#39;s favorite word puzzle, Wordle, but with a lexicographic twist. Results indicate alphabetical distance from the target word in either direction for each letter position.</>,
        technologies: 'HTML, CSS, JavaScript, Bootstrap',
    },
    {
        key: 'heatmap',
        title: 'Clinical Analysis',
        githubLink: 'https://github.com/AmandaNRobinson/outreach-heatmap',
        liveUrl: 'https://patient-heatmap-public.vercel.app/',
        iframeTitle: 'Hospital Outreach Heatmap',
        mobileImage: '/projects/heatmap.jpg',
        mobileImageAlt: 'Screenshot of the Hospital Outreach Heatmap showing patient density across Florida counties',
        description: <>A <a href='https://patient-heatmap-public.vercel.app/' target="_blank" rel="noopener noreferrer">dynamic heatmap</a> representation of hospital outreach statistics based on a variety of data. This application was used by the South Florida Proton Therapy Institute to identify areas to prioritize outreach. This version is with fully generated sample data.</>,
        technologies: 'Typescript, React, Next.js, Leaflet, GeoJSON, Google Places API',
    },
    {
        key: 'production-manager',
        title: 'Production Manager',
        githubLink: 'https://github.com/AmandaNRobinson/production-manager-prototype',
        liveUrl: 'https://production-manager-psi.vercel.app/',
        iframeTitle: 'Production manager',
        mobileImage: '/projects/production-manager.jpg',
        mobileImageAlt: 'Screenshot of the Production Manager overview page for a production of Antigone, showing production documents and a to-do list',
        description: <><a href='https://production-manager-psi.vercel.app/' target="_blank" rel="noopener noreferrer">Production Manager</a> is a web app that brings a theater production&#39;s calendar, tasks, documents, and borrowed items into one place, with views tailored to each person&#39;s role. I designed it because campus productions often communicate across Slack, Google Drive, and Outlook. I took it from wireframe to prototype for my Human-Computer Interaction course, running usability sessions with 6 students who have held production roles, and have since added a database, logins, and per-document access.</>,
        technologies: 'Next.js, React, JavaScript, Supabase (PostgreSQL), Figma, Framer, Claude Code',
    },
]

// Set to false to remove ShopComp from the page.
const SHOW_SHOPCOMP: boolean = false
const SHOPCOMP_KEY = 'shopcomp'
const SHOPCOMP_GITHUB_URL = 'https://github.com/AmandaNRobinson/ShopComp'

// Panel backgrounds form an even light-to-dark ombre from the first panel to
// the last, computed from each panel's position rather than hardcoded per
// project — so reordering or adding projects keeps the gradient intact.
// With three panels this lands exactly on the original three colors
// (#8F90C7, #7578AF, #5B5F97).
const OMBRE_LIGHT = '#8F90C7'
const OMBRE_DARK = '#5B5F97' // --main-blue
const ombreColor = (index: number, total: number) => {
    const pct = total > 1 ? (index / (total - 1)) * 100 : 0
    return `color-mix(in srgb, ${OMBRE_LIGHT}, ${OMBRE_DARK} ${pct}%)`
}
// When shown, ShopComp is panel 0 and the list projects follow it.
const PROJECTS_START = SHOW_SHOPCOMP ? 1 : 0
const PANEL_COUNT = projects.length + PROJECTS_START

export default function Projects() {
    const isMobile = useIsMobile()
    const [activeProject, setActiveProject] = useState<string>('production-manager')

    // The only place activeProject ever changes, so the per-project state
    // that has to start fresh for a newly opened project is reset right here,
    // in the same update, rather than in effects keyed on activeProject:
    // those would render the new project once with the old values, then
    // render again with the reset ones (and trip react-hooks/set-state-in-effect).
    const changeActiveProject = (proj: string) => {
        if (activeProject != proj) {
            setActiveProject(proj)
            setPreviewExpanded(false)
            setDescriptionHeight(DEFAULT_DESCRIPTION_HEIGHT)
        }
    }

    // .project itself is a plain <div> — clickable via its own onClick below,
    // but with no keyboard affordance at all by default (divs aren't
    // focusable, and have no native Enter/Space activation). role="button" +
    // tabIndex make it a real Tab stop; this handles the two keys a native
    // <button> would respond to. e.target === e.currentTarget scopes it to
    // the div itself, not a bubbled keydown from one of its own focusable
    // children (the title <a>, the expand toggle <button>) — those already
    // handle their own Enter/Space natively, and without this guard a single
    // Enter press on the title would double-fire changeActiveProject (once
    // from this handler via bubbling, once from the click the browser
    // synthesizes for the link) — harmless since it no-ops when already
    // active, but redundant.
    const handleProjectKeyDown = (proj: string) => (e: React.KeyboardEvent) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            changeActiveProject(proj)
        }
    }

    // A title only ever links out once its own panel is the open one — until
    // then this is empty and the title renders as plain inert text.
    const titleLinksTo = (proj: string, url: string) => activeProject === proj ? url : ''

    // Only one project is ever open at a time, so a single shared boolean is
    // enough — no need to track this per project. Reset in
    // changeActiveProject so a newly opened project always starts in the
    // normal (not expanded) view rather than inheriting whatever the
    // previous project was left in.
    const [previewExpanded, setPreviewExpanded] = useState(false)

    // Each description's real content height, measured with JS — same
    // technique as about.tsx's .preview / education.tsx's .courseDescription,
    // both already in this codebase for the same reason: .description used
    // to be a fixed 32% of .projectContent, which clipped whichever
    // description didn't fit that one-size-fits-all fraction.
    //
    // Only the ACTIVE project is measured (not all of them, despite all
    // staying mounted) — a closed project's .project is a thin flex:1
    // sliver, not the wide flex:10 an open one gets, so its .description
    // would measure at that sliver's own narrow width. Text wraps into many
    // more lines at that width, producing a scrollHeight wildly taller than
    // what the same text actually needs once that project opens at full
    // width — confirmed directly: measuring all of them up front on mount (the
    // first version of this) left an opened project's box sized for its
    // OWN closed-sliver-width wrapping, showing a huge empty gap below the
    // real (much shorter, correctly-wrapped) text. Re-measuring specifically
    // when a project BECOMES active, once it's actually rendered at its
    // real open width, avoids that entirely — a still-closed project's own
    // stale/wrong value never matters, since it stays invisible either way
    // (clipped by its own closed ancestor, .projectClosed .projectContent's
    // height:0 + overflow:hidden).
    // Refs point at the inner <p> (the actual text), not the outer padded
    // .description div — measuring the outer div itself is self-referential
    // once it has an explicit height applied (which it always does, from the
    // very first render on): scrollHeight on a box that's already tall
    // enough to contain its content with room to spare just reports that
    // box's OWN current height back, not the content's true minimum size, so
    // a first wrong (inflated) measurement could never shrink back down on a
    // later remeasure — confirmed directly, this was a second real bug on
    // top of the narrow-sliver one above. The <p> itself never gets an
    // explicit height set (only the outer div does), so its own scrollHeight
    // always genuinely reflects its current content/width, with no such
    // feedback loop.
    // Keyed by project key, filled in by each panel's callback ref.
    const descriptionTextRefs = useRef<Record<string, HTMLParagraphElement | null>>({})
    const setDescriptionTextRef = (proj: string) => (el: HTMLParagraphElement | null) => {
        descriptionTextRefs.current[proj] = el
    }
    // A baseline height every description starts at, rather than jumping
    // straight to its full measured height the instant a project opens (or
    // the page loads) — reported as reading "really tall" right away with no
    // sense of motion. Only one project is ever open/visible at a time, so
    // one shared value (not one per project) is enough; only the ACTIVE
    // project's own div ever has this applied in a way that's visible (see
    // the JSX below).
    const DEFAULT_DESCRIPTION_HEIGHT = 190
    const [descriptionHeight, setDescriptionHeight] = useState(DEFAULT_DESCRIPTION_HEIGHT)

    // descriptionHeight is reset to the baseline in changeActiveProject, in
    // the same update that opens the new project, so the baseline is what
    // gets painted first. The effect below only grows it later (deferred,
    // see the timeout), which gives .description's height transition
    // something to animate from. Applying the real (often taller) height in
    // the same tick activeProject changed would make the very first frame
    // already full height, with nothing to animate.
    useEffect(() => {
        const el = descriptionTextRefs.current[activeProject]
        if (!el) return
        // .description's own 12px padding (all sides) isn't part of the <p>'s
        // own scrollHeight, so it's added back here — same technique as
        // education.tsx's own incomingRef/innerPadding measurement, for the
        // same reason. max(...) with the baseline is what makes this only
        // ever GROW past the default, never shrink below it, even for a
        // short description that would technically fit smaller.
        const measure = () => setDescriptionHeight(Math.max(DEFAULT_DESCRIPTION_HEIGHT, el.scrollHeight + 24))
        // Deferred, not called synchronously here — measuring immediately
        // would land the grown height right after the baseline, with no
        // paint in between, so there'd be nothing to animate from.
        //
        // 1050ms (--transition-length's own 1s, plus a small buffer) — NOT
        // a short delay like 50ms. .project's own width animates over that
        // same 1s when a project opens (its flex:1 sliver growing to
        // flex:10), and .description reflows continuously throughout that,
        // same as any text box getting wider. A short delay fires while
        // that's still very much in progress, measuring at whatever
        // in-between (too-narrow) width happens to be current at that
        // instant — confirmed directly this produces a genuinely wrong,
        // inflated height (588px measured for a description that only
        // actually needs ~217px once the panel is fully open) — and,
        // confirmed just as directly, the ResizeObserver below does NOT
        // reliably correct it afterward despite existing for exactly that
        // purpose. Waiting out the width transition before ever measuring
        // once sidesteps the race entirely, rather than trying to out-time
        // or correct it after the fact. requestAnimationFrame looks like the
        // more obvious "wait a beat" tool but was confirmed to be the wrong
        // one instead: rAF callbacks are suspended for as long as a tab is
        // backgrounded/hidden (true in real browsers generally, not just a
        // testing quirk), which would leave this stuck at the default
        // indefinitely if the page ever loads in a background tab; a
        // setTimeout keeps firing regardless.
        const timeoutId0 = window.setTimeout(measure, 1050)
        window.addEventListener('resize', measure)
        // Ongoing safety net for any LATER resize (e.g. the viewport itself
        // resizing while a project is already open) — debounced the same way
        // resume_pdf_viewer.tsx's own width-driven remeasure already is, so
        // only the settled end-state of a resize actually sticks.
        let timeoutId: number
        const observer = new ResizeObserver(() => {
            clearTimeout(timeoutId)
            timeoutId = window.setTimeout(measure, 150)
        })
        observer.observe(el)
        return () => {
            clearTimeout(timeoutId0)
            clearTimeout(timeoutId)
            observer.disconnect()
            window.removeEventListener('resize', measure)
        }
    }, [activeProject])

    const toggleExpandPreview = (e: React.MouseEvent) => {
        // Stops the click from also bubbling up to .project's own onClick —
        // harmless today since changeActiveProject no-ops when the clicked
        // project is already active, but stopping it here makes that
        // explicit instead of relying on that guard incidentally covering it.
        e.stopPropagation()
        setPreviewExpanded((expanded) => {
            const newlyExpanded = !expanded
            // Expanding counts as "interacted with" the same as a real click
            // into the iframe does — only gated to the iframe projects (not
            // ShopComp) since that's the only thing the badge is ever shown
            // on. dismissInteractiveHint is declared further down this
            // component, but that's fine: this closure only runs later, on
            // click, by which point the render that defines it has already
            // completed.
            if (newlyExpanded && projects.some((p) => p.key === activeProject)) {
                dismissInteractiveHint()
            }
            return newlyExpanded
        })
    }

    // Guards a title <a>'s own navigation on a click that's opening the
    // panel (not one on an already-open panel). Without this, clicking a
    // closed title both opens the panel AND navigates away: the click
    // bubbles to .project's onClick, which calls setActiveProject
    // synchronously (React flushes discrete events like click immediately),
    // so by the time the browser gets to the click's own default action
    // (follow the link), href has ALREADY been set to the real URL by that
    // same re-render — even though the element had no href at the moment
    // it was actually clicked. Preventing default here (but not stopping
    // propagation, so .project's onClick still runs and opens the panel)
    // means a click only ever opens; a SEPARATE, later click on the
    // now-open title is what actually navigates.
    const guardTitleLink = (proj: string) => (e: React.MouseEvent) => {
        if (activeProject !== proj) {
            e.preventDefault()
        }
    }

    // The iframe previews embed the actual live site — easy to mistake for a
    // static screenshot at a glance, since nothing about an <iframe> visually
    // signals "this is a real, running app you can click into." (ShopComp's
    // <video> doesn't need this: native controls already make it obviously
    // interactive.) One shared, in-memory flag (not persisted) for all
    // previews, mirroring AppShell's neverHovered for the sliders.
    //
    // Dismisses only on a real click/interaction, not a hover — this is
    // front-and-center on the page (unlike the sliders, off to the sides),
    // so an accidental mouseover while just reading the badge used to make
    // it vanish before it was actually read.
    const [showInteractiveHint, setShowInteractiveHint] = useState(true)
    const dismissInteractiveHint = () => setShowInteractiveHint(false)

    // A click that lands inside a cross-origin iframe never bubbles out to
    // this page's event listeners at all — it's entirely the iframe's own
    // document handling it, so a plain onClick on the wrapper can't see it.
    // Focus moving into the iframe is observable indirectly, though:
    // document.activeElement becomes the <iframe> element itself for as
    // long as focus is anywhere inside it — the standard workaround for
    // detecting an iframe click from outside.
    //
    // This used to watch for the window's own 'blur' event (fired when
    // focus first moves from the outer page into ANY child frame) rather
    // than polling, but that turned out to be unreliable in a way that's
    // specific to this page: per spec, window blur/focus track whether the
    // TOP-LEVEL document has focus at all, not which element currently
    // holds it — so it only fires once, on the very first handoff into
    // either iframe, and never again for later focus changes happening
    // purely inside an iframe that's already got it (e.g. clicking between
    // several of Heatmap's own toggles/checkboxes). Intervle happened to
    // keep working because its game repeatedly blurs/refocuses its own
    // input during play, regenerating fresh transitions — Heatmap's
    // controls don't, so once that one lifetime transition got used up
    // (confirmed separately: Intervle quietly focuses itself within a few
    // seconds of load, unrelated to any click), no further Heatmap
    // interaction could ever produce a new blur event to react to.
    // Polling activeElement directly instead has no such one-shot problem —
    // it doesn't matter when focus arrived, only whether it's there now.
    //
    // Still gated on the cursor actually hovering the preview at the
    // moment, though: without that, whichever iframe happens to already
    // hold focus would dismiss the hint the instant it's later reopened,
    // even just to glance at it — confirmed Heatmap's own page does NOT
    // grab focus on load on its own (activeElement is plain <body> until a
    // real click happens there), so this gate is specifically to guard
    // against Intervle's self-focus quirk, not a general risk.
    //
    // Only the open panel's iframe is ever mounted (see renderProject), so
    // one shared ref always points at whichever iframe is currently live.
    const activeIframeRef = useRef<HTMLIFrameElement>(null)
    const isHoveringPreview = useRef(false)
    useEffect(() => { isHoveringPreview.current = false }, [activeProject])
    const handlePreviewMouseEnter = () => { isHoveringPreview.current = true }
    const handlePreviewMouseLeave = () => { isHoveringPreview.current = false }
    useEffect(() => {
        if (!showInteractiveHint) return
        if (activeProject === SHOPCOMP_KEY) return
        const pollId = setInterval(() => {
            if (isHoveringPreview.current && activeIframeRef.current && document.activeElement === activeIframeRef.current) {
                dismissInteractiveHint()
            }
        }, 200)
        return () => clearInterval(pollId)
    }, [showInteractiveHint, activeProject])

    // Props shared by every panel's outer .project div and its title <a>,
    // whether it comes from the projects list or from renderShopComp.
    const panelProps = (key: string, title: string, index: number) => ({
        onClick: () => changeActiveProject(key),
        onKeyDown: handleProjectKeyDown(key),
        role: 'button',
        tabIndex: 0,
        'aria-expanded': activeProject === key,
        'aria-label': title,
        className: `${styles.project} ${activeProject === key ? styles.projectOpen : styles.projectClosed} ${styles[key] ?? ''}`,
        style: { backgroundColor: ombreColor(index, PANEL_COUNT) },
    })

    // role="heading"/aria-level (not a wrapping <h2>) — the rotate(-90deg)
    // closed-state transform (see .projectClosed .projectTitle in the CSS)
    // needs to apply directly to whichever element flexbox measures for
    // layout, which has to stay this <a> itself: wrapping it in a separate
    // <h2> moved that measured box to the (unrotated) wrapper while the
    // transform stayed on the inner <a>, so the two disagreed on the tab's
    // size and the closed tabs overlapped.
    const renderTitle = (key: string, title: string, githubLink: string) => (
        <a
            role="heading"
            aria-level={2}
            href={titleLinksTo(key, githubLink) || undefined}
            target={activeProject === key ? '_blank' : undefined}
            rel={activeProject === key ? 'noopener noreferrer' : undefined}
            onClick={guardTitleLink(key)}
            className={`${styles.projectTitle} ${activeProject === key ? styles.openTitle : ''}`}
        >
            {title}
        </a>
    )

    const renderExpandToggle = () => (
        <button type="button" className={styles.expandToggle} onClick={toggleExpandPreview} aria-label={previewExpanded ? 'Show description' : 'Expand preview'}/>
    )

    const renderDescription = (key: string, content: React.ReactNode, technologies: string) => (
        <div className={styles.description} style={isMobile ? undefined : {height: previewExpanded ? '0px' : `${descriptionHeight}px`}}>
            <p ref={setDescriptionTextRef(key)}>{content}<br/><i>Technologies: {technologies}</i></p>
        </div>
    )

    const renderProject = (p: project, index: number) => (
        <div key={p.key} {...panelProps(p.key, p.title, index)}>
            {renderTitle(p.key, p.title, p.githubLink)}
            <div className={`${styles.projectContent} ${previewExpanded ? styles.previewExpanded : ''}`}>
                <div className={styles.preview}>
                    <div className={styles.previewMedia} onMouseEnter={handlePreviewMouseEnter} onMouseLeave={handlePreviewMouseLeave}>
                        {/* These live apps (a keyboard-driven word game, a
                            dense mouse-oriented data dashboard) aren't usable
                            through a shrunk-down iframe on a phone. Below the
                            mobile breakpoint the iframe swaps for a plain
                            screenshot and a real link out (opens the actual
                            site full-size, in its own tab), which reads as an
                            intentional prompt to try it rather than a broken
                            embed. */}
                        {isMobile ? (
                            <>
                                <img src={p.mobileImage} alt={p.mobileImageAlt} className={styles.mobilePreviewImage}/>
                                <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className={styles.openLiveDemoButton}>Open the live demo</a>
                            </>
                        ) : (
                            <>
                                {/* Only mounted while this is the open panel
                                    — an <iframe> loads a whole separate
                                    page/app, not just an image, so the others
                                    sitting around unmounted-but-loaded was
                                    real wasted load time on every visit
                                    regardless of whether they were ever
                                    opened. */}
                                {activeProject === p.key && (
                                    <iframe ref={activeIframeRef} src={p.liveUrl} title={p.iframeTitle} className={styles.webPreview} width="600" height="370"/>
                                )}
                                <span className={`${styles.interactiveHint} ${showInteractiveHint ? '' : styles.interactiveHintHidden}`}>Try it live!</span>
                            </>
                        )}
                    </div>
                    {renderExpandToggle()}
                </div>
                {renderDescription(p.key, p.description, p.technologies)}
            </div>
        </div>
    )

    const renderShopComp = () => (
        <div {...panelProps(SHOPCOMP_KEY, 'ShopComp', 0)}>
            {renderTitle(SHOPCOMP_KEY, 'ShopComp', SHOPCOMP_GITHUB_URL)}
            <div className={`${styles.projectContent} ${previewExpanded ? styles.previewExpanded : ''}`}>
                <div className={styles.preview}>
                    {/* No interactiveHint here — native <video controls>
                        already makes this one obviously interactive,
                        unlike the iframes. Not a dismiss trigger
                        either: the hint is only ever about "is this
                        iframe a live app," so only actually clicking
                        into one of the iframes should clear it —
                        interacting with this video shouldn't. */}
                    <div className={styles.previewMedia}>
                        {/* preload="none" — a plain <video> otherwise
                            starts fetching (at least metadata, often
                            more) as soon as it mounts, same as the
                            iframes' unwanted eager-load problem,
                            just lighter-weight. poster shows a real
                            frame in its place until the user actually
                            presses play. */}
                        <video className={styles.webPreview} width='650' height='370' src='projects/shopcomp-functionality.mp4' poster="/projects/shopcomp-poster.jpg" preload="none" controls controlsList="nodownload" muted/>
                    </div>
                    {renderExpandToggle()}
                </div>
                {renderDescription(
                    SHOPCOMP_KEY,
                    'Shopcomp is a full-stack grocery comparison web app with an AWS backend, enabling users to upload/manage receipts, maintain shopping lists, and compute best-price options from historical purchase data using a MySQL relational schema. In my team, I was responsible for the shopping list and calculation functionality shown above for our Software Engineering final project. Additionally, I designed and refactored database schema and developed complex queries.',
                    'Next.js, React, TypeScript, AWS Amplify/Cognito, AWS CDK, MySQL',
                )}
            </div>
        </div>
    )

    return (
        <div className={styles.page}>
            <TintedVector src="/masks/Red-Squiggles.svg" color='#FDBCBB' width='100vw' height='100vh' maskSize='80%' repeat className={styles.projectsBackground}/>
            <header>
                <h1 className={styles.heading}>Projects</h1>
            </header>
            <div className={styles.projects}>
                {SHOW_SHOPCOMP && renderShopComp()}
                {projects.map((p, i) => renderProject(p, i + PROJECTS_START))}
            </div>
        </div>
    )
}
