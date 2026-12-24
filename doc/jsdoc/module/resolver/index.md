---
title: resolver
kind: module
longname: module:resolver
description: Bob dependency path resolver module. Resolves the location of Bob's dependency packages, supporting both the nested node_modules layout of a global installation and the hoisted node_modules layout of a local (devDependency) installation.
---

# resolver

<SourceLink href="/bob/doc/jsdoc/source/resolver-js/#L9" label="resolver.js:9" />

Bob dependency path resolver module. Resolves the location of Bob's dependency packages, supporting both the nested node_modules layout of a global installation and the hoisted node_modules layout of a local (devDependency) installation.

---

## Instance Methods

<MemberHeading id="resolve" depth="3" name="resolve" sig="resolve(command:: String, bobDir:: String): String" />

<MemberMeta sourceHref="/bob/doc/jsdoc/source/resolver-js/#L72" sourceLabel="resolver.js:72" />

Replace `{bob}/node_modules/...` references in a command with the actual location of Bob's dependency packages. `{bob}/node_modules/<package>/<path>` is replaced with the package directory followed by the path, and `{bob}/node_modules/.bin/<bin>` is replaced with the bin file declared in the package.json of the package with the same name. A reference that can't be resolved is left unchanged.

**Parameters**

- `command:` (String) — command which might contain `{bob}/node_modules/...` references
- `bobDir:` (String) — directory where Bob's installation is located

**Returns**

- `String` — the command with resolved references
