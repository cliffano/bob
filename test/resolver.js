"use strict";
import fs from "fs";
import referee from "@sinonjs/referee";
import resolver from "../lib/resolver.js";
import sinon from "sinon";

describe("resolver - resolve", function () {
  beforeEach(function () {
    this.existingFiles = [];
    this.packageJsons = {};
    sinon.stub(fs, "existsSync").callsFake((file) => {
      return this.existingFiles.includes(file);
    });
    sinon.stub(fs, "readFileSync").callsFake((file) => {
      if (this.packageJsons[file] === undefined) {
        throw new Error("ENOENT: no such file or directory");
      }
      return this.packageJsons[file];
    });
  });

  afterEach(function () {
    sinon.restore();
  });

  it("should return command unchanged when bob directory is undefined", function () {
    referee.assert.equals(
      resolver.resolve("{bob}/node_modules/.bin/mocha test/", undefined),
      "{bob}/node_modules/.bin/mocha test/",
    );
  });

  it("should return command unchanged when bob directory is relative", function () {
    referee.assert.equals(
      resolver.resolve("{bob}/node_modules/.bin/mocha test/", "somebobdir"),
      "{bob}/node_modules/.bin/mocha test/",
    );
  });

  it("should return command unchanged when it has no node_modules reference", function () {
    referee.assert.equals(
      resolver.resolve("{bob}/bin/bob.js test", "/app/node_modules/bob"),
      "{bob}/bin/bob.js test",
    );
  });

  it("should resolve package path to nested directory when bob is installed globally", function () {
    this.existingFiles.push(
      "/global/node_modules/bob/node_modules/jsdoc/package.json",
    );
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/jsdoc/jsdoc.js --recurse",
        "/global/node_modules/bob",
      ),
      "/global/node_modules/bob/node_modules/jsdoc/jsdoc.js --recurse",
    );
  });

  it("should resolve package path to hoisted directory when bob is installed locally", function () {
    this.existingFiles.push("/app/node_modules/jsdoc/package.json");
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/jsdoc/jsdoc.js --recurse",
        "/app/node_modules/bob",
      ),
      "/app/node_modules/jsdoc/jsdoc.js --recurse",
    );
  });

  it("should prefer nested directory when package is both nested and hoisted", function () {
    this.existingFiles.push(
      "/app/node_modules/bob/node_modules/rimraf/package.json",
      "/app/node_modules/rimraf/package.json",
    );
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/rimraf/bin.js",
        "/app/node_modules/bob",
      ),
      "/app/node_modules/bob/node_modules/rimraf/bin.js",
    );
  });

  it("should resolve package directory without trailing path", function () {
    this.existingFiles.push("/app/node_modules/minami/package.json");
    referee.assert.equals(
      resolver.resolve(
        "--template {bob}/node_modules/minami --recurse",
        "/app/node_modules/bob",
      ),
      "--template /app/node_modules/minami --recurse",
    );
  });

  it("should resolve scoped package path", function () {
    this.existingFiles.push("/app/node_modules/@scope/tool/package.json");
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/@scope/tool/cli.js",
        "/app/node_modules/bob",
      ),
      "/app/node_modules/@scope/tool/cli.js",
    );
  });

  it("should resolve bin to file declared in package bin object", function () {
    this.existingFiles.push("/app/node_modules/mocha/package.json");
    this.packageJsons["/app/node_modules/mocha/package.json"] = JSON.stringify({
      bin: { mocha: "./bin/mocha.js", _mocha: "./bin/_mocha" },
    });
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/.bin/mocha --recursive test/",
        "/app/node_modules/bob",
      ),
      "/app/node_modules/mocha/bin/mocha.js --recursive test/",
    );
  });

  it("should resolve bin to file declared in package bin string", function () {
    this.existingFiles.push("/app/node_modules/rimraf/package.json");
    this.packageJsons["/app/node_modules/rimraf/package.json"] = JSON.stringify(
      {
        bin: "./bin.js",
      },
    );
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/.bin/rimraf .bob",
        "/app/node_modules/bob",
      ),
      "/app/node_modules/rimraf/bin.js .bob",
    );
  });

  it("should resolve multiple references in a single command", function () {
    this.existingFiles.push(
      "/app/node_modules/jsdoc/package.json",
      "/app/node_modules/minami/package.json",
    );
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/jsdoc/jsdoc.js --template {bob}/node_modules/minami",
        "/app/node_modules/bob",
      ),
      "/app/node_modules/jsdoc/jsdoc.js --template /app/node_modules/minami",
    );
  });

  it("should leave reference unchanged when package can't be found", function () {
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/.bin/mocha test/",
        "/app/node_modules/bob",
      ),
      "{bob}/node_modules/.bin/mocha test/",
    );
  });

  it("should leave reference unchanged when package name is a Node.js built-in module", function () {
    this.existingFiles.push("/app/node_modules/fs/package.json");
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/fs/index.js",
        "/app/node_modules/bob",
      ),
      "{bob}/node_modules/fs/index.js",
    );
  });

  it("should leave bin reference unchanged when package doesn't declare the bin", function () {
    this.existingFiles.push("/app/node_modules/mocha/package.json");
    this.packageJsons["/app/node_modules/mocha/package.json"] = JSON.stringify({
      bin: { _mocha: "./bin/_mocha" },
    });
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/.bin/mocha test/",
        "/app/node_modules/bob",
      ),
      "{bob}/node_modules/.bin/mocha test/",
    );
  });

  it("should leave bin reference unchanged when package json is invalid", function () {
    this.existingFiles.push("/app/node_modules/mocha/package.json");
    this.packageJsons["/app/node_modules/mocha/package.json"] = "{invalid";
    referee.assert.equals(
      resolver.resolve(
        "{bob}/node_modules/.bin/mocha test/",
        "/app/node_modules/bob",
      ),
      "{bob}/node_modules/.bin/mocha test/",
    );
  });
});
