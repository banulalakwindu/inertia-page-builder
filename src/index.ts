/**
 * Page builder: section slug → field key → value (strings from DB; repeaters/groups are JSON strings).
 * Typically the return value of `PageService::getPage()` passed from Laravel to Inertia.
 */
export type PageBuilderPageData = Record<
    string,
    Record<string, string | null | undefined>
>;

/** Public field definition (matches `PageRegistry::publicFieldMetadataBySection` shape, recursive). */
export type PageBuilderFieldDefinition = {
    type: string;
    label?: string;
    meta?: Record<string, unknown>;
    disk?: string;
    path?: string;
    fields?: Record<string, PageBuilderFieldDefinition>;
};

export type PageBuilderSectionFieldDefinitions = Record<
    string,
    PageBuilderFieldDefinition
>;

/** Dynamic section shape consumed by the frontend; each page can define arbitrary field keys. */
export type PageBuilderSectionPayload = {
    slug: string;
    fields: Record<string, string | null>;
    /** When passed from `PageRegistry::publicFieldMetadataBySection`, per-field layout / storage hints. */
    definitions?: PageBuilderSectionFieldDefinitions;
};

function emptyToNull(value: unknown): string | null {
    if (value == null) {
        return null;
    }

    const s = String(value);

    return s === '' ? null : s;
}

/**
 * Parse a repeater/group field value stored as JSON in `page_contents` (string from Laravel).
 */
