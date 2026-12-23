# AGENTS.md

This repository contains a Node.js project following a unified standard for tooling, build automation, and coding conventions. All projects share the same tooling stack and conventions to ensure consistency and maintainability.

The key components of the standard include:

- Build automation (Suntory)
- Project definition and dependency management (npm)
- Code formatting (Prettier)
- Static analysis (ESLint)
- Testing (Mocha + Sinon + fast-check)

This document outlines the common conventions that apply across the Node.js projects.

## Node.js Version & Dependencies

- **Node.js Version**: 22+ (keep `engines.node` in `package.json`, this document, and the CI workflow matrix in sync)
- **Dependency Manager**: npm
- **Lock File**: `package-lock.json` (checked in)
- **Dependency Specification**: `package.json`

### Adding Dependencies

```bash
npm install package_name          # Add to runtime deps
npm install --save-dev pkg_name   # Add to dev deps
make deps                         # Install all deps exactly as locked (npm ci)
```

Always commit `package-lock.json` together with `package.json`. `make deps` runs `npm ci`, which fails when the two are out of sync, and so do the CI and Publish workflows.

## Project Structure

```text
project/
├── bin/                      # CLI entry points
│   └── <project>.js
├── conf/                     # Configuration files (commands.json, etc.)
├── examples/                 # Example configs and usage
│   └── *.sh
├── lib/                      # Main module source files
│   ├── <module>.js
│   └── ...
├── test/                     # Unit tests
│   ├── <module>.js
│   ├── <module>-fuzz.js      # Property-based tests (fast-check)
│   └── ...
├── test-integration/         # Integration tests
├── stage/                    # Temporary stage files
├── .bob/                     # Bob build output directory
├── .bob.json                 # Bob build tool configuration
├── .github/                  # GitHub configuration
│   ├── workflows/            # GitHub Actions workflows
│   ├── actionlint.yaml       # actionlint configuration (custom runner labels)
│   ├── CODEOWNERS            # Default code owners for pull request reviews
│   ├── dependabot.yml        # Dependabot dependency update configuration
│   └── SECURITY.md           # Security policy and vulnerability reporting
├── .gitignore                # Git ignore rules
├── .rtk.json                 # RTK configuration
├── avatar.jpg                # Project avatar (80x80 pixels)
├── AGENTS.md                 # Agent instructions (this file)
├── CHANGELOG.md              # Changelog file following Keep a Changelog format
├── eslint.config.js          # ESLint configuration
├── LICENSE                   # License file
├── Makefile                  # Build automation (Suntory)
├── Makefile-extras           # Additional Makefile targets specific to the project
├── package.json              # npm package definition
├── package-lock.json         # Locked dependencies
├── README.md                 # Project README
└── suntory.yml               # Suntory configuration
```

## Build Automation (Suntory)

This Node.js project uses **Suntory** as a standard build automation tool that unifies the build pipeline across all projects. The Makefile is sourced from the Suntory project and managed via `make update-to-latest` / `make update-to-version`.

Build tasks are delegated to **Bob** (`bob` CLI), which is the underlying build executor called by the Makefile targets. Bob is a pinned devDependency in `package.json`, installed by `make deps` like any other dependency, and run with `npm exec --no -- bob <task>`. Do not install Bob globally, and upgrade it by changing its version in `package.json` (Dependabot does this too).

### Common Commands

