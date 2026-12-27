'use client'
import React, { useEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { fas } from '@fortawesome/free-solid-svg-icons'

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

    // The open description's real content height, measured with JS — same
    // technique as about.tsx's .preview / education.tsx's .courseDescription,
    // because height: auto can't be transitioned but a px number can.
    //
    // Refs point at the inner <p> (the actual text), not the outer
    // .description div: the div has an explicit height applied, so its own
    // scrollHeight could never report anything smaller than that.
    // Keyed by project key, filled in by each panel's callback ref.
    const descriptionTextRefs = useRef<Record<string, HTMLParagraphElement | null>>({})
    const setDescriptionTextRef = (proj: string) => (el: HTMLParagraphElement | null) => {
        descriptionTextRefs.current[proj] = el
    }
    // Minimum box height, so a very short description still gets a
    // reasonable-looking box. Closed projects also rest at this height, so opening one only ever grows its
    // box from here to its own measured height, never shrinks it.
    const MIN_DESCRIPTION_HEIGHT = 140
    // Keyed by project key — one shared height would make a newly opened
    // project start at the previous one's height.
    const [descriptionHeights, setDescriptionHeights] = useState<Record<string, number>>({})

    // Every <p> is always laid out at its final, fully open width (see
    // .description p in the CSS), even while its panel is still a closed
    // sliver or partway through opening. So its height is correct whenever
    // it's measured, with no need to wait for the open animation to finish.
    // The observer fires once on observe, then again whenever text re-wraps
    // (window resize, fonts loading).
    useEffect(() => {
        const observer = new ResizeObserver(() => {
            const measured: Record<string, number> = {}
            for (const [key, el] of Object.entries(descriptionTextRefs.current)) {
                // + 24 is .description's own 12px padding, top and bottom.
                if (el) measured[key] = Math.max(MIN_DESCRIPTION_HEIGHT, el.scrollHeight + 24)
            }
            setDescriptionHeights(measured)
        })
        for (const el of Object.values(descriptionTextRefs.current)) {
            if (el) observer.observe(el)
        }
        return () => observer.disconnect()
    }, [])

    // The box height a project's description should have right now.
    const descriptionHeight = (key: string) => {
        if (previewExpanded) return 0
        return activeProject === key ? descriptionHeights[key] ?? MIN_DESCRIPTION_HEIGHT : MIN_DESCRIPTION_HEIGHT
    }

    // A project's own full description height, open or not — mobile's slide-open
    // animation needs it to know how tall the content will be (see
    // .projectContent in the CSS's mobile section).
    const contentStyle = (key: string) => ({
        '--own-description-height': `${descriptionHeights[key] ?? MIN_DESCRIPTION_HEIGHT}px`,
    } as React.CSSProperties)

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
        <div className={styles.description} style={isMobile ? undefined : {height: `${descriptionHeight(key)}px`}}>
            <p ref={setDescriptionTextRef(key)}>{content}<br/><i>Technologies: {technologies}</i></p>
        </div>
    )

    const renderProject = (p: project, index: number) => (
        <div key={p.key} {...panelProps(p.key, p.title, index)}>
            {renderTitle(p.key, p.title, p.githubLink)}
            <div className={`${styles.projectContent} ${previewExpanded ? styles.previewExpanded : ''}`} style={contentStyle(p.key)}>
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
                    {/* Outside .previewMedia so it never covers the embedded
                        site's own top-right controls. Mobile already has
                        "Open the live demo". */}
                    {!isMobile && activeProject === p.key && (
                        <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className={styles.openSiteBadge} aria-label={`Open ${p.title} in a new tab`}>
                            <span className={styles.openSiteLabel}>Open in<br/>new tab</span>
                            <FontAwesomeIcon icon={fas.faArrowUpRightFromSquare} aria-hidden="true" />
                        </a>
                    )}
                    {renderExpandToggle()}
                </div>
                {renderDescription(p.key, p.description, p.technologies)}
            </div>
        </div>
    )

    const renderShopComp = () => (
        <div {...panelProps(SHOPCOMP_KEY, 'ShopComp', 0)}>
            {renderTitle(SHOPCOMP_KEY, 'ShopComp', SHOPCOMP_GITHUB_URL)}
            <div className={`${styles.projectContent} ${previewExpanded ? styles.previewExpanded : ''}`} style={contentStyle(SHOPCOMP_KEY)}>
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
            <div
                className={`${styles.projects} ${previewExpanded ? styles.projectsExpanded : ''}`}
                style={{
                    '--panel-count': PANEL_COUNT,
                    // Never less than .description's own vertical padding,
                    // which is still there while it's collapsed.
                    '--description-height': `${Math.max(24, descriptionHeight(activeProject))}px`,
                } as React.CSSProperties}
            >
                {SHOW_SHOPCOMP && renderShopComp()}
                {projects.map((p, i) => renderProject(p, i + PROJECTS_START))}
            </div>
        </div>
    )
}
