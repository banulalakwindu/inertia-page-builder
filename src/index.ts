/**
 * Page builder: `cms` is section slug → field key → value (strings from DB; repeaters/groups are JSON strings).
 */
export type CmsPageData = Record<
    string,
    Record<string, string | null | undefined>
>;

/** Public field definition (matches `PageRegistry::publicFieldMetadataBySection` shape, recursive). */
export type CmsPublicFieldDefinition = {
    type: string;
    label?: string;
    meta?: Record<string, unknown>;
    disk?: string;
    path?: string;
    fields?: Record<string, CmsPublicFieldDefinition>;
};

export type CmsSectionFieldDefinitions = Record<string, CmsPublicFieldDefinition>;

/** Dynamic section shape consumed by FE; each page can define arbitrary field keys. */
export type CmsSectionPayload = {
    slug: string;
    fields: Record<string, string | null>;
    /** When passed from `PageRegistry::publicFieldMetadataBySection`, per-field layout / storage hints. */
    definitions?: CmsSectionFieldDefinitions;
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
export function parseCmsRepeaterJson(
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
 * Repeater rows shaped as `{ text: string }` (e.g. bullet lists in CMS).
 */
export function cmsRepeaterTextLines(
    raw: string | null | undefined,
): string[] {
    const out: string[] = [];

    for (const row of parseCmsRepeaterJson(raw)) {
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
 * Repeater rows `{ text: string }` where `text` is **public HTML** (Laravel should run
 * `CmsRichContentForPublic` + `StoredRichContentPresenter` before Inertia).
 * Render with Tailwind `prose` and `dangerouslySetInnerHTML`.
 */
export function cmsRepeaterRichHtmlBlocks(
    raw: string | null | undefined,
): string[] {
    return cmsRepeaterTextLines(raw);
}

export type CmsRepeaterLinkItem = {
    label: string;
    url: string;
};

export function cmsRepeaterLinkItems(
    raw: string | null | undefined,
): CmsRepeaterLinkItem[] {
    const out: CmsRepeaterLinkItem[] = [];

    for (const row of parseCmsRepeaterJson(raw)) {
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

export type CmsImageMetaHints = {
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
export function cmsImageMetaFromDefinition(
    def: CmsPublicFieldDefinition | undefined,
): CmsImageMetaHints | undefined {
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
 * Public URL for a CMS image path: `/storage/…` for uploads, `/img/…` for shipped assets, unchanged for absolute URLs.
 */
export function resolveCmsPublicImageUrl(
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
export function cmsImageMeta(
    definitions: CmsSectionFieldDefinitions | undefined,
    fieldKey: string,
): CmsImageMetaHints | undefined {
    return cmsImageMetaFromDefinition(definitions?.[fieldKey]);
}

/** Resolve a sub-field config inside a `repeater` (or `group`) definition. */
export function cmsNestedSubfield(
    parent: CmsPublicFieldDefinition | undefined,
    fieldKey: string,
): CmsPublicFieldDefinition | undefined {
    if (
        parent == null ||
        (parent.type !== 'repeater' && parent.type !== 'group') ||
        parent.fields == null
    ) {
        return undefined;
    }

    return parent.fields[fieldKey];
}

export function parseCmsSection(
    cms: CmsPageData | undefined,
    sectionSlug: string,
    definitions?: CmsSectionFieldDefinitions,
): CmsSectionPayload | undefined {
    const sectionFields = cms?.[sectionSlug];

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

    const payload: CmsSectionPayload = {
        slug: sectionSlug,
        fields,
    };

    if (definitions != null && Object.keys(definitions).length > 0) {
        payload.definitions = definitions;
    }

    return payload;
}
