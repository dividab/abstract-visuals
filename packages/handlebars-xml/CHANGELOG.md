# Change Log

All notable changes to this project will be documented in this file. The format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).

## [Unreleased]

- Added: `isEven` and `isOdd` helpers, true when a number is an even or odd integer, e.g. `{{#if (isOdd index)}}`.
- Added: `modulo` helper, the remainder of a divided by b with the sign of a, e.g. `{{#if (equal (modulo index 3) 0)}}`.

## [0.6.5] - 2026-11-20

- Added: `startsWith` helper, true when a text starts with a prefix, e.g. `{{#if (startsWith key "alert_config_validation_")}}`.

## [0.6.3] - 2026-11-11

- Fixed: `validateXml` finds the line and column of each element and attribute by binary search instead of counting the lines from the start of the text, so its time grows with the size of the XML instead of with its size times its number of lines, e.g. a 16 000 line rendered report validates in 0.1 instead of 1.7 seconds. The errors and their ranges are the same.

## [0.6.2] - 2026-11-01

- Fixed: depends on handlebars 4.7.10 instead of 4.7.8, whose templates could inject JavaScript or pollute prototypes, and fast-xml-parser 5.

## [0.6.0] - 2026-09-10

- Changed: a bare/valueless XML attribute (e.g. `<Foo bar>`, without `="..."`) is now dropped instead of being parsed as the literal boolean `true`. `XmlElement.attributes` was always typed `Record<string, string>`, but with `allowBooleanAttributes` previously enabled a bare attribute violated that at runtime, and downstream consumers (abstract-document, abstract-sheet) assumed every attribute value is a string. Always give attributes an explicit value (e.g. `bold="true"`) — this was already the only documented form.
- `parseXmlCustom` no longer lets callers override `allowBooleanAttributes`.
- Internal: activated `typescript/no-unnecessary-condition`. Added a vitest project for this package (previously untested).

## [0.5.0] - 2026-09-06

- Internal: activated 39 additional oxlint rules — curly, default-case, eqeqeq, init-declarations, no-alert, no-bitwise, no-case-declarations, no-empty-pattern, no-prototype-builtins, no-restricted-globals, no-restricted-properties, no-shadow, no-throw-literal, no-unused-vars, no-useless-return, node/global-require, one-var, prefer-const, prefer-object-spread, typescript/array-type, typescript/ban-tslint-comment, typescript/dot-notation, typescript/explicit-module-boundary-types, typescript/no-empty-object-type, typescript/no-explicit-any, typescript/no-require-imports, typescript/no-unnecessary-boolean-literal-compare, typescript/no-var-requires, typescript/no-wrapper-object-types, typescript/parameter-properties, typescript/prefer-nullish-coalescing, typescript/prefer-optional-chain, typescript/prefer-readonly, typescript/prefer-reduce-type-parameter, typescript/prefer-string-starts-ends-with, typescript/switch-exhaustiveness-check, typescript/unified-signatures, unicorn/no-array-sort — and upgraded `oxlint-config-divid` to 1.2.0. No functional changes.

## [0.4.6] - 2026-09-05

- Internal: adopt `verbatimModuleSyntax` and stricter compiler/lint settings (no bracket-free index-signature access). No functional changes.

## v0.4.0 - 2025.01.29

- Added logical operator helpers `or`, `and` and `not`.
- Changed so `groupByKey` also accepts a key as a JSON path.

## v0.3.3 - 2025.01.26

- Added the helper `round`.

## v0.3.2 - 2025.12.17

- Renamed the helper `length` to `arrayLength`.

## v0.3.0 - 2025-12-16

- Added the helper `length` to make it possible to get the item count of an array.

## v0.2.0 - 2025-11-24

Add two new handlebar helper functions:

- `groupBy`: Groups an array of objects based on a value inside each object.
- `sortBy`: Sorts an array of objects based on a value at a JSON path inside each object.

## v0.0.0 - 2025-08-21

- Start of changelog.
