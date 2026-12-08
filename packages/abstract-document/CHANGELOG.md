# Change Log

All notable changes to this project will be documented in this file. The format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).

## [20.5.17] - 2026-12-08

- Fixed: the DOCX exporter works in the browser for a document with images. It made their data with Node's `Buffer`, so `exportToHTML5Blob` failed with `Buffer is not defined` where there's no polyfill for it. It now embeds the image's bytes as they are and encodes an SVG with `TextEncoder`.

## [20.5.14] - 2026-11-26

- Added: a `borderRadius` on table cell styles that rounds the corners of the cell's background in the PDF exporter, e.g. `borderRadius="6"` or per corner `borderRadius="6 6 0 0"` (top left, top right, bottom right, bottom left, or 1-3 values as in CSS). A radius is capped at half the cell's shorter side. Borders stay straight, and the DOCX exporter ignores it since Word can't round cell shading.

## [20.5.13] - 2026-11-25

- Added: a `restartPageNumbering` option on `abstractDocsXml`'s template inputs, which restarts the page numbering at the first section of that input's document, e.g. at each unit's first report in a document of several units' reports, without a section of its own and its empty page.

## [20.5.11] - 2026-11-24

- Added: a new `restartPageNumbering` attribute on the section element to make it possible to reset the page number to 1 when encountered.

## [20.5.10] - 2026-11-23

- Fixed: the PDF exporter aligns a line that ends in a line break, e.g. a `\n` in a text, by its text. It was measured with the line break as wide as an "A", so right aligned it ended that far before the edge and centered half as far to the left, and spaces before the break moved it further.
- Fixed: a centered line is centered without the space it wrapped at, as right aligned and justified lines already were.
- Fixed: the PDF exporter places right aligned and centered text between its paragraph's side margins. The left margin was left out and the right one taken off twice, so e.g. with a right margin of 20 right aligned text ended 40 from the edge.
- Fixed: the PDF exporter fills the row with a justified line that ends in a line break. The space was spread over a gap too many, as if after the line break, so the line ended short of the edge.

## [20.5.8] - 2026-11-20

- Changed: depends on pdfkit 0.21 instead of 0.20, and on linebreak 2 instead of 1, the version pdfkit wraps text with, so the rows the PDF exporter lays out break where pdfkit's do.
- Changed: an embedded font that sets `USE_TYPO_METRICS` in its OS/2 table is laid out by its typo ascender, descender and line gap instead of its `hhea` metrics (fontkit 3, pdfkit 0.21), as Word and browsers lay it out. Its text can sit higher in its line, and where the typo metrics add up to less, its lines are closer together.
- Fixed: underlines, strikethroughs and links of text with a `baseline` other than `top` are drawn at the text instead of one ascent below it (pdfkit 0.21).
- Fixed: internal links (`HyperLink` with a `#` target) work in Chrome and other PDFium based readers, which couldn't find some of their targets (pdfkit 0.21).
- Fixed: the default Helvetica fonts work when the PDF exporter is bundled into a file for Node, where pdfkit couldn't find them (`Cannot find module '#standard-fonts/Helvetica'`).

## [20.5.6] - 2026-11-13

- Fixed: an `ImageParagraph`, `ImageRow` or `ImageCell` `width` or `height` that isn't a finite number, e.g. `width="inf"`, fills the available size again, as before 20.5.5. 20.5.5 made it 0, which sizes the image from the other attribute and the image's proportions, so e.g. a wide drawing with `width="inf" height="380"` ran off the page instead of being scaled down to the page width, and `horizontalAlignment="Center"` no longer centered the image across the page.

## [20.5.5] - 2026-11-13