export function parsePageRepeaterJson(
    raw: string | null | undefined,
): unknown[] {
    if (raw == null || raw === '') {
        return [];
    }

    try {
        const parsed = JSON.parse(raw) as unknown;

        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

/**
 * Repeater rows shaped as `{ text: string }` (e.g. bullet lists in page builder content).
 */
export function pageRepeaterTextLines(
    raw: string | null | undefined,
): string[] {
    const out: string[] = [];

    for (const row of parsePageRepeaterJson(raw)) {
        if (row !== null && typeof row === 'object' && 'text' in row) {
            const t = (row as { text?: unknown }).text;

            if (typeof t === 'string' && t !== '') {
                out.push(t);
            }
        }
    }

    return out;
}

/**
 * Repeater rows `{ text: string }` where `text` is **public HTML** (Laravel should run your
 * rich-content presenter before Inertia, e.g. `CmsRichContentForPublic` + `StoredRichContentPresenter`).
 * Render with Tailwind `prose` and `dangerouslySetInnerHTML`.
 */
export function pageRepeaterRichHtmlBlocks(
    raw: string | null | undefined,
): string[] {
    return pageRepeaterTextLines(raw);
}

export type PageBuilderRepeaterLinkItem = {
    label: string;
    url: string;
};

export function pageRepeaterLinkItems(
    raw: string | null | undefined,
): PageBuilderRepeaterLinkItem[] {
    const out: PageBuilderRepeaterLinkItem[] = [];

    for (const row of parsePageRepeaterJson(raw)) {
        if (row === null || typeof row !== 'object') {
            continue;
        }

        const labelRaw = (row as { label?: unknown }).label;
        const urlRaw = (row as { url?: unknown }).url;
        const label = typeof labelRaw === 'string' ? labelRaw.trim() : '';
        const url = typeof urlRaw === 'string' ? urlRaw.trim() : '';

        if (label !== '' && url !== '') {
            out.push({ label, url });
        }
    }

    return out;
}

export type PageBuilderImageMetaHints = {
    aspectRatio: string;
    /** Narrower/taller frame on small screens (e.g. `4:3` under a `16:9` desktop hero). */
    aspectRatioMobile?: string;
    crop: boolean;
    width?: number;
    height?: number;
    widthMobile?: number;
    heightMobile?: number;
    /** Pixel max height for viewports &lt; `md` (hero / inline logos). */
    maxHeightMobilePx?: number;
    /** Pixel max height from `md` up. */
    maxHeightDesktopPx?: number;
    minHeightMobilePx?: number;
    minHeightDesktopPx?: number;
    /** Passed to `<img sizes="…">` for responsive loading. */
    sizes?: string;
    /** CSS `object-position` (e.g. `center top`). */
    objectPosition?: string;
};

function metaNumber(m: Record<string, unknown>, key: string): number | undefined {
    const v = m[key];
    if (typeof v === 'number' && Number.isFinite(v)) {
        return v;
    }

    if (typeof v === 'string' && v.trim() !== '') {
        const n = Number(v);
        if (Number.isFinite(n)) {
            return n;
        }
    }

    return undefined;
}

function metaString(m: Record<string, unknown>, key: string): string | undefined {
    const v = m[key];
    return typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;
}

/**
 * Normalized image hints from a public field definition's `meta` (for layout / `<img>` styling).
 * Supports snake_case keys from PHP (`aspect_ratio_mobile`, `max_height_mobile`, …).
 */
export function pageImageMetaFromDefinition(
    def: PageBuilderFieldDefinition | undefined,
): PageBuilderImageMetaHints | undefined {
    if (def == null || def.type !== 'image') {
        return undefined;
    }

    const meta = def.meta;
    if (meta == null || typeof meta !== 'object') {
        return { aspectRatio: '1:1', crop: true };
    }

    const m = meta as Record<string, unknown>;
    const ar =
        typeof m.aspect_ratio === 'string' && m.aspect_ratio !== ''
            ? m.aspect_ratio
            : '1:1';
    const crop = m.crop !== false;

    return {
        aspectRatio: ar,
        aspectRatioMobile: metaString(m, 'aspect_ratio_mobile'),
        crop,
        width: metaNumber(m, 'width'),
        height: metaNumber(m, 'height'),
        widthMobile: metaNumber(m, 'width_mobile'),
        heightMobile: metaNumber(m, 'height_mobile'),
        maxHeightMobilePx: metaNumber(m, 'max_height_mobile'),
        maxHeightDesktopPx: metaNumber(m, 'max_height_desktop'),
        minHeightMobilePx: metaNumber(m, 'min_height_mobile'),
        minHeightDesktopPx: metaNumber(m, 'min_height_desktop'),
        sizes: metaString(m, 'sizes'),
        objectPosition: metaString(m, 'object_position'),
    };
}

/**
 * Public URL for a page-builder image path: `/storage/…` for uploads, `/img/…` for shipped assets, unchanged for absolute URLs.
 */
export function resolvePagePublicImageUrl(
    raw: string | null | undefined,
): string | null {
    if (raw == null || raw === '') {
        return null;
    }

    if (raw.startsWith('http')) {
        return raw;
    }

    const trimmed = raw.replace(/^\/+/, '');
    if (
        trimmed.startsWith('img/') ||
        trimmed.startsWith('assets/') ||
        trimmed.startsWith('images/')
    ) {
        return `/${trimmed}`;
    }

    return `/storage/${trimmed}`;
}

/**
 * Look up image meta for a top-level field key under section definitions.
 */
export function pageImageMeta(
    definitions: PageBuilderSectionFieldDefinitions | undefined,
    fieldKey: string,
): PageBuilderImageMetaHints | undefined {
    return pageImageMetaFromDefinition(definitions?.[fieldKey]);
}

/** Resolve a sub-field config inside a `repeater` (or `group`) definition. */
export function pageNestedSubfield(
    parent: PageBuilderFieldDefinition | undefined,
    fieldKey: string,
): PageBuilderFieldDefinition | undefined {
    if (
        parent == null ||
        (parent.type !== 'repeater' && parent.type !== 'group') ||
        parent.fields == null
    ) {
        return undefined;
    }

    return parent.fields[fieldKey];
}

export function parsePageSection(
    page: PageBuilderPageData | undefined,
    sectionSlug: string,
    definitions?: PageBuilderSectionFieldDefinitions,
): PageBuilderSectionPayload | undefined {
    const sectionFields = page?.[sectionSlug];

    if (!sectionFields || typeof sectionFields !== 'object') {
        return undefined;
    }

    const keys = Object.keys(sectionFields);
    if (keys.length === 0) {
        return undefined;
    }

    const fields: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(sectionFields)) {
        fields[k] = emptyToNull(v);
    }

    const payload: PageBuilderSectionPayload = {
        slug: sectionSlug,
        fields,
    };

    if (definitions != null && Object.keys(definitions).length > 0) {
        payload.definitions = definitions;
    }

    return payload;
}
