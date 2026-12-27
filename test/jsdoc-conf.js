"use strict";
import fs from "fs";
import { createRequire } from "module";

import referee from "@sinonjs/referee";
import sinon from "sinon";

const require = createRequire(import.meta.url);
const jsdocConf = require("../conf/jsdoc/conf.js");

describe("jsdoc-conf - config", function () {
  it("should enable markdown plugin and set a base path", function () {
    referee.assert.equals(jsdocConf.plugins, ["plugins/markdown"]);
    referee.assert.isString(jsdocConf.opts.basePath);
  });
});

describe("jsdoc-conf - basePath", function () {
  beforeEach(function () {
    this.mockFs = sinon.mock(fs);
  });

  afterEach(function () {
    this.mockFs.verify();
    this.mockFs.restore();
  });

  function expectPackageJson(mockFs, pkg) {
    mockFs
      .expects("readFileSync")
      .once()
      .withExactArgs("/someapp/package.json", "utf8")
      .returns(JSON.stringify(pkg));
  }

  [
    "http://github.com/someowner/somerepo.git",
    "git+https://github.com/someowner/somerepo.git",
    "git@github.com:someowner/somerepo.git",
    "https://github.com/someowner/somerepo/",
  ].forEach((url) => {
    it("should use repository url name when url is " + url, function () {
      expectPackageJson(this.mockFs, { repository: { type: "git", url } });
      referee.assert.equals(
        jsdocConf.basePath("/someapp", {}),
        "/somerepo/doc/jsdoc/",
      );
    });
  });

  ["someowner/somerepo", "github:someowner/somerepo"].forEach((shorthand) => {
    it(
      "should use repository name when shorthand is " + shorthand,
      function () {
        expectPackageJson(this.mockFs, { repository: shorthand });
        referee.assert.equals(
          jsdocConf.basePath("/someapp", {}),
          "/somerepo/doc/jsdoc/",
        );
      },
    );
  });

  it("should use GITHUB_REPOSITORY when package.json has no repository", function () {
    expectPackageJson(this.mockFs, { name: "somepackage" });
    referee.assert.equals(
      jsdocConf.basePath("/someapp", {
        GITHUB_REPOSITORY: "someowner/otherrepo",
      }),
      "/otherrepo/doc/jsdoc/",
    );
  });

  it("should use root when repository is unknown and package.json is unreadable", function () {
    this.mockFs
      .expects("readFileSync")
      .once()
      .withExactArgs("/someapp/package.json", "utf8")
      .throws(new Error("ENOENT"));
    referee.assert.equals(jsdocConf.basePath("/someapp", {}), "/");
  });

  it("should use root when repository url has no name", function () {
    expectPackageJson(this.mockFs, { repository: { url: "/" } });
    referee.assert.equals(jsdocConf.basePath("/someapp", {}), "/");
  });
});