- Fixed: the XML row shortcuts `TextRow`, `HyperLinkRow` and `ImageRow` pass `columnSpan` and `rowSpan` to their cell as numbers. docx 9.15 rejects strings, so e.g. `<TextRow columnSpan="2" text="x"/>` threw `Invalid value '2' specified. Must be an integer.` The XML schema now declares both attributes `xs:integer`.
- Fixed: the DOCX exporter writes a table's grid from its `columnWidths` instead of placeholder widths.
- Fixed: `differentFirstPage="1"` on a `header` or `footer` works like `"true"`, as `xs:boolean` allows.
- Fixed: an image `width` or `height` that isn't a number becomes 0, like other numeric attributes, instead of `NaN`.
- Changed: depends on docx 9.15.3 instead of 9.7.1.

## [20.5.4] - 2026-11-12

- Fixed: the PDF exporter measures a word wider than its row about a row of it at a time. Splitting the word measured all the rest of it for each row, and so did pdfkit's wrapping of it, whose height the exporter replaces with the height of the rows it draws, so a long word without a break was slow, e.g. a report with missing texts, each written as its key with the values of all the unit's properties, took minutes. The words are split as before.
- Fixed: the PDF exporter measures a table split between pages once. For each page the table continued on it measured all the rest of the table again, so the time grew with the rows times the pages, e.g. a table of 200 rows over 29 pages took 0.9 seconds to split and now takes 0.01. Only the rows' heights are worked out again for each part, as the row spans it cuts change them. The parts of a table with side margins and an auto width column were also measured narrower than they're drawn, the margins taken off the width a second time, so text that wrapped there made the pages after the first get fewer rows than fit them, e.g. half when each row's text wrapped to two lines.

## [20.5.3] - 2026-11-11

- Fixed: the DOCX exporter takes the colors the PDF exporter takes. CSS color names, e.g. `black` or `white`, and 3 digit hex, e.g. `#abc`, are written as 6 digit hex, and other colors are left out, as the PDF exporter leaves them out. Since 19.2.0, which updated docx to 9, such a color made docx throw `Invalid hex value 'black'. Expected 6 digit hex value`, so `exportToStream` emitted an error instead of writing the document.

## [20.5.2] - 2026-11-11

- Fixed: `Markdown` leaves out the nodes it has no element for that have no children, e.g. html like `<br>`, inline code, a thematic break (`---`) or an image, as before 20.2.0. Since 20.2.0 such a node threw `Cannot read properties of undefined (reading 'forEach')`, so the whole document failed.

## [20.5.1] - 2026-11-11

- Fixed: the PDF exporter reads each font file once per font name instead of again every time the text switches to a style that shares its file with another style, e.g. a font with the same file for normal, bold and italic, or a light or medium style falling back to the normal file. pdfkit doesn't cache a font under its name when it equals a font it already has open, and the exporter measures and draws with several pdfkit documents, so such a report read the font hundreds of times, e.g. a 6 page report with Ubuntu Sans in all its styles took 3 seconds instead of 0.2.

## [20.5.0] - 2026-11-11

- Added: `TextStyle`'s `wordBreak`, which overrides the paragraph's `wordBreak` for the text, e.g. a unit in a run of its own that should overflow its table cell rather than be split. Named and nested text styles pass it on like the other text style properties, and the XML schema has the attribute.
- Changed: the PDF exporter's default `wordBreak`, `"Anywhere"`, splits a word wider than its row where Unicode line breaking (UAX #14) allows, e.g. after `/` or `-`, then after any `/` (UAX #14 has no break between `/` and a digit, e.g. in `64559050/64559051`), and only when nothing else fits between characters, as browsers do with `overflow-wrap: anywhere`. A word split between characters starts on a row of its own instead of filling the rest of the row before it. Before, the word was split between characters only, e.g. `Function/Description/(Area)` became `Function/Description/(Ar` and `ea)` instead of `Function/`, `Description/` and `(Area)`.
- Fixed: in the PDF exporter, a word wider than its row with `wordBreak` `"Whitespace"` is one line high, and what comes after the paragraph is placed below it. The word and the paragraph were measured as pdfkit wraps the word, so the row was as high as the lines pdfkit would split the word into, though the word is drawn unsplit on one line, e.g. a table row with `Authorisation` in a narrow cell was two lines high.

