// Pure viewport maths for the roadmap canvas. Screen position = flow position * zoom + (x, y).

export interface Viewport {
    x: number;
    y: number;
    zoom: number;
}

export type PanDirection = 'up' | 'down' | 'left' | 'right';

/** Screen pixels moved per press of a pan button or arrow key. */
export const PAN_STEP = 160;

/** Moves the view in the given direction: "up" shows what is above, so the content moves down. */
export function panViewport(vp: Viewport, dir: PanDirection, step = PAN_STEP): Viewport {
    switch (dir) {
        case 'up':
            return { ...vp, y: vp.y + step };
        case 'down':
            return { ...vp, y: vp.y - step };
        case 'left':
            return { ...vp, x: vp.x + step };
        case 'right':
            return { ...vp, x: vp.x - step };
    }
}

interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** True when the whole rectangle (flow coordinates) is on screen, `margin` px in from every edge. */
export function isRectInView(rect: Rect, vp: Viewport, size: { width: number; height: number }, margin = 16): boolean {
    const left = rect.x * vp.zoom + vp.x;
    const top = rect.y * vp.zoom + vp.y;
    const right = left + rect.width * vp.zoom;
    const bottom = top + rect.height * vp.zoom;
    return left >= margin && top >= margin && right <= size.width - margin && bottom <= size.height - margin;
}

/** The viewport that centres the rectangle at the current zoom. */
export function centerRect(rect: Rect, vp: Viewport, size: { width: number; height: number }): Viewport {
    return {
        zoom: vp.zoom,
        x: size.width / 2 - (rect.x + rect.width / 2) * vp.zoom,
        y: size.height / 2 - (rect.y + rect.height / 2) * vp.zoom,
    };
}

/** After a re-layout moved a box from `before` to `after`, shifts the view so the box stays where the eye left it. */
export function holdAnchor(
    vp: Viewport,
    before: { x: number; y: number },
    after: { x: number; y: number },
): Viewport {
    return { ...vp, x: vp.x - (after.x - before.x) * vp.zoom, y: vp.y - (after.y - before.y) * vp.zoom };
}

/** Smallest zoom at which the 14 px box titles stay comfortable to read. */
export const LEGIBLE_ZOOM = 0.85;

export function boundsOf(rects: readonly Rect[]): Rect {
    if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
    const left = Math.min(...rects.map(r => r.x));
    const top = Math.min(...rects.map(r => r.y));
    const right = Math.max(...rects.map(r => r.x + r.width));
    const bottom = Math.max(...rects.map(r => r.y + r.height));
    return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * First view of the map: the whole tree when it fits at a readable zoom, otherwise a readable zoom with the root
 * at the left edge and vertically centred, so the user starts at the root instead of in the middle of a big tree.
 */
export function initialViewport(
    bounds: Rect,
    root: Rect,
    size: { width: number; height: number },
    pad = 24,
): Viewport {
    const fit = Math.min((size.width - pad * 2) / bounds.width, (size.height - pad * 2) / bounds.height);
    if (Number.isFinite(fit) && fit >= LEGIBLE_ZOOM) {
        return centerRect(bounds, { x: 0, y: 0, zoom: Math.min(fit, 1) }, size);
    }
    return {
        zoom: LEGIBLE_ZOOM,
        x: pad - root.x * LEGIBLE_ZOOM,
        y: size.height / 2 - (root.y + root.height / 2) * LEGIBLE_ZOOM,
    };
}
