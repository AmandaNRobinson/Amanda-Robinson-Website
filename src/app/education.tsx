'use client'

import React, { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'

import styles from './styles/education.module.css'
import { TintedVector } from './mask_functions'
import { EducationCoursesInteractedContext } from './app_shell'

interface course {
    title: string;
    code: string;
    url: string;
    description: string;
    projects?: project[];
}

interface project {
    title: string;
    githubUrl: string;
    details: string[];
    technologies?: string;
}

// Splits items into rows that cycle between maxPerRow and maxPerRow - 1,
// giving the honeycomb-style staggered look (each row offset from the one
// above/below it) for however many items are in the array, rather than
// relying on hardcoded indices. Unlike evenly redistributing the total
// across the fewest possible rows, cycling the two sizes row-by-row keeps
// the alternation going even when the item count would otherwise divide
// evenly into uniform rows.
function splitIntoAlternatingRows<T>(items: T[], maxPerRow: number): T[][] {
    if (maxPerRow <= 1) return items.map((item) => [item])

    const buildRows = (startWithMax: boolean): T[][] => {
        const rows: T[][] = []
        let i = 0
        let useMax = startWithMax
        while (i < items.length) {
            const rowSize = Math.min(useMax ? maxPerRow : maxPerRow - 1, items.length - i)
            rows.push(items.slice(i, i + rowSize))
            i += rowSize
            useMax = !useMax
        }
        return rows
    }

    // Starting the cycle with the larger row doesn't always divide the total
    // evenly — the leftover can land as two equal-length rows back to back
    // at the end (e.g. 7 items at max 2/row gives 2,1,2,1,1), which breaks
    // the alternation right where it's most visible. When that happens,
    // starting with the smaller row instead resolves it cleanly (1,2,1,2,1)
    // because the same leftover lands as a single row instead of a repeat.
    const hasAdjacentRepeat = (rows: T[][]) => rows.some((row, idx) => idx > 0 && row.length === rows[idx - 1].length)

    const maxFirst = buildRows(true)
    if (!hasAdjacentRepeat(maxFirst)) return maxFirst

    const minFirst = buildRows(false)
    return hasAdjacentRepeat(minFirst) ? maxFirst : minFirst
}

const classes: course[] = [
        {
            title: "Object-Oriented Analysis and Design", code: "CS4233",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3776/computer-science#CS-4233",
            description: "This Software Engineering course will focus on the process of Object-Oriented Analysis and Design. Students will be expected to complete a large number of exercises in Domain Modeling, Use Case Analysis, and Object-Oriented Design. In addition, the course will investigate Design Patterns, which are elements of reusable object-oriented software designs. This course will survey a set of design patterns and consider how these patterns are described and used to solve design problems.",
            projects: [ {
                    title: "Spreadsheet Application", githubUrl: "",
                    details: [
                        "Implemented backend spreadsheet functionality in Java and Spring Boot, including cell and cell-group models, expression-tree construction, formula evaluation, and integration between the model and REST controller.",
                        "Completed postfix-to-expression conversion and implemented arithmetic, comparison, logical, aggregate, conditional, and cell-reference operations, including cell-range handling.",
                        "Applied Composite and Observer patterns for unified cell/cell-group handling and dependent-cell updates, and Factory/Registry patterns for extensible operator creation; used SOLID principles to keep the backend modular and maintainable."
                    ],
                    technologies: "Object Oriented Design Principles, Java, JUnit, Spring Boot"
                } ]
        }, {
            title: "Software Engineering", code: "CS3733",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3776/computer-science#CS-3733",
            description: "This course introduces the fundamental principles of software engineering. Modern software development techniques and life cycles are emphasized. Topics include requirements analysis and specification, analysis and design, architecture, implementation, testing and quality, configuration management, and project management. Students will be expected to complete a project that employs techniques from the topics studied.",
            projects: [ {
                    title: "ShopComp - Shopping Comparison Service", githubUrl: "https://github.com/AmandaNRobinson/ShopComp",
                    details: [
                        "Built a full-stack grocery comparison web app enabling users to upload/manage receipts, maintain shopping lists, and compute best-price options from historical purchase data using a MySQL relational schema.",
                        "Designed and refactored database schema and developed complex queries",
                        "Utilized TypeScript for business logic (AWS Lambda) and IaC",
                        "Used Figma for UI design and collaboration",
                        "Coordinated team execution"
                    ],
                    technologies: "Next.js, React, TypeScript, AWS Amplify/Cognito, AWS CDK, MySQL"
                } ]
        }, {
            title: "Machine Learning", code: "CS4342",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3776/computer-science#CS-4342",
            description: "In this course, students will explore both theoretical and practical aspects of machine learning, including algorithms for regression, classification, dimensionality reduction, clustering, and density estimation. Specific topics may include neural networks and deep learning, Bayesian networks and probabilistic graphical models, principal component analysis, k-means clustering, decision trees and random forests, support vector machines, and kernel methods.",
            projects: [ {
                    title: "Sentiment to Stars", githubUrl: "https://github.com/Ryan-Vernick/Sentiment-to-Stars",
                    details: [
                        "Built an NLP system with a 4-person team that predicts a 1–5 star rating from the text of a review alone, turning written feedback into numbers",
                        "Trained and evaluated on a dataset of 500K+ Amazon reviews across 70K+ products; explored the data to find a heavy skew toward 5-star ratings and food products",
                        "Built a first version that turned text into tokens, passed them through an RNN that carries context across a review, and used linear regression to output a 1–5 rating",
                        "Replaced the RNN with DistilBERT, a smaller, faster version of BERT, fine-tuned with Hugging Face Transformers and PyTorch, reaching 82.5% accuracy",
                        "Built a TypeScript/React frontend that takes a review typed in by the user and returns a predicted star rating from the model in real time"
                    ],
                    technologies: "ML, NLP, Python, PyTorch, Hugging Face Transformers, DistilBERT, TypeScript, React"
                } ]
        }, {
            title: "Human-Computer Interaction", code: "CS3041",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3776/computer-science#CS-3041",
            description: "This course develops in the student an understanding of the nature and importance of problems concerning the efficiency and effectiveness of human interaction with computer-based systems. Topics include the design and evaluation of interactive computer systems, basic psychological considerations of interaction, interactive language design, interactive hardware design, and special input/output techniques. Students will be expected to complete several projects. A project might be a software evaluation, interface development, or an experiment.",
            projects: [ {
                    title: "Production Manager - Theater Production Workspace", githubUrl: "",
                    details: [
                        "Designed a web app that brings a theater production's calendar, tasks, documents and borrowed-item tracking into one place, with views filtered by role. Defined the problem from my own experience on 10+ campus productions with information scattered across Slack, Google Drive and Outlook.",
                        "Took the design from a Figma wireframe and a Framer prototype to a Next.js/React app built with Claude Code. I set the concept, data model, role-based defaults and visual design, and reviewed each build to request changes.",
                        "Ran think-aloud sessions and interviews with 6 participants: 2 each of stage managers/producers, designers and coordinators. Counterbalanced the task order and recorded errors, time on task and how often users needed help.",
                        "Turned the findings into design recommendations, including editable calendar events, assigning events to specific people, confirmation feedback, and integration with Google Drive and Outlook."
                    ],
                    technologies: "Usability Testing, User Interviews, Heuristic Evaluation, Wireframing, Prototyping, Figma, Framer, React/Next.js (AI-assisted), Claude Code"
                } ]
        }, {
            title: "Database Systems\u00a0I", code: "CS3431",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3776/computer-science#CS-3431",
            description: "This course introduces the student to the design, use, and application of database management systems. Topics include the relational data model, relational query languages, design theory, and conceptual data design and modeling for relational database design. Techniques that provide for data independence and minimal redundancy will be discussed. Students will be expected to design and implement database system applications.",
            projects: [ {
                    title: "Yelp Business Search Application", githubUrl: "",
                    details: [
                        "Built a database-backed search application over the Yelp Open Dataset, supporting business discovery by state/city, category, and attribute, plus user-submitted ratings and tips",
                        "Designed a normalized relational schema (ER diagram, SQL DDL) and deployed to PostgreSQL",
                        "Implemented SQL queries, views, and triggers backing the major use cases and enforcing data integrity","Built a Java + Python client that queries the database and presents results"
                    ],
                    technologies: "Relational Databases, UML Diagrams, PostgreSQL, SQL, Java, Python, PySide6, JSON"
                } ]
        }, {
            title: "Database Systems\u00a0II", code: "CS4432",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3776/computer-science#CS-4432",
            description: "This course concentrates on the study of the internals of database management systems. Topics include principles and theories of physical storage management, advanced query languages, query processing and optimization, index structures for relational databases, transaction processing, concurrency control, distributed databases, and database recovery, security, client server and transaction processing systems. Students may be expected to design and implement software components that make up modern database systems.",
            projects: [ {
                    title: "Database Buffer Manager", githubUrl: "",
                    details: [
                        "Built a simulated DBMS buffer manager that caches 4KB disk blocks in a buffer pool sized at runtime, with pin/unpin support and a clock-style eviction policy that writes modified blocks back to disk before replacing them."
                    ]
                }, {
                    title: "Hash- and Array-Based Indexing", githubUrl: "",
                    details: [
                        "Built hash- and array-based indexes over a table of about 10,000 records, storing each record's file and byte offset so lookups read only the blocks they need.",
                        "Wrote a query engine that uses the hash index for equality queries, the array index for range queries, and a full table scan otherwise, and reports run time and blocks read for each query."
                    ]
                }, {
                    title: "Join Algorithms", githubUrl: "",
                    details: [
                        "Wrote a 50-bucket hash join for equality joins and a block-level nested-loop join for non-equality joins under a memory limit of one block per table, joining two tables of about 10,000 records each."
                    ],
                    technologies: "Java, Buffer Management, Indexing, Query Processing, Join Algorithms, Hash Tables, File I/O"
                } ]
        }, {
            title: "Algorithms", code: "CS2223",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3776/computer-science#CS-2223",
            description: "Building on a fundamental knowledge of data structures, data abstraction techniques, and mathematical tools, a number of examples of algorithm design and analysis worst case and average case will be developed. Topics include greedy algorithms, divide-and-conquer, dynamic programming, heuristics, and probabilistic algorithms. Problems will be drawn from areas such as sorting, graph theory, and string processing. The influence of the computational model on algorithm design will be discussed. Students will be expected to perform analysis on a variety of algorithms.",
            projects: [ {
                    title: "Six Degrees of Separation – Hollywood Graph Analysis", githubUrl: "",
                    details: [
                        'Modeled actors and movies as an undirected graph from a dataset of 565K+ movies.',
                        'Implemented breadth-first search to find the shortest chain of co-stars between any two actors, and computed each actor\'s average degrees of separation (their "Hollywood number").',
                        'Summarized separation statistics with frequency histograms, and cached co-star lookups in a hash table so repeated queries return in constant time.',
                    ],
                    technologies: "Java, Graph Algorithms (BFS), Red-Black Trees, Ternary Search Tries, Hash Tables"
                } ]
        }, {
            title: "Cryptography", code: "CS4801",
            url: "https://users.wpi.edu/~kmus/ECE4802.htm",
            description: "This course provides an introduction to modern cryptography and communication security. It focuses on how cryptographic algorithms and protocols work and how to use them. The course covers the concepts of block ciphers and message authentication codes, public key encryption, digital signatures, and key establishment, as well as common examples and uses of such schemes, including the AES, RSA-OAEP, and the Digital Signature Algorithm. Basic cryptanalytic techniques and examples of practical security solutions are explored to understand how to design and evaluate modern security solutions.",
            projects: [ {
                    title: "Two-Tap Plus", githubUrl: "",
                    details: [
                        "Worked in a team of five to design and build in C a stream cipher made of three LFSRs, where a controller register switches the main register's feedback taps on the fly. This breaks the linear structure that the Berlekamp-Massey attack relies on, and the projected period is about 10¹² bits.",
                        "Fixed implementation flaws that another team found when they attacked the cipher. Our design also held up against a separate team's divide-and-conquer and correlation attacks."
                    ],
                    technologies: "Stream Ciphers, LFSRs, Bitwise Operations, Cryptanalysis (Berlekamp-Massey, brute-force and correlation attacks)."
                } ]
        }, {
            title: "Data Science", code: "DS1010",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3846/data-science#DS-1010",
            description: "This course provides an introduction to the core concepts in Data Science and Artificial Intelligence. It covers a broad range of methodologies for working with and making informed decisions based on real-world data. Core topics include Python programming, data cleaning and preparation, statistics, data analytics, machine learning, natural language processing, data modeling, visualization, and business intelligence. In addition, the course emphasizes responsible and ethical considerations in the use of AI. Through hands-on activities and real-world data sets from diverse domains, students will practice using modern tools and techniques to explore data, gain insights, and understand how DS and AI systems are built and applied."
        }, {
            title: "Operating Systems", code: "CS3013",
            url: "https://www.wpi.edu/academics/calendar-courses/course-descriptions/3776/computer-science#CS-3013",
            description: "This course provides the student with an understanding of the basic components of a general-purpose operating system. Topics include processes, process management, synchronization, input/output devices and their programming, interrupts, memory management, resource allocation, and an introduction to file systems. Students will be expected to design and implement a large piece of system software in the C programming language."
        }
    ]

function renderProjects(projects: project[]) {
    return (
        <div className={styles.courseProject}>
            {projects.map((project, index) => (
                    <div key={index}>
                        <h3 className={styles.projectTitle}>{project.title}</h3>
                        <ul className={styles.projectDetails}>
                            {project.details.map((bullet, bulletIndex) => (
                                <li key={bulletIndex}>{bullet}</li>
                            ))}
                        </ul>
                        {project.technologies && <p className={styles.projectTechnologies}>Technologies: {project.technologies}</p>}
                    </div>
                ))}
        </div>
    )
}

// Only the first 7 of the courses above are shown for now — for every
// per-row cap useMaxCoursesPerRow can return (2-4), 7 is a count where every
// row comes out to exactly max or max-1 (e.g. 4,3 / 2,3,2 / 1,2,1,2,1),
// rather than a leftover row of some other length. Bump this to
// classes.length once there's a 10th course (10 also lands on clean row
// sizes).
const VISIBLE_COURSE_COUNT = 7

const MAX_COURSES_PER_ROW = 4
// Floor rather than going down to 1: on phones the side circles only clip
// the very edges of a 2-pill row, and 1 per row would make the list very long.
const MIN_COURSES_PER_ROW = 2

// How many course pills fit on one row without sliding under the slider
// circles fixed to each side of the screen. Each circle is --slider-height
// across and centered on the viewport edge, so it covers half of that on
// each side — one full --slider-height between the two.
// Pill width and row gap are read from the rendered pills rather than
// mirrored in JS, so the CSS (and its breakpoints) stays the one source of
// truth for them. Before the pills exist (server render, first hydration
// pass) this assumes the widest layout; React re-reads the snapshot right
// after mounting and corrects it.
function useMaxCoursesPerRow(containerRef: React.RefObject<HTMLDivElement | null>) {
    const subscribe = useCallback((onChange: () => void) => {
        window.addEventListener('resize', onChange)
        return () => window.removeEventListener('resize', onChange)
    }, [])

    const getSnapshot = useCallback(() => {
        const pill = containerRef.current?.querySelector<HTMLElement>('[role=button]')
        const row = pill?.parentElement
        if (!pill || !row) return MAX_COURSES_PER_ROW

        const sliderHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--slider-height')) || 0
        const gap = parseFloat(getComputedStyle(row).columnGap) || 0
        const available = document.documentElement.clientWidth - sliderHeight
        const fit = Math.floor((available + gap) / (pill.offsetWidth + gap))
        return Math.min(MAX_COURSES_PER_ROW, Math.max(MIN_COURSES_PER_ROW, fit))
    }, [containerRef])

    return useSyncExternalStore(subscribe, getSnapshot, () => MAX_COURSES_PER_ROW)
}

// One duration shared by the text slide, the box's height change during a
// switch, and the timer that settles the swap — exposed to CSS as
// --slide-duration so they can never drift out of step with each other.
const SLIDE_MS = 850
// Constant space kept between the outgoing and incoming text blocks for the
// whole slide.
const SLIDE_GAP_PX = 40

// Plain course descriptions get their own <p>; project write-ups are block
// content (<h3>, <ul>), so the wrapping layer itself has to be a <div>.
const renderCourseContent = (c: course | null) =>
    c ? (c.projects ? renderProjects(c.projects) : <p>{c.description}</p>) : null

export default function Education() {
    const relevantCoursesRef = useRef<HTMLDivElement>(null)
    const maxCoursesPerRow = useMaxCoursesPerRow(relevantCoursesRef)

    // Single continuous alternating-row split of the whole course list,
    // sliced in half (favoring the "after" group on an odd row count, so the
    // description lands right before the middle row) to place the
    // description — rather than recomputing two separate alternating
    // sequences, which could fall out of step with each other.
    const visibleClasses = classes.slice(0, VISIBLE_COURSE_COUNT)
    const courseRows = splitIntoAlternatingRows(visibleClasses, maxCoursesPerRow)
    const rowsBeforeDescriptionCount = Math.floor(courseRows.length / 2)
    const beforeDescriptionRows = courseRows.slice(0, rowsBeforeDescriptionCount)
    const afterDescriptionRows = courseRows.slice(rowsBeforeDescriptionCount)
    const coursesBeforeDescription = beforeDescriptionRows.reduce((sum, row) => sum + row.length, 0)

    const [hoveredCourseCode, setHoveredCourseCode] = useState<string | null>(null);

    const [activeCourse, setActiveCourse] = useState<course | null>(null)

    const changeActiveCourse = (newCourse: course) => {
        if (newCourse.code != activeCourse?.code) {
            setActiveCourse(newCourse)
        }
        else {
            setActiveCourse(null)
        }
    }

    // Whether the first course pill's ripple hint (see .courseRipple below)
    // should be suppressed — lifted up into AppShell and read via context
    // rather than local state, so it survives education.tsx remounting on
    // every navigation away and back (same reason AppIntroContext lives
    // there), while still resetting on an actual page reload.
    const { hasInteracted: hasInteractedWithCourses, markInteracted: markCoursesInteracted } = useContext(EducationCoursesInteractedContext)

    // .course is a plain <div> with no native keyboard support of its own —
    // same fix as projects.tsx's .project: role="button" + tabIndex make it
    // a real Tab stop, this handles the Enter/Space a native <button> would.
    // target === currentTarget guards against a bubbled keydown from some
    // future focusable child; there isn't one today, but costs nothing to
    // guard against.
    const handleCourseKeyDown = (targetCourse: course) => (e: React.KeyboardEvent) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            changeActiveCourse(targetCourse)
            markCoursesInteracted()
        }
    }

    // The description box is always mounted now (see the JSX below) so its
    // height transition has something to animate from/to — a conditionally
    // rendered element has no "previous state" to interpolate, so it would
    // otherwise just pop in/out instantly regardless of any CSS transition.
    // But that means the text itself can't just be activeCourse?.description
    // directly: the moment a course closes, activeCourse goes straight to
    // null, and the text would vanish instantly while the box is still
    // visually shrinking around nothing. displayedCourse lags one step
    // behind on close (keeps showing the last real course while collapsing)
    // but updates immediately on open (new text appears as soon as the box
    // starts growing, not after).
    const [displayedCourse, setDisplayedCourse] = useState<course | null>(null)

    // When switching directly between two already-open courses, the new
    // description slides in over the old one instead of the box
    // collapsing/reopening or the text just snapping. incomingCourse holds
    // the course sliding in (rendered as a second, absolutely positioned
    // layer — see the JSX) while displayedCourse still holds the outgoing
    // one, which stays in normal flow (still driving the box's own height)
    // and slides out under it. slideSettled starts false (so the incoming
    // layer first paints off-screen) and flips true a frame later, which is
    // what actually triggers its CSS transition to slide into place.
    const [incomingCourse, setIncomingCourse] = useState<course | null>(null)
    const [slideSettled, setSlideSettled] = useState(false)
    // Vertical direction — the bottom row (below the description box) slides
    // up, the top row (above it) slides down, regardless of which course was
    // previously open, since the box sits between the two rows and this way
    // the motion always matches which side of it you clicked on.
    const [slideDirection, setSlideDirection] = useState<'up' | 'down'>('up')
    const courseRow = (c: course) => (classes.findIndex((x) => x.code === c.code) < coursesBeforeDescription ? 0 : 1)
    // At the end of a slide, the outgoing element's slide-out class comes off
    // in the same instant its text updates to the new course — since it was
    // sitting off-screen, removing that class would normally itself
    // transition it back to center, now showing the new text, i.e. a second
    // unintended slide-in right after the real one. suppressReset disables
    // that one reset transition (transform snaps back instantly instead of
    // animating) and is cleared shortly after so the element's transition
    // works normally again next time.
    const [suppressReset, setSuppressReset] = useState(false)
    const prevActiveCourseRef = useRef<course | null>(null)
    // Whether a slide's 700ms window is currently running — lets a fast
    // follow-up click detect that it's interrupting one.
    const inFlightRef = useRef(false)
    const pendingTimersRef = useRef<{ endTimer: number; unsuppressTimer: number }>({ endTimer: 0, unsuppressTimer: 0 })

    // Instantly (no animation) settles the outgoing element on finalCourse,
    // reusing the same suppressReset/noTransition trick as a normal
    // end-of-slide reset. Called both at a slide's natural 700ms end AND to
    // flush an in-flight slide that's being interrupted by another course
    // click — without this, an interruption would just redirect the
    // still-animating outgoing element toward a new (possibly opposite)
    // target, visibly "rebounding" it through whatever position it was
    // already mid-flight at, instead of the clean cut this produces.
    const settleImmediately = (finalCourse: course) => {
        clearTimeout(pendingTimersRef.current.endTimer)
        clearTimeout(pendingTimersRef.current.unsuppressTimer)
        setSuppressReset(true)
        setDisplayedCourse(finalCourse)
        setIncomingCourse(null)
        setSlideSettled(false)
        inFlightRef.current = false
        pendingTimersRef.current.unsuppressTimer = window.setTimeout(() => setSuppressReset(false), 20)
    }

    useEffect(() => {
        const prevActiveCourse = prevActiveCourseRef.current
        prevActiveCourseRef.current = activeCourse

        if (!activeCourse) {
            if (inFlightRef.current && prevActiveCourse) {
                settleImmediately(prevActiveCourse)
            } else {
                setIncomingCourse(null)
                setSlideSettled(false)
            }
            return
        }

        if (prevActiveCourse && prevActiveCourse.code !== activeCourse.code) {
            if (inFlightRef.current) {
                settleImmediately(prevActiveCourse)
            }
            setSlideDirection(courseRow(activeCourse) === 1 ? 'up' : 'down')
            setIncomingCourse(activeCourse)
            setSlideSettled(false)
            inFlightRef.current = true
            // Small buffer past SLIDE_MS so the transitions have fully
            // landed before the layers are swapped.
            const endTimer = window.setTimeout(() => settleImmediately(activeCourse), SLIDE_MS + 30)
            pendingTimersRef.current.endTimer = endTimer
            return () => {
                clearTimeout(endTimer)
                clearTimeout(pendingTimersRef.current.unsuppressTimer)
            }
        }

        setDisplayedCourse(activeCourse)
    }, [activeCourse])

    // .courseDescription's open height is measured with JS and applied as an
    // explicit height (see the inline style below), rather than sized via
    // CSS Grid's usual 0fr/1fr content-based track trick. That trick relies
    // on .courseDescriptionInner (the grid item) auto-sizing to its content,
    // but .courseDescriptionInner also needs overflow:hidden of its own (to
    // clip the vertical slide, and to look clean when collapsed) — and a
    // grid item's automatic minimum size collapses to 0 whenever its
    // overflow isn't visible, which was capping the row at ~24px regardless
    // of actual content height. scrollHeight always reports the true content
    // height regardless of the current overflow/clip state, sidestepping
    // that entirely.
    const innerRef = useRef<HTMLDivElement>(null)
    const [measuredHeight, setMeasuredHeight] = useState(0)
    useLayoutEffect(() => {
        if (innerRef.current) {
            setMeasuredHeight(innerRef.current.scrollHeight)
        }
    }, [displayedCourse])

    // Without this, resizing the viewport while a course is open never
    // re-triggers the effect above (it's only keyed on displayedCourse,
    // which doesn't change) — so the same description text reflowing taller
    // at a narrower width left the box stuck at its old, now too-short
    // measured height, with content spilling past its edges.
    useEffect(() => {
        const remeasure = () => {
            if (innerRef.current) {
                setMeasuredHeight(innerRef.current.scrollHeight)
            }
        }
        window.addEventListener('resize', remeasure)
        return () => window.removeEventListener('resize', remeasure)
    }, [])

    // Starts a slide once the incoming layer has mounted (off-screen, via
    // its enterFrom class). Both layers translate by one shared distance so
    // they move in lockstep, and that distance is chosen so the gap between
    // them stays exactly SLIDE_GAP_PX the whole way:
    //   - 'up' (incoming from below): the outgoing block leads, so the
    //     distance is its height + gap.
    //   - 'down' (incoming from above): the incoming block leads, so the
    //     distance is its height + gap.
    // --slide-distance is written straight onto the DOM (not through React
    // state/style) and then layout is flushed, so the incoming layer's
    // starting position is committed with the CORRECT distance before
    // slideSettled flips it. Going through state would let the browser
    // record the start position with a stale value, which is what made the
    // layers overlap or drift apart.
    // The box's target height is re-measured against the incoming course
    // here too, so the box resizes in parallel with the slide.
    const incomingRef = useRef<HTMLDivElement>(null)
    const outgoingRef = useRef<HTMLDivElement>(null)
    useLayoutEffect(() => {
        const inner = innerRef.current
        if (!incomingCourse || !incomingRef.current || !inner) return

        // offsetHeight/scrollHeight ignore transforms, and .courseDescriptionText
        // is a flow-root, so both layers measure their content (margins
        // included) the same way.
        // Measuring flushes the incoming layer's style with whatever
        // --slide-distance was left over from the last slide, so changing it
        // afterwards would itself start a transition (from the stale start to
        // the right one) that then gets retargeted — the two layers would end
        // up on different curves and the gap would drift. Transitions are off
        // for the incoming layer until its real start position is committed.
        const incoming = incomingRef.current
        incoming.style.transition = 'none'
        const incomingHeight = incoming.scrollHeight
        const outgoingHeight = outgoingRef.current?.offsetHeight ?? 0
        const distance = (slideDirection === 'up' ? outgoingHeight : incomingHeight) + SLIDE_GAP_PX
        inner.style.setProperty('--slide-distance', `${distance}px`)
        void inner.offsetHeight
        incoming.style.transition = ''

        const innerStyle = getComputedStyle(inner)
        const innerPadding = parseFloat(innerStyle.paddingTop) + parseFloat(innerStyle.paddingBottom)
        setMeasuredHeight(incomingHeight + innerPadding)
        setSlideSettled(true)
        // An interrupted slide leaves the outgoing layer under noTransition
        // (see settleImmediately); its reset is already flushed above, so
        // re-enable transitions now or it would snap out instead of sliding.
        setSuppressReset(false)
    }, [incomingCourse])

    // Renders one row of course pills — shared between the before- and
    // after-description row groups below, so the actual pill markup/handlers
    // only live in one place.
    const renderRow = (row: course[], key: React.Key) => (
        <div className={styles.row} key={key}>
            {row.map((course) => (
                <div
                    key={course.code}
                    className={`${styles.course} ${!hasInteractedWithCourses && course.code === classes[0].code ? styles.courseRipple : ''}`}
                    onMouseEnter={() => { setHoveredCourseCode(course.code); markCoursesInteracted() }}
                    onMouseLeave={() => setHoveredCourseCode(null)}
                    onFocus={(e) => { if (e.target === e.currentTarget) { setHoveredCourseCode(course.code); markCoursesInteracted() } }}
                    onBlur={(e) => e.target === e.currentTarget && setHoveredCourseCode(null)}
                    onClick={() => { changeActiveCourse(course); markCoursesInteracted() }}
                    onKeyDown={handleCourseKeyDown(course)}
                    role="button"
                    tabIndex={0}
                    aria-expanded={activeCourse === course}
                    aria-label={course.title}
                >
                    <div className={`${styles.courseTitle} ${activeCourse === course ? styles.activeCourse : ''}`}>{hoveredCourseCode === course.code ? course.code : course.title}</div>
                </div>
            ))}
        </div>
    )

    return (
        <div className={styles.page}>
            <TintedVector src="/masks/Blue-Squiggles.svg" color='#61659B' width='100vw' height='100vh' repeat maskSize='75%' className={styles.educationBackground}/>
            <header>
                <h1 className={styles.heading}>Education</h1>
            </header>
            <div className={styles.upperSection}>
                <div className={styles.overview}>
                    <div className={styles.column}>
                        <b style={{textAlign: 'center'}}>Worcester Polytechnic Institute</b>
                        <p style={{textAlign: 'center', fontWeight: 350}}>Aug 2024 &ndash; Dec 2027</p>
                    </div>
                    <div className={styles.column}>
                        <p>B.S. Computer Science</p>
                        <p>Minor in Economics</p>
                    </div>
                </div>
            </div>
            <div className={styles.lowerSection}>
                <h2 className={styles.subHeading}>Relevant Courses</h2>
                <div ref={relevantCoursesRef} className={styles.relevantCourses}>
                    {beforeDescriptionRows.map((row, i) => renderRow(row, i))}
                    <div className={`${styles.courseDescription} ${activeCourse ? styles.courseDescriptionOpen : ''} ${incomingCourse ? styles.courseDescriptionSliding : ''}`} style={{height: activeCourse ? `${measuredHeight}px` : '0px', '--slide-duration': `${SLIDE_MS}ms`} as React.CSSProperties}>
                        <div ref={innerRef} className={styles.courseDescriptionInner}>
                            {/* Slide-out class waits for slideSettled so both layers start moving in the same frame, with the final distance. */}
                            <div ref={outgoingRef} className={`${styles.courseDescriptionText} ${incomingCourse && slideSettled ? (slideDirection === 'up' ? styles.slideOutUp : styles.slideOutDown) : ''} ${suppressReset ? styles.noTransition : ''}`}>{renderCourseContent(displayedCourse)}</div>
                            {incomingCourse && (
                                // Keyed by course code so an interruption (incomingCourse
                                // changing to a different course mid-slide) forces a clean
                                // remount instead of reusing this node — otherwise it would
                                // carry over its previous, still in-flight transform value
                                // and visibly continue animating from the wrong side.
                                <div key={incomingCourse.code} ref={incomingRef} className={`${styles.courseDescriptionText} ${styles.courseDescriptionIncoming} ${slideSettled ? styles.settled : (slideDirection === 'up' ? styles.enterFromBelow : styles.enterFromAbove)}`}>{renderCourseContent(incomingCourse)}</div>
                            )}
                        </div>
                    </div>
                    {afterDescriptionRows.map((row, i) => renderRow(row, i))}
                </div>
            </div>
        </div>
    )
}
