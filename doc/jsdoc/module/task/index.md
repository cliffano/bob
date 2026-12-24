---
title: task
kind: module
longname: module:task
description: Bob task loading module. Handles loading and parsing of task configuration files.
---

# task

<SourceLink href="/bob/doc/jsdoc/source/task-js/#L7" label="task.js:7" />

Bob task loading module. Handles loading and parsing of task configuration files.

---

## Instance Methods

<MemberHeading id="load" depth="3" name="load" sig="load(taskNames:: Array, dir:: String, cb:: function)" />

<MemberMeta sourceHref="/bob/doc/jsdoc/source/task-js/#L21" sourceLabel="task.js:21" />

Load Bob task configuration files in parallel. Only task files in specified taskNames will be loaded.

**Parameters**

- `taskNames:` (Array) — an array of task names
- `dir:` (String) — base directory where task files are located
- `cb:` (function) — standard cb(err, result) callback