## [20.4.0] - 2026-11-11

- Added: `ParagraphStyle`'s `wordBreak`, where the PDF exporter may break a row wider than the paragraph. `"Anywhere"`, the default, splits a word wider than the row between its characters, as since 19.1.0. `"Whitespace"` breaks only between words, as before 19.1.0, so such a word overflows the row, e.g. `(mm)` in a narrow table cell stays on one line. A named style's `wordBreak` applies to the paragraphs using it, and the XML schema has the attribute.
- Fixed: in the PDF exporter, the rows of a word split because it is wider than its row are one line high each, and what comes after the paragraph is placed below them. Since 19.1.0 the parts shared the height pdfkit measured for the unsplit word, which has fewer lines when the word continues a row or the text has a `lineGap`, so they overlapped each other and what came after, e.g. the next table row.

## [20.3.18] - 2026-11-10

- Fixed: the PDF exporter measures the header and footer with `headerMargins` and `footerMargins` again, as before 18.1.0, instead of `contentMargins`. When they differed, what depends on the available width (End or Center alignment, `Infinity` table columns, wrapping) was laid out for the content width but drawn from the header or footer margin, e.g. right aligned footer text ended too far left.
- Fixed: depends on handlebars 4.7.10 instead of 4.7.8, whose templates could inject JavaScript or pollute prototypes, and fast-xml-parser 5.
- Fixed: the DOCX exporter no longer imports Node's `stream`. `exportToStream` writes the document to the given stream with `end`, so bundlers that keep unused code, like vite's bundled dev mode, no longer fail on the missing `Readable` in the browser.

## [20.3.3] - 2026-10-07

- Fixed: in the PDF exporter, an empty `fontFamily` (e.g. `fontFamily=""` in an XML template) falls back to Helvetica again, as it did before 20.1.0. Since 20.1.0 it produced font names like `-Bold`, which pdfkit tried to read as a file (`Cannot read '-Bold': file paths are not supported outside of Node`).

## [20.3.2] - 2026-10-07

- Fixed: the PDF exporter no longer prints wrong characters when the font lacks a character. Narrow no-break space (U+202F) and figure space (U+2007) fall back to a no-break space or a space, thin space (U+2009) to a space, and minus sign (U+2212) and non-breaking hyphen (U+2011) to a hyphen-minus. The fallback only applies when the font lacks the original. Before, built-in fonts (Helvetica, Times, Courier) printed `1 /234` for 1 234 grouped with U+202F and `"12` for −12 written with U+2212, and embedded fonts drew their missing-character glyph.
- Fixed: in the PDF exporter, hyperlinks are now drawn with their text style's `transform` (uppercase/lowercase), as they were already measured, and lines of text runs with a `transform` are now aligned using the transformed width.

## [20.3.0] - 2026-10-05

- Added: Support for AVIF images (`"avif"` binary format or `data:image/avif;base64,` urls). The PDF and DOCX exporters transcode them to PNG using `@jsquash/avif` and `@jsquash/png` (wasm, loaded only when a document contains AVIF).
- Changed: `exportToStream` in the PDF exporter now builds the document asynchronously, so errors are emitted as `error` events on the stream instead of being thrown.

## [20.2.1] - 2026-09-14

- Fixed: a `<Table>` XML template element without a `columnWidths` attribute no longer crashes PDF export (`Cannot read properties of undefined (reading 'filter')`); it now renders with zero fixed-width columns instead.
- Fixed: `<TextRun>`/`<TextRow>`/`<TextCell>`/`<TextParagraph>`/`<Markdown>` XML template elements without a `text` attribute no longer crash (`.replaceAll`/iteration on `undefined`); the text now defaults to an empty string.
- Fixed: `<TextField>` with a missing or invalid `fieldType` attribute now throws a clear error at document-build time instead of silently producing wrong layout measurements.

## [20.2.0] - 2026-09-10