```bash
make ci                # Run full CI pipeline
make all               # Alias for ci
make clean             # Remove temporary files using bob clean
make stage             # Create stage directory using mkdir
make deps              # Install dependencies, including bob, using npm ci
make deps-upgrade      # Upgrade dependencies and refresh package-lock.json using bob updep
make deps-override     # Sync overrides of vulnerable sub-dependencies using pkjutil sync-overrides, then npm install
make rmdeps            # Remove node_modules using bob rmdep
make style             # Check/format code using Prettier (bob style)
make lint              # Run static analysis using ESLint (bob lint)
make test              # Run unit tests using Mocha (bob test)
make test-examples     # Run example shell scripts using bash
make coverage          # Generate coverage reports using c8 (bob coverage)
make complexity        # Run complexity analysis using ESLint (bob complexity)
make doc               # Generate documentation using JSDoc (bob doc)
make package           # Build package (bob package)
make install           # Link package locally using npm link
make uninstall         # Unlink package using npm unlink
make reinstall         # Uninstall then install
make publish           # Pack tarball into stage/publish/ and publish it to npm
make test-integration  # Run integration tests (bob test-integration)
```

### Release Targets

```bash
make release-major     # Create major release using RTK
make release-minor     # Create minor release using RTK
make release-patch     # Create patch release using RTK
```

### Update Targets

```bash
make update-to-latest  # Update Makefile to latest Suntory tag using curl + GitHub API + jq
make update-to-main    # Update Makefile to Suntory main branch using curl
make update-to-version # Update Makefile to specific Suntory version using curl
make update-dotfiles   # Refresh project dotfiles using generator-node (git clone + plop + cp)
```

## Development Environment

This project is designed to be developed in a consistent environment via Docker image `cliffano/studio`.

You can run the container using: `docker run --rm --workdir /opt/workspace -v /var/run/docker.sock:/var/run/docker.sock -v $PWD:/opt/workspace -i -t cliffano/studio` and then run the build commands inside the container.

Alternatively you can run the Suntory Makefile targets via Docker container entrypoint, e.g. `docker run --rm --workdir /opt/workspace -v /var/run/docker.sock:/var/run/docker.sock -v $PWD:/opt/workspace -i -t cliffano/studio make ci`.

## Code Style and Linting

Applies to: `**/*.js`

- Formatting uses Prettier via `make style`
- Static analysis uses ESLint via `make lint`

### Style & Formatting

#### Prettier Formatter

All code must pass `prettier` formatting:

```bash
make style  # Via Suntory
```

**Guidelines**:

- Use double quotes for strings (Prettier default)
- Don't manually format — `prettier` is authoritative
- Line length: 80 characters max

#### ESLint Static Analysis

All code should have zero ESLint error and warning:

```bash
make lint
```

**Guidelines**:

- Disable rules only when justified: `/* eslint rule-name: 0 */`
- Use specific rule names, not blanket disables when the exemptions are only specific lines
- Attempt to fix warning root causes before disabling

### Node.js Conventions

#### Module System

Use ES modules (`"type": "module"` in `package.json`):

```js
"use strict";
import async from "async";
import p from "path";
import fs from "fs";
```

- Always include `"use strict";` at the top of every file
- Use named imports where possible
- Group imports: built-in Node.js modules first, then third-party, then local

```js
"use strict";
import fs from "fs";
import p from "path";

import async from "async";
import sinon from "sinon";

import config from "./config.js";
import runner from "./runner.js";
```

#### Classes

Use ES6 classes for object-oriented modules:

```js
class MyService {
  /**
   * Constructor for initialising MyService.
   *
   * @param {Object} [opts] - optional settings
   * @param {String} [opts.configFile] - path to the configuration file
   * @param {Number} [opts.timeout] - request timeout in milliseconds
   */
  constructor(opts) {
    this.opts = opts;
  }

  /**
   * Execute the main operation.
   *
   * @param {Array} items - list of items to process
   * @param {Function} cb - standard cb(err, result) callback
   */
  execute(items, cb) {
    // implementation
  }
}

export default MyService;
```

#### Callbacks

Use the Node.js standard callback convention `cb(err, result)`:

```js
function doSomething(input, cb) {
  if (!input) {
    cb(new Error("Input is required"));
  } else {
    cb(null, result);
  }
}
```

- Always check for errors before using results
- Use `async` library for control flow (series, parallel, waterfall)

