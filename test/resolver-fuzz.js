"use strict";
import fs from "fs";

import * as fc from "fast-check";
import referee from "@sinonjs/referee";
import sinon from "sinon";

import resolver from "../lib/resolver.js";

describe("resolver - resolve - fuzz", function () {
  afterEach(function () {
    sinon.restore();
  });

  it("should return command unchanged when it has no node_modules reference", function () {
    sinon.stub(fs, "existsSync").returns(true);
    fc.assert(
      fc.property(
        fc
          .string()
          .filter((command) => !command.includes("{bob}/node_modules/")),
        function (command) {
          referee.assert.equals(
            resolver.resolve(command, "/app/node_modules/bob"),
            command,
          );
        },
      ),
    );
  });

  it("should always return a string when package json has any content", function () {
    sinon.stub(fs, "existsSync").returns(true);
    const readFileSync = sinon.stub(fs, "readFileSync");
    const command = fc
      .tuple(fc.string(), fc.string(), fc.string())
      .map(
        ([prefix, name, suffix]) =>
          `${prefix}{bob}/node_modules/.bin/${name} ${suffix}`,
      );
    fc.assert(
      fc.property(
        command,
        fc.oneof(fc.json(), fc.string()),
        function (command, packageJson) {
          readFileSync.returns(packageJson);
          referee.assert.isString(
            resolver.resolve(command, "/app/node_modules/bob"),
          );
        },
      ),
    );
  });
});
