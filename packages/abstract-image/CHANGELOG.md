# Change Log

All notable changes to this project will be documented in this file. The format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).

## [14.3.2] - 2026-12-04

- Fixed: `createSVG` and `ReactSvg` set a text's baseline as `dominant-baseline` on its `<text>`, which its tspans inherit, instead of `alignment-baseline` on each tspan, which Firefox ignores, so it drew a text growing down sitting on its y instead of hanging below it, and a uniform one above its center. svg-to-pdfkit reads it too.

## [14.3.0] - 2026-11-24

- Added: `createSVG`'s `decimals`, to which it rounds coordinates, sizes and stroke widths, e.g. `33.33` instead of `33.333333333333336` for 2, a sub image's to as many more as it's scaled up; not rounded without.
- Added: `createSVG`'s `namespace`, false to leave out its `xmlns`, e.g. for an svg put inside another.
- Changed: `createSVG` writes its shapes and images as self-closing tags, and a sub image's svg without the `xmlns` of the svg it's in.

## [14.2.1] - 2026-11-22

- Changed: `createSVG` builds its markup about twice as fast, and `ReactSvg` renders each part as one element instead of a component each, and keeps them while its `image` and `imageDataByUrl` are the same, so React skips them when only its callbacks or class change.
- Fixed: `createSVG` and `ReactSvg` embed a large svg image, which overflowed the stack.
- Fixed: `createSVG` no longer puts a `,` between a stroked text's outline and its fill.
- Fixed: `createSVG` draws an `AbstractImage` from `imageDataByUrl` at its size instead of 0 by 0, which hid it, as `ReactSvg` does.
- Fixed: `ReactSvg` keys a text's lines by position, so repeated lines, e.g. two empty ones, no longer warn of duplicate keys.

## [14.2.0] - 2026-11-22

- Added: a `Color`'s `css`, the page's CSS color it is, e.g. a theme's variable `"var(--color-text)"`, which `ReactSvg` draws in place of its argb, its alpha its own, so one drawing follows the page's theme; the other exports draw its argb.

## [14.1.3] - 2026-11-18

- Fixed: Added logic to extract and include layers from an external dxf image. The names of the layers are also renamed to a unique name to avoid collision.

## [14.1.0] - 2026-11-02

- Fixed: a dynamic image's template must return an `<AbstractImage>`, its schema's `root`. `dynamicImage`, `compileDynamicImage` and `renderDynamicImage` fail one that returns another element, a value or nothing, which drew nothing without an error.
- Added: `dynamicImage`'s error has the analysis's issues, as `compileDynamicImage`'s has, and each issue its `range` in the template, its lines and columns counted from 0, like to select it in an editor.
- Changed: depends on jsxpression 0.5, whose stricter analysis and evaluation dynamic images get, like recursion and an attribute value of the wrong type being errors.

## [14.0.3] - 2026-11-01

- Fixed: depends on handlebars 4.7.10 instead of 4.7.8, whose templates could inject JavaScript or pollute prototypes, and fast-xml-parser 5.

## [14.0.0] - 2026-10-28

- Breaking: dynamic images use jsxpression 0.4, whose schemas are JSON Schemas. `dynamicImage` and `compileDynamicImage` take the data's schema as one object's JSON Schema, `Schema["data"]`, instead of a record of `PropertySchema`s, and their elements' attributes, `dynamicImageBaseSchema`, are an object's schema each. `generateDataSchema` returns such a schema.

## [13.3.4] - 2026-10-25

- Added: `createSVG` puts `classNames`' classes on what it draws like `ReactSvg`, `ai-root` on its svg, not a sub image's, and `ai-image` on an embedded picture, and its `className` option, its svg's class besides `ai-root`, e.g. sized to fill its box.

## [13.3.3] - 2026-10-25

- Added: `classNames`, the classes `ReactSvg` puts on what it draws, so a page's CSS styles a drawing without reaching into it: `ai-root` on its svg, `ai-image` on an embedded picture, e.g. inverted in a dark theme, and `ai-part` on an element with an id, e.g. clickable. A sub image's svg is drawn without the root's class and id.
- Added: `ReactSvg`'s `className`, its svg's class besides `ai-root`, e.g. sized to fill its box, and a `Text`'s `className` (`createText`'s last argument), added to its elements' classes, e.g. a chart's axis title.
- Changed: `ReactSvg` draws a text's color and outline as `fill`, `stroke` and `stroke-width` attributes instead of an inline style, so a class can override them, e.g. on hover. It looks the same.