#### Naming Conventions

- **Classes**: `PascalCase` (e.g., `DataProcessor`, `ConfigManager`)
- **Functions/Methods**: `camelCase` (e.g., `processData`, `_formatOutput`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `MAX_BATCH_SIZE`, `DEFAULT_TIMEOUT`)
- **Private/Internal**: Prefix with `_` (e.g., `_internalHelper`, `_formatError`)
- **Variables**: `camelCase` (e.g., `resultData`, `itemCount`)
- **Files**: `kebab-case.js` or match the module name (e.g., `bagofcli.js`, `config.js`)

#### Logging

Use `bagofcli` or a dedicated logger — never use `console.log` directly in library code.

For CLI output, use the logger provided by `bagofcli`:

```js
import bag from "bagofcli";

bag.cli.exit(err, result);
```

**Guidelines**:

- Use `console.error` only for fatal/unexpected errors in CLI entry points
- Library modules must not call `console.log` or `process.exit` directly
- Pass errors back via callbacks or throw them

### File Organization

#### Module Structure

```js
// 1. Strict mode directive
"use strict";

// 2. Imports — built-ins, then third-party, then local
import fs from "fs";
import async from "async";
import config from "./config.js";

// 3. Constants
const DEFAULT_TIMEOUT = 30000;
const MAX_RETRIES = 3;

// 4. Class or function definitions
class MyModule {
  ...
}

// 5. Export
export default MyModule;
```

#### CLI Entry Points

CLI files live in `bin/` and delegate all logic to `lib/`:

```js
#!/usr/bin/env node
"use strict";
import cli from "../lib/cli.js";
cli.exec();
```

#### Command Configuration

CLI commands are defined in `conf/commands.json`:

```json
{
  "commands": {
    "mycommand": {
      "desc": "Description of the command",
      "options": [
        {
          "arg": "-f, --flag",
          "desc": "Flag description"
        }
      ]
    }
  }
}
```

### Error Handling

#### Use Callbacks with Errors, Not Exceptions

```js
// Good: pass errors via callback
function readConfig(file, cb) {
  fs.readFile(file, "utf8", function (err, data) {
    if (err) {
      cb(err);
    } else {
      cb(null, JSON.parse(data));
    }
  });
}
```

#### Propagate Errors Up

```js
function processAll(items, cb) {
  async.eachSeries(
    items,
    function (item, next) {
      processOne(item, function (err) {
        if (err) {
          next(err);
        } else {
          next();
        }
      });
    },
    cb
  );
}
```

### JSDoc Documentation

Add JSDoc comments to all public classes and methods:

```js
/**
 * Process a list of items in batches.
 *
 * @param {Array} items - list of items to process
 * @param {Number} batchSize - number of items per batch
 * @param {Function} cb - standard cb(err, result) callback
 */
function processBatch(items, batchSize, cb) {
  ...
}
```

**Guidelines**:

- Document all parameters with `@param {Type} name - description`; JSDoc
  takes the first word as the parameter name, so a `name:` colon would become
  part of the name
- Document object properties as nested params, e.g.
  `@param {Boolean} [opts.dryRun] - description`, using `[name]` for optional
  params and `[name=default]` for defaults
- Document return value with `@return {Type} description` for synchronous functions
- Use `@param {Function} cb - standard cb(err, result) callback` for async functions
- Start each file with a `@module` tag so that JSDoc groups its functions
  under the module instead of listing them as globals
- Mark internal helpers (`_` prefixed) with `@private`

## Testing

Applies to: `test/**/*.js`, `test-integration/**/*.js`

- Unit tests live in `test/`
- Integration tests live in `test-integration/`
- Run tests with `make test` and `make test-integration`

### Test Structure

#### Unit Tests

**Location**: `test/<module>.js`

**Purpose**: Test individual functions/methods in isolation

**Scope**:

- No filesystem and network calls (mock them)
- Faster execution
- High code coverage