- Changed: an XML template attribute written without a value (e.g. `<TextRun bold>` instead of `bold="true"`) no longer sets it — this was an undocumented side effect of a handlebars-xml parsing quirk (see its changelog); always give attribute values explicitly, which was already the only supported form.
- Fixed: numeric template attributes (`width`, `fontSize`, `rowSpan`, etc.) now reject `Infinity`/`-Infinity` in addition to non-numeric text, falling back to `0` instead of letting a non-finite number reach layout code.
- Internal: activated `typescript/no-unnecessary-condition`. No other functional changes.

## [20.1.0] - 2026-09-06

- Internal: activated 39 additional oxlint rules — curly, default-case, eqeqeq, init-declarations, no-alert, no-bitwise, no-case-declarations, no-empty-pattern, no-prototype-builtins, no-restricted-globals, no-restricted-properties, no-shadow, no-throw-literal, no-unused-vars, no-useless-return, node/global-require, one-var, prefer-const, prefer-object-spread, typescript/array-type, typescript/ban-tslint-comment, typescript/dot-notation, typescript/explicit-module-boundary-types, typescript/no-empty-object-type, typescript/no-explicit-any, typescript/no-require-imports, typescript/no-unnecessary-boolean-literal-compare, typescript/no-var-requires, typescript/no-wrapper-object-types, typescript/parameter-properties, typescript/prefer-nullish-coalescing, typescript/prefer-optional-chain, typescript/prefer-readonly, typescript/prefer-reduce-type-parameter, typescript/prefer-string-starts-ends-with, typescript/switch-exhaustiveness-check, typescript/unified-signatures, unicorn/no-array-sort — and upgraded `oxlint-config-divid` to 1.2.0. No functional changes.

## [20.0.2] - 2026-09-05

- Internal: adopt `verbatimModuleSyntax` and stricter compiler/lint settings (no unused locals/params, no bracket-free index-signature access). No functional changes.

## [20.0.0] - 2026-09-04

- BREAKING: `AbstractDocPdf.exportToHTML5Blob`, `exportToBytes` and `exportToStream` no longer take a `PDFDocument` class as their first argument. abstract-document now imports pdfkit itself, relying on pdfkit 0.20's conditional exports to resolve the right build for Node or the browser automatically.
- Added `./pdf` and `./docx` subpath exports (alongside the existing `./xml`) so bundlers can code-split each exporter's dependencies independently.

## [19.3.0] - 2026-09-04

- Bumb pdfkit to 0.20.2. Manually add previously bundled Helvetica. Use new toBlob and toBytes functions.

## [19.2.1] - 2026-08-13

- Add fixed table layout in an attempt to match DOCX tables with PDF table layout.

## [19.2.0] - 2026-08-12

- Various updates and fixes to the docx renderer including:
  - Update docx from 6.0.3 to 9.7.1 and update tests
  - Update image scaling and add support for SVG images
  - Use front headers and footers
  - Include header rows in tables
  - Fix cell width bug by normalizing cell widths to pixels
  - Calculate cell width together with column span
  - Add a border size ratio to convert border sizes from AbstractDocument to DOCX sizes

## [19.1.0] - 2026-05-27

- Added logic for splitting really long words that stretch longer than available width of a page or cell, etc.
- Made font style collecting handle simple style tags.
- Changed so that attributes in the xml parser doesn't convert the values to numbers.

## [19.0.0] - 2026-05-23

- Abstract doc xml split into separete export to enable simple code splitting with rolldown.

## [18.1.0] - 2026-01-16

- The alignments of a single TextField inside a Paragraph now work.
- Multiple styles can now have the name 'Default' if they have different style types.
- Added new style attributes to override a certain side (these should mirror the normal ones that encapsulates all sides). This can be used if a an override of a single side is desired, leaving the rest to the inherited style.
  - borderTop
  - borderBottom
  - borderLeft
  - borderRight
  - borderColorTop
  - borderColorBottom
  - borderColorLeft
  - borderColorRight
  - marginTop
  - marginBottom
  - marginLeft
  - marginRight
  - paddingTop
  - paddingBottom
  - paddingLeft
  - paddingRight

