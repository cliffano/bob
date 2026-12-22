"use strict";
import fs from "fs";

import * as fc from "fast-check";
import referee from "@sinonjs/referee";
import sinon from "sinon";

import config from "../lib/config.js";

/**
 * Call config.load with fs stubbed to serve the given config file content.
 * The stubs call back synchronously, so the outcome is known on return.
 *
 * @param {Array} taskNames - task names to keep
 * @param {String} content - content of the stubbed .bob.json file
 * @return {Object} callback invocation count, error, and result
 */
function loadWithContent(taskNames, content) {
  fs.exists.callsArgWith(1, true);
  fs.readFile.callsArgWith(1, null, content);
  const outcome = { calls: 0 };
  config.load(taskNames, "somedir", function (err, result) {
    outcome.calls += 1;
    outcome.err = err;
    outcome.result = result;
  });
  return outcome;
}

describe("config - load", function () {
  beforeEach(function () {
    sinon.stub(fs, "exists");
    sinon.stub(fs, "readFile");
  });

  afterEach(function () {
    sinon.restore();
  });

  it("should keep exactly the config fields named in taskNames when config is a JSON object", function () {
    const taskName = fc.string({ maxLength: 8 });
    fc.assert(
      fc.property(
        fc.dictionary(taskName, fc.jsonValue()),
        fc.array(taskName),
        function (content, taskNames) {
          const outcome = loadWithContent(taskNames, JSON.stringify(content));

          const expected = Object.fromEntries(
            Object.entries(content).filter(([key]) => taskNames.includes(key)),
          );
          referee.assert.equals(outcome.calls, 1);
          referee.assert.isNull(outcome.err);
          referee.assert.equals(
            JSON.stringify(outcome.result),
            JSON.stringify(expected),
          );
        },
      ),
    );
  });

  it("should either pass a config object or an error to callback when config file has any content", function () {
    fc.assert(
      fc.property(
        fc.oneof(fc.json(), fc.string(), fc.string({ unit: "grapheme" })),
        fc.array(fc.string({ maxLength: 8 })),
        function (content, taskNames) {
          const outcome = loadWithContent(taskNames, content);

          referee.assert.equals(outcome.calls, 1);
          if (outcome.err) {
            referee.assert.isTrue(outcome.err instanceof Error);
            referee.assert.isUndefined(outcome.result);
          } else {
            referee.assert.isNull(outcome.err);
            referee.assert.isObject(outcome.result);
            referee.assert.isFalse(Array.isArray(outcome.result));
          }
        },
      ),
    );
  });
});