#### Integration Tests

**Location**: `test-integration/<module>.js`

**Purpose**: Test end-to-end flows with real or semi-real external systems

**Scope**:

- May use filesystem and network calls (with test fixtures or mocks if needed)
- Slower execution
- Broader coverage (fewer, larger tests)

#### Test Files

```text
test/
  module1.js          # Tests for lib/module1.js
  module1-fuzz.js     # Property-based tests (fast-check) for lib/module1.js
  module2.js          # Tests for lib/module2.js
  util.js             # Tests for lib/util.js

test-integration/
  cli.js               # Integration tests for CLI
  commands.yml         # Integration test command definitions
```

#### Test Suites

Use `describe` blocks to group tests by module and method:

```js
describe("modulename - methodname", function () {
  ...
});

describe("cli - exec", function () {
  ...
});

describe("config - load", function () {
  ...
});
```

**Pattern**: `<modulename> - <methodname>`

#### Test Cases

```js
it("should do something when condition", function (done) {
  ...
});

it("should pass error to callback when input is invalid", function (done) {
  ...
});

it("should construct commands and pass them to series", function (done) {
  ...
});
```

**Pattern**: `should <expected behaviour> when <condition>`

### Mocha Execution

#### Running Tests

```bash
# All tests
make test

# Specific file
node_modules/.bin/mocha test/config.js

# Test matching a keyword
node_modules/.bin/mocha --grep "load"
```

#### Configuration

- Framework: `mocha`
- Timeout: `5000ms` (set via `MOCHA_OPTIONS="--timeout 5000"`)
- Coverage: `c8` (via `make coverage`)

### Mocking Best Practices

#### Import Mocking

```js
import sinon from "sinon";
import referee from "@sinonjs/referee";
```

#### Sinon Mocks and Stubs

Use `sinon.mock()` for verifiable mock expectations and `sinon.stub()` for simple replacements:

```js
describe("mymodule - process", function () {
  beforeEach(function () {
    this.mockFs = sinon.mock(fs);
  });

  afterEach(function () {
    this.mockFs.verify();
    this.mockFs.restore();
  });

  it("should read file and process contents", function (done) {
    this.mockFs
      .expects("readFile")
      .once()
      .withExactArgs("config.json", "utf8")
      .callsArgWith(2, null, '{"key":"value"}');
    mymodule.process("config.json", function (err, result) {
      referee.assert.isNull(err);
      referee.assert.equals(result.key, "value");
      done();
    });
  });
});
```

#### Stub Values

Use `sinon.stub().value()` to replace module-level imports or object properties:

```js
sinon.stub(bag, "command").value(function (base, actions) {
  actions.commands.release.action({ releaseIncrementType: "minor" });
});
```

#### Restore After Each Test

Always restore mocks and stubs in `afterEach` to avoid cross-test pollution:

```js
afterEach(function () {
  this.mockDependency.verify();
  this.mockDependency.restore();
  sinon.restore();
});
```

#### Mock Structure

```js
// Create mock
this.mockRunner = sinon.mock(runner);

// Set expectations
this.mockRunner
  .expects("execSeries")
  .withArgs(["command1", "command2"])
  .callsArgWith(2, null, "someresult");

// Verify and restore
this.mockRunner.verify();
this.mockRunner.restore();
```

#### Mocking Async Callbacks

Use `callsArgWith(index, err, result)` to simulate async callback invocations:

```js
this.mockRunner
  .expects("execSeries")
  .once()
  .callsArgWith(2, null, "someresult");
```

#### Mocking File I/O

```js
this.mockFs
  .expects("readFileSync")
  .once()
  .withExactArgs("/some/package.json")
  .returns(JSON.stringify({ version: "1.2.3" }));
```

### Test Assertion Patterns

Use `@sinonjs/referee` for assertions:

```js
import referee from "@sinonjs/referee";
const assert = referee.assert;
```