## [13.3.0] - 2026-10-05

- Added: Support for `"avif"` as `BinaryFormat`. AVIF binary images are rendered by the SVG and React SVG exporters.

## [13.2.0] - 2026-09-10

- Internal: activated `typescript/no-unnecessary-condition`. No functional changes.

## [13.1.0] - 2026-09-06

- Internal: activated 39 additional oxlint rules — curly, default-case, eqeqeq, init-declarations, no-alert, no-bitwise, no-case-declarations, no-empty-pattern, no-prototype-builtins, no-restricted-globals, no-restricted-properties, no-shadow, no-throw-literal, no-unused-vars, no-useless-return, node/global-require, one-var, prefer-const, prefer-object-spread, typescript/array-type, typescript/ban-tslint-comment, typescript/dot-notation, typescript/explicit-module-boundary-types, typescript/no-empty-object-type, typescript/no-explicit-any, typescript/no-require-imports, typescript/no-unnecessary-boolean-literal-compare, typescript/no-var-requires, typescript/no-wrapper-object-types, typescript/parameter-properties, typescript/prefer-nullish-coalescing, typescript/prefer-optional-chain, typescript/prefer-readonly, typescript/prefer-reduce-type-parameter, typescript/prefer-string-starts-ends-with, typescript/switch-exhaustiveness-check, typescript/unified-signatures, unicorn/no-array-sort — and upgraded `oxlint-config-divid` to 1.2.0. No functional changes.

## [13.0.59] - 2026-09-05

- Internal: adopt `verbatimModuleSyntax` and stricter compiler/lint settings (no unused locals/params, no bracket-free index-signature access). No functional changes.

## [13.0.0] - 2026-02-23

- Dxf AC1015 2D Exporter that can import external dxf files with the same standard.

## [12.0.0] - 2025-10-30

### Changed

Make esm module for better tree shaking.

## [11.0.2] - 2025-06-02

### Added

- Text outline now also have `id` attribute to improve mouse events.

## [11.0.0] - 2024-11-29

- createReactSvg -> ReactSvg (jsx-syntax), make it React 19 compatible

## [10.0.0] - 2024-11-29

- ~~Switch to ES Modules from CommonJS~~ Libraries should be in commonjs, for now...

## [9.0.0] - 2024-11-28

- Switch from yarn to pnpm.

## [8.3.0] - 2024-10-16

### Added

- Svg and React svg exports uses the svg attribute 'alignment-baseline' to position text verticly.

## [8.2.0] - 2024-07-08

### Added

- Support for dashed lines

## [8.1.0] - 2024-05-22

### Added

- Support for id on text components

## [8.0.0] - 2024-05-19

### Changed

- React 16 -> 18

### Removed

- Rambda

## [v3.4.0](https://github.com/dividab/abstract-visuals/compare/abstract-image@3.3.3...abstract-image@3.4.0)

### Added

- Added support for exporting EPS images with "ISOLatin1Encoding" encoding

### Changed

### Removed

## [v3.3.3](https://github.com/dividab/abstract-visuals/compare/abstract-image@3.3.2...abstract-image@3.3.3) - 2023-05-25

### Added

- Add missing ramda dependency #106

## [v3.3.2](https://github.com/dividab/abstract-visuals/compare/abstract-image@3.0.0...abstract-image@3.3.2) - 2022-06-02

### Added

- Support for URL as source for embedded binary images
- Support for positioning and scaling embedded svg images

### Changed

### Removed

## [v3.1.4](https://github.com/dividab/abstract-visuals/compare/abstract-image@3.1.3...abstract-image@3.1.4) - 2022-01-05

### Added

- Added italic and mediumBold as options for texts

## [v3.0.1](https://github.com/dividab/abstract-visuals/compare/abstract-image@3.0.0...abstract-image@3.0.1) - 2021-01-01

### Added

- Added typing on GrowthDirection for textAnchor on the svg export.

## v3.0.0 - 2021-03-24

- Start of changelog.
