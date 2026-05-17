# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-05-18

### Added

- Initial release
- `CmsPageData` type for raw CMS data shape
- `CmsPublicFieldDefinition` type for recursive field definitions
- `CmsSectionFieldDefinitions` type
- `CmsSectionPayload` type for parsed section shape
- `CmsImageMetaHints` type for image layout hints
- `CmsRepeaterLinkItem` type for link items
- `parseCmsRepeaterJson()` - parses JSON strings from `page_contents`
- `cmsRepeaterTextLines()` - extracts `{ text: string }` rows from repeater JSON
- `cmsRepeaterRichHtmlBlocks()` - extracts HTML blocks for `dangerouslySetInnerHTML`
- `cmsRepeaterLinkItems()` - extracts `{ label, url }` items from repeater JSON
- `cmsImageMetaFromDefinition()` - extracts image meta hints from field definitions
- `resolveCmsPublicImageUrl()` - normalizes CMS image paths to public URLs
- `cmsImageMeta()` - convenience wrapper for image meta by field key
- `cmsNestedSubfield()` - resolves sub-fields inside repeater/group definitions
- `parseCmsSection()` - main entry point for parsing CMS sections