#### Basic Assertions

```js
// Null / undefined
referee.assert.isNull(err);
referee.assert.isUndefined(result);

// Equality
referee.assert.equals(result, "expectedvalue");
referee.assert.equals(err.message, "someerror");

// Type checking
referee.assert.isString(base);
referee.assert.isFunction(actions.commands.release.action);

// Truthiness
referee.assert.isTrue(flag);
referee.assert.isFalse(flag);
```

#### Mock Assertions

```js
// Expectation set via sinon mock — verified in afterEach
this.mockRunner.expects("execSeries").once();
this.mockRunner.verify(); // called in afterEach

// Manual assertion on stub call count
referee.assert.equals(stubFn.callCount, 2);
```

### Test File Structure

```js
"use strict";
import MyClass from "../lib/mymodule.js";
import dependency from "../lib/dependency.js";
import referee from "@sinonjs/referee";
import sinon from "sinon";

describe("mymodule - methodname", function () {
  beforeEach(function () {
    this.mockDependency = sinon.mock(dependency);
  });

  afterEach(function () {
    this.mockDependency.verify();
    this.mockDependency.restore();
  });

  it("should do expected thing when condition is met", function (done) {
    this.mockDependency
      .expects("someMethod")
      .once()
      .callsArgWith(1, null, "result");

    const instance = new MyClass({});
    instance.methodname("input", function (err, result) {
      referee.assert.isNull(err);
      referee.assert.equals(result, "result");
      done();
    });
  });

  it("should pass error to callback when dependency fails", function (done) {
    this.mockDependency
      .expects("someMethod")
      .once()
      .callsArgWith(1, new Error("someerror"));

    const instance = new MyClass({});
    instance.methodname("input", function (err, result) {
      referee.assert.equals(err.message, "someerror");
      referee.assert.isUndefined(result);
      done();
    });
  });
});
```

### Property-Based Testing (fast-check)

