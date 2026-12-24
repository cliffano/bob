---
title: config
kind: module
longname: module:config
description: Bob configuration loading module. Handles loading and filtering of Bob configuration files.
---

# config

<SourceLink href="/bob/doc/jsdoc/source/config-js/#L7" label="config.js:7" />

Bob configuration loading module. Handles loading and filtering of Bob configuration files.

---

## Instance Methods

<MemberHeading id="load" depth="3" name="load" sig="load(taskNames:: Array, dir:: String, cb:: function)" />

<MemberMeta sourceHref="/bob/doc/jsdoc/source/config-js/#L20" sourceLabel="config.js:20" />

Load and filter Bob application configuration file. Config file will be filtered; fields not in taskNames will be removed.

**Parameters**

- `taskNames:` (Array) — an array of task names
- `dir:` (String) — base directory where config file is located
- `cb:` (function) — standard cb(err, result) callback
