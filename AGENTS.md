# Agent guide: `@banulakwin/inertia-page-builder`

## Contract (backend ↔ frontend)

Laravel **`PageService::getPage($pageKey)`** returns:

```ts
Record<string, Record<string, string | null | undefined>>;
```

Each **section slug** (the key in the page definition’s `sections` array, e.g. `home-features-bar`) maps to **field keys** → string values from `page_contents`. Repeaters/groups are stored as **JSON strings**.

Preferred shape: **one field per editable value** (dynamic per section). `parseCmsSection()` returns `fields` (all keys, including empty→`null`). The **section slug is not stored as a field**—it is the object key in `cms` and is passed as the second argument to **`parseCmsSection`**.

Optional **third argument**: the section’s public field map from Laravel (`PageRegistry::publicFieldMetadataBySection($page)[$sectionSlug]`). When provided, the payload includes **`definitions`** (no `default` / `rules`) so the UI can read **`meta`**, **`label`**, **`disk`**, **`path`**, and nested **`fields`** for repeaters. Use **`cmsImageMetaFromDefinition`**, **`cmsNestedSubfield`**, and **`cmsImageMeta`** for common image layout hints.

## Types (portability)

- Use **`CmsSectionPayload`** (and **`CmsPageData`**) from this package for section props and shared props. **Do not** re-export those types under app-specific names (e.g. `PageSection` in `types/ui.ts`); that duplicates the contract and drifts from the package.

## Usage

```ts
import { parseCmsSection, type CmsPageData } from '@banulakwin/inertia-page-builder';

const header = parseCmsSection(cms, 'about-header', cmsDefinitions?.['about-header']);
```

`parseCmsSection` returns `undefined` if the section is missing.

## Adding UI for a new section

1. Define fields under **`app/Cms/Pages/{page}.php`** for that section key and run **`php artisan page:sync`**.
2. Use the **same string** as the section key when calling **`parseCmsSection(cms, 'your-section-slug')`**.
3. Pass the result into your presentational component.

