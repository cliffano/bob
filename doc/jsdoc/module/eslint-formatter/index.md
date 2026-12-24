---
title: eslint-formatter
kind: module
longname: module:eslint-formatter
description: ESLint formatter for the complexity task. ESLint's default stylish formatter prints nothing when there are no problems, which leaves an empty report, so this formatter always starts with a summary of what was checked.
---

# eslint-formatter

<SourceLink href="/bob/doc/jsdoc/source/eslint-formatter-js/#L8" label="eslint-formatter.js:8" />

ESLint formatter for the complexity task. ESLint's default stylish formatter prints nothing when there are no problems, which leaves an empty report, so this formatter always starts with a summary of what was checked.

---

## Instance Methods

<MemberHeading id="format" depth="3" name="format" sig="format(results: Array, context?: Object): String" />

<MemberMeta sourceHref="/bob/doc/jsdoc/source/eslint-formatter-js/#L53" sourceLabel="eslint-formatter.js:53" />

Format ESLint results as a text report, starting with a summary line and followed by the problems of each file that has any.

**Parameters**

- `results` (Array) — ESLint lint results, one per checked file
- `context` (Object, optional) — ESLint formatter context
  - `context.cwd` (String, optional) — Directory that file paths are relative to

**Returns**

- `String` — The text report
