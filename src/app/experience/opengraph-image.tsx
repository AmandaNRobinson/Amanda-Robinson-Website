import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { buildOgImage, ogImageSize, ogImageContentType } from '../og_image'

export const alt = 'Work Experience — Amanda N. Robinson'
export const size = ogImageSize
export const contentType = ogImageContentType

// Matches experience.module.css's .heading, which is set in Idiqlat.
const idiqlat = await readFile(
    join(process.cwd(), 'node_modules/@fontsource/idiqlat/files/idiqlat-latin-400-normal.woff')
)

export default async function Image() {
    return buildOgImage('Work Experience', '#6E9887', '#FFFFFB', {
        name: 'Idiqlat',
        data: idiqlat,
        weight: 400,
    }, {
        // Same pattern as experience.tsx's background TintedVector.
        src: '/masks/Green-Memphis.svg',
        color: '#79A090',
        size: '720px 358px', // 60% of the 1200px card's width, like the page's 60%
    })
}