## [18.0.2] - 2025.12.16

- Disabled the default text style for paragraps because it was overriding the default text style.
- Fixed overrides for the borders, borderColors, padding attributes in table cell styles.

## [18.0.0] - 2025-11-24

- AbstractDocument Fixed super/subscripts being flipped.

## [17.1.0] - 2025-11-24

- AbstractDocument Added support for page column layout.

## [17.0.4] - 2025-11-12

- AbstractDocument Bugfix non-string text in TextRun, memoize widthOfString() and heightOfString()

## [17.0.2] - 2025-11-10

- AbstractDocument Pdf handle texts with newlines

## [17.0.1] - 2025-10-30

- AbstractDocument XML import fix

## [17.0.0] - 2025-10-30

- Make esm module for better tree shaking. Split AbstractDocExporters into AbstractDocPdf and AbstractDocDocx to make it possible to tree shake heave deps.

## [16.1.0] - 2025-09-23

- TextStyle does not have alignment anymore
- The Paragraph can now correctly align multiple atom texts that span across the available width

## [16.0.0] - 2025-08-29

- Added just in time record imageDataByUrl for exporters. Removed base64 encoding in favour of Buffer when mapping image data into pdfkit.

## [15.2.0] - 2025-08-21

- Added helper functions for Handlebars

## [15.1.0] - 2025-08-14

- Added characterSpacing

## [15.0.12] - 2025-04-29

- Handlebars fixes
- Handlebars helpers

## [15.0.0] - 2025-04-29

- Replaced Mustache with Handlebars

## [14.0.1] - 2025-03-27

- Changed Markdown.create so it always returns a Group since downstream functions assume no arrays.
- Added default format for unordered lists

## [14.0.0] - 2024-11-29

- ~~Switch to ES Modules from CommonJS~~ Libraries should be in commonjs, for now...

## [13.0.0] - 2024-11-28

- Switch from yarn to pnpm.

## [12.0.0] - 2024-11-27

- AD xml fixes.

## [11.2.0] - 2024-07-08

### Added

- Support abstract images with dashed lines in the PDF exporter

## [11.0.0] - 2024-05-19

### Changed

- pdfkit 0.12.x -> 0.15.0

## [10.0.0] - 2024-04-05

### Added

### Changed

- React 16 -> 18

### Removed

- Rambda

## [6.17.0](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.15.0...abstract-document@6.17.0)

### Added

- Added added `fontWeight` to TextStyle as an alternative to specify font weight. This will override the flags `light`, `normal`, `bold`, `mediumBold` and `extraBold`.
- Added the additional font weights `light` and `extraBold` to TextSyle

### Changed

- Fixed bug where descendant text styles didn't override font weight correctly

### Removed

## [6.15.0](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.10.4...abstract-document@6.15.0) - 2024-02-09

### Added

- Added support for explicit line breaks inside paragraphs
- Custom XML elements
- Exported ImageResources type
- Added an XML validator using Mustache
- Added export options for creating PDFs, allows setting a compression flag for smaller file size

### Changed

### Removed

## [6.10.4](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.9.6...abstract-document@6.10.4) - 2023-04-25

### Added

- Abstract doc xml

### Changed

### Removed

## [v.6.9.6](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.9.5...abstract-document@6.9.6) - 2023-04-13

### Added

### Changed

- Improve table layout measurement for long cells combined with row spans

### Removed

## [v.6.9.5](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.9.4...abstract-document@6.9.5) - 2023-04-13

### Added

### Changed

- Improve table layout measurement for long cells combined with row spans

### Removed

## [v.6.9.4](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.9.3...abstract-document@6.9.4) - 2022-10-03

### Added

### Changed

- Word text uses the font from style.fontFamily

### Removed

