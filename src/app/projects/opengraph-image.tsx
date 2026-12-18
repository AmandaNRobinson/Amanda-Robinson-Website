import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { buildOgImage, ogImageSize, ogImageContentType } from '../og_image'

export const alt = 'Projects — Amanda N. Robinson'
export const size = ogImageSize
export const contentType = ogImageContentType

// Matches projects.module.css's .heading, which is set in New Amsterdam.
const newAmsterdam = await readFile(
    join(process.cwd(), 'node_modules/@fontsource/new-amsterdam/files/new-amsterdam-latin-400-normal.woff')
)

export default async function Image() {
    return buildOgImage('Projects', '#FDC5C4', '#5B5F97', {
        name: 'New Amsterdam',
        data: newAmsterdam,
        weight: 400,
    }, {
        // Same pattern as projects.tsx's background TintedVector.
        src: '/masks/Red-Squiggles.svg',
        color: '#FDBCBB',
        size: '960px 480px', // 80% of the 1200px card's width, like the page's 80%
    })
}
