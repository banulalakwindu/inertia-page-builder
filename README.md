# @banulakwin/inertia-page-builder

Types and **`parseCmsSection`** helpers for Laravel **banulakwin/laravel-page-builder** + Inertia.js dynamic section fields.

## Installation

```bash
npm install @banulakwin/inertia-page-builder
```

```bash
pnpm add @banulakwin/inertia-page-builder
```

```bash
yarn add @banulakwin/inertia-page-builder
```

## Peer Dependencies

- `react` ^18.0.0 || ^19.0.0
- `@inertiajs/react` ^1.0.0 || ^2.0.0

## Quick Start

```ts
import { parseCmsSection, type CmsPageData } from '@banulakwin/inertia-page-builder';

// cms data from Laravel PageService::getPage()
const cms: CmsPageData = page.cms;

// Parse a section
const header = parseCmsSection(cms, 'about-header');

// With field definitions (optional third argument)
const headerWithDefs = parseCmsSection(cms, 'about-header', cmsDefinitions?.['about-header']);
```

## API Reference

### Types

#### `CmsPageData`

The raw CMS data shape returned by `PageService::getPage()`.

```ts
type CmsPageData = Record<string, Record<string, string | null | undefined>>;
```

#### `CmsSectionPayload`

The parsed section shape consumed by the frontend.

```ts
type CmsSectionPayload = {
    slug: string;
    fields: Record<string, string | null>;
    definitions?: CmsSectionFieldDefinitions;
};
```

#### `CmsPublicFieldDefinition`

Recursive type for field definitions with `type`, `label`, `meta`, `disk`, `path`, `fields`.

#### `CmsImageMetaHints`

Image layout hints including `aspectRatio`, `crop`, `width`, `height`, mobile variants, `sizes`, `objectPosition`, etc.

#### `CmsRepeaterLinkItem`

```ts
type CmsRepeaterLinkItem = {
    label: string;
    url: string;
};
```

### Functions

#### `parseCmsSection(cms, sectionSlug, definitions?)`

Main entry point - parses a CMS section into `CmsSectionPayload`. Returns `undefined` if the section is missing.

```ts
const section = parseCmsSection(cms, 'home-features-bar', definitions?.['home-features-bar']);
```

#### `parseCmsRepeaterJson(raw)`

Parses JSON string from `page_contents` into `unknown[]`.

#### `cmsRepeaterTextLines(raw)`

Extracts `{ text: string }` rows from repeater JSON.

#### `cmsRepeaterRichHtmlBlocks(raw)`

Extracts HTML blocks for rendering with `dangerouslySetInnerHTML`.

#### `cmsRepeaterLinkItems(raw)`

Extracts `{ label, url }` items from repeater JSON.

#### `cmsImageMetaFromDefinition(def)`

Extracts image meta hints from a field definition.

#### `resolveCmsPublicImageUrl(raw)`

Normalizes CMS image paths to public URLs (`/storage/...`, `/img/...`, or absolute URLs).

#### `cmsImageMeta(definitions, fieldKey)`

Convenience wrapper to look up image meta by field key.

#### `cmsNestedSubfield(parent, fieldKey)`

Resolves a sub-field inside a `repeater` or `group` definition.

## Build

```bash
npm run build
```

## License

MIT

## See Also

- [AGENTS.md](./AGENTS.md) - CMS payload contract and AI agent guide
- [CHANGELOG.md](./CHANGELOG.md) - Release history
