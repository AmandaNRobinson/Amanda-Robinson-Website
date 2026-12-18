'use client'

import { useSyncExternalStore } from 'react'

// Matches the site's one existing responsive breakpoint (the plain CSS media
// queries throughout styles/*.module.css). Kept as a JS constant for pages
// that need to make an actual render decision on it (row sizes, mounting
// iframe previews), not just a visual one, so it can't be CSS alone. If that
// breakpoint ever changes, this needs updating to match.
export const MOBILE_BREAKPOINT_PX = 700

const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT_PX}px)`

function subscribe(onChange: () => void) {
    const mql = window.matchMedia(MOBILE_QUERY)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
}

const getSnapshot = () => window.matchMedia(MOBILE_QUERY).matches

// There's no viewport during server rendering, so the server (and the
// hydration pass) assume desktop. React then switches to the real value
// straight after hydrating, without a hydration mismatch.
const getServerSnapshot = () => false

// useSyncExternalStore rather than useState + useEffect: reading the media
// query by calling setState inside an effect forced an extra render on every
// mount (and tripped react-hooks/set-state-in-effect).
export function useIsMobile() {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
