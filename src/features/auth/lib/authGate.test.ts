import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getProfileCompletionRedirect } from "./authGate";

describe("profile completion gate", () => {
  test("redirects gated users to profile completion", () => {
    assert.equal(
      getProfileCompletionRedirect("/orders", "complete"),
      "/complete-profile",
    );
  });

  test("allows users to stay on the profile completion route", () => {
    assert.equal(
      getProfileCompletionRedirect("/complete-profile", "complete"),
      null,
    );
  });

  test("does not redirect when profile completion is not required", () => {
    assert.equal(getProfileCompletionRedirect("/orders", "none"), null);
  });
});
