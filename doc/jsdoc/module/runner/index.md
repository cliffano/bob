---
title: runner
kind: module
longname: module:runner
description: Bob command execution module. Handles execution of individual and series commands with output capture.
---

# runner

<SourceLink href="/bob/doc/jsdoc/source/runner-js/#L7" label="runner.js:7" />

Bob command execution module. Handles execution of individual and series commands with output capture.

---

## Instance Methods

<MemberHeading id="exec" depth="3" name="exec" sig="exec(command:: String, opts:: Object, cb:: function)" />

<MemberMeta sourceHref="/bob/doc/jsdoc/source/runner-js/#L27" sourceLabel="runner.js:27" />

Execute a single command and capture its output.

**Parameters**

- `command:` (String) — the command to execute
- `opts:` (Object)
- `cb:` (function) — standard cb(err, result) callback

<MemberHeading id="execseries" depth="3" name="execSeries" sig="execSeries(commands:: Array, opts:: Object, cb:: function)" />

<MemberMeta sourceHref="/bob/doc/jsdoc/source/runner-js/#L60" sourceLabel="runner.js:60" />

Execute multiple commands in series.

**Parameters**

- `commands:` (Array) — an array of commands, each command contains:
- `opts:` (Object)
- `cb:` (function) — standard cb(err, result) callback