Every project must have at least one property-based test using [fast-check](https://fast-check.dev/).

A property test states a rule that must hold for every input. fast-check then generates hundreds of inputs, including edge cases such as empty strings, unusual Unicode, and extreme numbers. When a property fails, fast-check shrinks the input down to the smallest reproducible counterexample.

Property-based tests also satisfy the [OpenSSF Scorecard Fuzzing check](https://github.com/ossf/scorecard/blob/main/docs/checks.md#fuzzing), which detects a static import of `fast-check` in a `.js` file.

#### Requirements

- Add `fast-check` to `devDependencies`
- Put property tests in `test/<module>-fuzz.js`, alongside the example-based tests in `test/<module>.js`
- Use a static import: `import fc from "fast-check";`. Scorecard does not detect a dynamic `import()`, or files with `.mjs` or `.cjs` extensions.
- Treat property tests as unit tests: no filesystem or network calls

#### What to Assert

Write a property wherever a function accepts broad input and its rule can be stated in one sentence:

| Property type   | Rule                                                                                                  | Example                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Round-trip      | Undoing an operation returns the original input                                                       | `parse(serialise(x))` deep-equals `x`; reversing text twice returns the original        |
| Invariant       | A characteristic of the output is always preserved                                                    | Sorting keeps the length and the elements; output is always well-formed Unicode         |
| Idempotence     | Applying an operation twice gives the same result as applying it once                                 | `normalise(normalise(x))` equals `normalise(x)`                                         |
| Robustness      | Any input either succeeds or fails in a controlled way, never crashing, hanging, or giving bad output | A config parser returns a result or passes an `Error` to the callback for any string    |
| Reference model | An optimised implementation agrees with a simple, obviously correct one                               | A custom lookup agrees with `Array.prototype.includes`                                  |

Prioritise robustness properties for code that handles untrusted input, such as configuration files, CLI arguments, and HTTP payloads.

#### What Not to Assert

- Orchestration and I/O, such as CLI wiring, file loading, and network calls. Beyond the mocks, there is no meaningful rule to check.
- Tautologies that re-implement the function under test, such as asserting that `upper(x)` equals `x.toUpperCase()`
- Specific input and output cases. Use example-based tests for these.

Property tests complement example-based tests rather than replacing them. Expect a handful per project, not one per function.

#### Property Test Example

```js
"use strict";
import fc from "fast-check";
import referee from "@sinonjs/referee";
import Message from "../../lib/models/message.js";

describe("message - reverse", function () {
  it("should return the original text when reversed twice", function () {
    fc.assert(
      fc.property(fc.string(), function (text) {
        const message = new Message(text);
        message.reverse();
        message.reverse();
        referee.assert.equals(message.getText(), text);
      })
    );
  });

  it("should produce well-formed unicode when text contains any grapheme", function () {
    fc.assert(
      fc.property(fc.string({ unit: "grapheme" }), function (text) {
        const message = new Message(text);
        message.reverse();
        referee.assert.isTrue(message.getText().isWellFormed());
      })
    );
  });
});
```

#### Reproducing Failures

When a property fails, fast-check reports the counterexample along with a `seed` and `path`. Use them to replay the exact failure while debugging:

```js
fc.assert(property, { seed: 1234567890, path: "0:1:2" });
```

- Remove the `seed` and `path` once the bug is fixed. Committed tests should keep generating fresh inputs.
- Keep the default number of runs (100). If a property is slow, lower `numRuns` instead of deleting the test.

### Coverage

#### Generate Coverage Report

```bash
make coverage
```

#### Coverage Goals

- Aim for >= 90% code coverage
- Focus on critical paths (success flows, error handling)
- Be pedantic and don't ignore trivial getters/setters

#### Coverage Tooling

- Coverage engine: `c8`
- Unit coverage output: `.bob/coverage/c8/`
- LCOV report: `.bob/coverage/c8/lcov.info`
- HTML report: `.bob/coverage/c8/index.html`

#### Coverage Guidelines

- Prioritise meaningful branch and error-path coverage, not just line coverage
- Add tests for callback error paths (`cb(err)`) and success paths (`cb(null, result)`)
- Include coverage for CLI command option parsing and command dispatch
- Keep unit tests deterministic and isolated from network/filesystem unless explicitly integration tests

### CI Integration

Tests are run as part of `make ci`:

```bash
make test              # Unit tests
make test-integration  # Integration tests
```

All tests must pass before merging.

## Packaging and Publishing

### Package Contents

The `files` allowlist in `package.json` is the single source of truth for what is published to npm. npm always includes `package.json`, `README.md`, and `LICENSE` in addition to the allowlist.

- Add any new runtime directory or file (e.g. `lib/`, `bin/`, `conf/`) to `files`, otherwise it will be missing from the published package
- Do not add a `.npmignore` file
- Check the package contents with `npm pack --dry-run` after changing `files`

### Release Flow

1. Run one of the Release workflows (or `make release-major`, `make release-minor`, `make release-patch`), which uses RTK to bump the version and push a version tag
2. The tag triggers the Publish workflow, which runs three jobs:
   - `build`: runs `make publish` to pack the tarball and publish that exact tarball to npm using trusted publishing, which also attaches npm provenance
   - `release`: creates a GitHub Release for the tag, with the tarball attached and auto-generated release notes
   - `provenance`: generates SLSA provenance for the tarball and uploads `<package>-<version>.tgz.intoto.jsonl` to the GitHub Release

The tarball on npm, the tarball on the GitHub Release, and the hash recorded in the SLSA provenance are the same bytes.

If the `release` or `provenance` job fails, the package is already on npm. Re-run the failed jobs rather than publishing again.

### Verifying Provenance

```bash
# Verify npm registry signatures and provenance of installed dependencies
npm audit signatures

# Verify a GitHub Release tarball against its SLSA provenance
slsa-verifier verify-artifact <package>-<version>.tgz \
  --provenance-path <package>-<version>.tgz.intoto.jsonl \
  --source-uri github.com/cliffano/bob \
  --source-tag <tag>
```

## Documentation

- Documentation is generated with JSDoc via `make doc`
- Generated outputs live under `.bob/`

Common generated subdirectories under `.bob/`:

- `dep/` for dependency installation outputs
- `doc/` for generated API documentation
- `style/` for code formatting outputs
- `lint/` for lint reports
- `package/` for built package artifacts
- `coverage/` for coverage reports
- `complexity/` for complexity analysis reports
- `test/` for unit test reports
- `test-integration/` for integration test reports

## Continuous Integration Pipeline

The Makefile (Suntory) orchestrates standard build targets, with `make ci` running the following steps in sequence:

- deps              # 1. Install dependencies
- clean             # 2. Clean temp files
- style             # 3. Format & check code (prettier)
- lint              # 4. Static analysis (eslint)
- test              # 5. Unit tests (mocha)
- coverage          # 6. Coverage reports (c8)
- complexity        # 7. Complexity analysis (eslint)
- doc               # 8. Generate documentation (jsdoc)
- package           # 9. Build distribution
- reinstall         # 10. Clean install from package
- test-integration  # 11. Integration tests

All steps must pass before code is merged. Developers should run `make ci` locally before pushing to ensure the CI pipeline will pass.

The same pipeline runs in the GitHub CI workflow on every push and pull request.

### Common Commit Message Patterns

Use clear, imperative commit messages:

- `Fix test patch paths by avoiding command/module name collisions`
- `Add unit tests for blur-plates module`
- `Update README and example script to use categorise-orientation`
- `Remove deprecated blur-plates module and related code`

## GitHub Workflows

This repository defines the following workflows under `.github/workflows/`:

- **CI** (`ci-workflow.yaml`): Trigger: `push`, `pull_request`, and manual `workflow_dispatch`. Purpose: Runs `make deps` and `make ci` across a Node.js version matrix (usually LTS versions). Coverage is uploaded to Coveralls from the first matrix job only, avoiding the Coveralls closed build error. Generated docs are published to GitHub Pages from the first matrix job only, except on pull requests, avoiding concurrent gh-pages pushes. A final `CI` job reports the overall result (see [Required Status Check](#required-status-check)).

- **CodeQL** (`codeql-analysis.yml`): Trigger: `push` to `main`, `pull_request` targeting `main`, and weekly scheduled run (`cron`). Purpose: Performs GitHub CodeQL static security analysis for JavaScript and uploads code scanning results.

- **Publish** (`publish-workflow.yaml`): Trigger: `push` of any Git tag. Purpose: Publishes the package to npm via trusted publishing (no stored token required), creates a GitHub Release with the package tarball, and attaches SLSA provenance (see [Release Flow](#release-flow)).

- **Release Major** (`release-major-workflow.yaml`): Trigger: Manual `workflow_dispatch`. Purpose: Creates a major release via `cliffano/release-action` (`release_type: major`).

- **Release Minor** (`release-minor-workflow.yaml`): Trigger: Manual `workflow_dispatch`. Purpose: Creates a minor release via `cliffano/release-action` (`release_type: minor`).

- **Release Patch** (`release-patch-workflow.yaml`): Trigger: Manual `workflow_dispatch`. Purpose: Creates a patch release via `cliffano/release-action` (`release_type: patch`).

- **Upgrade Deps** (`upgrade-deps-workflow.yaml`): Trigger: Manual `workflow_dispatch`. Purpose: Upgrades dependencies and refreshes `package-lock.json` using `bob updep build`, commits dependency updates, and pushes changes back to the current branch.

### Required Status Check

The CI workflow ends with a job named `CI`, which depends on all other CI jobs and fails if any of them did not succeed. It is the single status check to require in branch protection, so the required check does not change when the Node.js version matrix changes.

- Do not rename the `CI` job
- When adding a new job to the CI workflow, add it to the `needs` list of the `CI` job
- Keep `if: always()` on the `CI` job, otherwise a failed dependency skips it and GitHub treats a skipped required check as passing

### Workflow Conventions

Follow these conventions when adding or changing workflows:

- **GitHub-specific logic goes in workflows, generic logic goes in Makefile targets.** For example, `npm pack` and `npm publish` live in the `make publish` target, while creating a GitHub Release lives in the Publish workflow. Workflows should call Makefile targets rather than duplicate build commands.
- **Least-privilege permissions.** Set `permissions: contents: read` at the top level of every workflow, and grant write permissions (e.g. `contents: write`, `id-token: write`) only on the jobs that need them. Avoid giving write permissions to jobs that install or run third-party dependencies.
- **Pin actions to commit SHAs.** Reference every action by its full commit SHA with the version as a comment, e.g. `actions/checkout@<sha> # v7.0.1`. Dependabot understands this format and keeps both the SHA and the comment up to date. The only exception is `slsa-framework/slsa-github-generator`, which must be referenced by version tag because it rejects commit SHA references.
- **Install dependencies with `npm ci`.** Workflow steps must install from the lockfile with `npm ci` and run tools such as Bob with `npm exec --no -- <tool>`. The OpenSSF Scorecard Pinned-Dependencies check counts every `npm install` in a workflow, including `npm install -g <pkg>@<version>`, as an unpinned dependency.
- **Keep the Publish workflow detectable.** The OpenSSF Scorecard Packaging check looks for an `actions/setup-node` step with `registry-url: https://registry.npmjs.org` and a `run` step whose text matches `npm.*publish`. The publish step calls `make publish`, so keep the shell comment mentioning `npm publish` in that `run` step.
- **Runners.** Use `ubuntu-slim` for lightweight jobs (e.g. status checks, releases) and the full Ubuntu runner for builds. Custom runner labels are declared in `.github/actionlint.yaml` so that actionlint does not flag them.

## Repository Governance

The `.github/` directory contains the following governance files:

- **`CODEOWNERS`**: Defines the default code owners, who are automatically requested to review pull requests.
- **`SECURITY.md`**: Defines the security policy. Vulnerabilities must be reported privately through GitHub's private vulnerability reporting, never through public issues, pull requests, or discussions. Do not include details of an unfixed vulnerability in commit messages, issues, or pull request descriptions.
- **`dependabot.yml`**: Configures weekly Dependabot updates for npm and GitHub Actions dependencies. Minor and patch updates are grouped into a single pull request per group, while major updates arrive as individual pull requests and should be reviewed for breaking changes.
- **`actionlint.yaml`**: Configures actionlint, mainly to declare the custom runner labels used by the workflows.

## Supply Chain Security

This project follows practices measured by the [OpenSSF Scorecard](https://github.com/ossf/scorecard). Do not remove or weaken them without a deliberate decision:

| Practice                                             | Scorecard check                |
| ---------------------------------------------------- | ------------------------------ |
| Top-level read-only and job-level write permissions  | Token-Permissions              |
| Actions pinned to commit SHAs                        | Pinned-Dependencies            |
| `npm ci` (never `npm install`) in workflow steps     | Pinned-Dependencies            |
| Dependabot configuration                             | Dependency-Update-Tool         |
| `SECURITY.md` policy                                 | Security-Policy                |
| CodeQL analysis                                      | SAST                           |
| SLSA provenance on GitHub Releases                   | Signed-Releases                |
| fast-check property-based tests                      | Fuzzing                        |
| `CODEOWNERS` and the required `CI` status check      | Code-Review, Branch-Protection |
| Publish workflow `run` step mentioning `npm publish` | Packaging                      |
