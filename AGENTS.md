# Agent guide: `@banulakwin/inertia-page-builder`

## Contract (backend ↔ frontend)

Laravel **`PageService::getPage($pageKey)`** returns:

```ts
Record<string, Record<string, string | null | undefined>>;
```

Use the package type **`PageBuilderPageData`** for that shape in TypeScript.

Each **section slug** (the key in the page definition’s `sections` array, e.g. `home-features-bar`) maps to **field keys** → string values from `page_contents`. Repeaters/groups are stored as **JSON strings**.

Preferred shape: **one field per editable value** (dynamic per section). `parsePageSection()` returns `fields` (all keys, including empty→`null`). The **section slug is not stored as a field**—it is the object key on the page data and is passed as the second argument to **`parsePageSection`**.

Optional **third argument**: the section’s public field map from Laravel (`PageRegistry::publicFieldMetadataBySection($page)[$sectionSlug]`). When provided, the payload includes **`definitions`** (no `default` / `rules`) so the UI can read **`meta`**, **`label`**, **`disk`**, **`path`**, and nested **`fields`** for repeaters. Use **`pageImageMetaFromDefinition`**, **`pageNestedSubfield`**, and **`pageImageMeta`** for common image layout hints.

## Types (portability)

- Use **`PageBuilderSectionPayload`** (and **`PageBuilderPageData`**) from this package for section props and shared props. **Do not** re-export those types under app-specific names; that duplicates the contract and drifts from the package.

## Usage

```ts
import {
    parsePageSection,
    type PageBuilderPageData,
} from '@banulakwin/inertia-page-builder';

const header = parsePageSection(
    page,
    'about-header',
    pageDefinitions?.['about-header'],
);
```

`parsePageSection` returns `undefined` if the section is missing.

## Adding UI for a new section

1. Define fields under **`app/Cms/Pages/{page}.php`** for that section key and run **`php artisan page:sync`**.
2. Use the **same string** as the section key when calling **`parsePageSection(page, 'your-section-slug')`**.
3. Pass the result into your presentational component.