## [v.6.9.3](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.9.0...abstract-document@6.9.3) - 2022-06-09

### Added

- Placeholder for TocSeparator in word

### Changed

- Grouping implemented with keepNext for word
- Fix for page orientation in word

### Removed

## [v.6.9.0](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.8.2...abstract-document@6.9.0) - 2022-06-03

### Added

- Support for PNG and URL images with upgrade of abstract-image to 3.3.0

### Changed

### Removed

## [v.6.8.2](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.8.1......abstract-document@6.8.2)

### Added

### Changed

- Fix for docx, now parsing page dimensions.

### Removed

## [v6.8.1](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.8.0...abstract-document@6.8.1) - 2022-04-07

### Changed

- Fixed crash when an SVG has 0 in a dasharray

## [v6.8.0](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.7.2...abstract-document@6.8.0) - 2022-03-04

### Added

- Added width field for TocSeparator

## [v6.7.2](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.7.0...abstract-document@6.7.2) - 2022-02-16

### Changed

- Fixed footers height being too large when using absolute positioned elements
- Fixed text style property 'underline' now affecting if hyperlinks get underlined or not. By default hyperlinks are underlined.

## [v6.7.0](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.6.0...abstract-document@6.7.0) - 2022-02-15

### Added

- Added baseline text style field

## [v6.6.0](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.5.1...abstract-document@6.6.0) - 2022-02-09

### Added

- Added absolute positioning for section elements when rendering PDFs in abstract document

### Changed

- Fixed margin left and right not affecting paragraphs

## [v6.5.1](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.4.0...abstract-document@6.5.1) - 2022-01-05

### Added

- Added italic and mediumBold as options for texts in abstract image

### Changed

- Fixed bold text rendering for abstract image texts

## [v6.4.0](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.0.1...abstract-document@6.4.0) - 2021-11-24

### Added

- Add feature to allow setting border colors of cells separately
- Add table cell parameter "rowSpan" to allow setting the number of rows a cell should span
- Allow tables to be split and continue on the next page if they overflow a page
- Add support for repeatable headers for tables

### Changed

- Catch-up of the changelog.
- Parsing svg colors to lower case to work with Svg-To-PdfKit.
- Splitting tables if they are directly after each other.
- Fix crash when tables has no rows
- Fix table layout when using Infinity on column widths
- Fix cell border widths not setting properly

## [v6.0.1](https://github.com/dividab/abstract-visuals/compare/abstract-document@6.0.0...abstract-document@6.0.1) - 2021-09-02

### Added

- Reminder to update changelog.

## [v6.0.0](https://github.com/dividab/abstract-visuals/compare/abstract-document@5.1.2...abstract-document@6.0.0) - 2021-09-02

### Changed

- Positioning for sub/super script has been changed.
- New logic for concatinating textatoms within the same paragraph.
- Fixed alignment offset for underscore.
- Fixed so vertical alignment in cells consider cell padding.
- Update react from 15.0.34 to 16.9.0.
- Fixes a crash when creating pdfs with markdown/svgs. Importing with \* no longer works after the build/ts change.

## [v5.1.2](https://github.com/dividab/abstract-visuals/compare/abstract-document@5.0.3...abstract-document@5.1.2) - 2021-05-25

### Added

- Added hyperlinks for Docx exporter.
- Added page orientation for Docx exporter.
- Added option to render abstract document to the Docx format.

## [v5.0.3](https://github.com/dividab/abstract-visuals/compare/abstract-document@4.3.16...abstract-document@5.0.3) - 2021-03-29

### Added

- Added test for fonts.
- Added a compensation for text width in measure to avoid unintentional line break in pdfKit.
- Added a flag called 'lineBreak' to textStyle that if set to false will truncate text rather than making a line breaking if the available space is too short to fit the text. By default the flag is true.

### Changed

- Fixed for multiple elements in same cell to align.

- Fixed vertical alignment of atom in a tableCell.

## v4.3.16 - 2021-03-24

- Start of changelog.
