import { expect, it } from "bun:test";
import type { Changes } from "../../protocol/v1.ts";
import { askedAgain, heard, isOutside, OUTSIDE } from "./no-repo.ts";

const some: Changes = { root: "C:/work", branch: "main", main: null, from: "abc", files: [], cut: false };

it("keeps a folder that the PC said is in no repository, by PC and folder", () => {
  expect(heard("http://pc-a", "C:/plain", { why: "no_repository" })).toBe(true);
  expect(isOutside("http://pc-a", "C:/plain")).toBe(true);
  expect(isOutside("http://pc-b", "C:/plain")).toBe(false);
  expect(isOutside("http://pc-a", "C:/plain/below")).toBe(false);
});

it("forgets it once the folder has changes to show, as after git init", () => {
  heard("http://pc-a", "C:/init", OUTSIDE);
  expect(heard("http://pc-a", "C:/init", some)).toBe(false);
  expect(isOutside("http://pc-a", "C:/init")).toBe(false);
});

it("learns nothing from another refusal or from no answer at all", () => {
  for (const answer of [{ why: "connection" }, { why: "not_found" }, { why: "no_commit" }, { why: "git_unavailable" }, null]) heard("http://pc-a", "C:/other", answer);
  expect(isOutside("http://pc-a", "C:/other")).toBe(false);
  heard("http://pc-a", "C:/kept", OUTSIDE);
  // a read again that got no answer stops as well: what was known still holds
  expect(heard("http://pc-a", "C:/kept", { why: "connection" })).toBe(true);
  expect(heard("http://pc-a", "C:/kept", null)).toBe(true);
  expect(isOutside("http://pc-a", "C:/kept")).toBe(true);
});

it("keeps nothing for a pane whose folder is not known yet", () => {
  expect(heard("http://pc-a", "", OUTSIDE)).toBe(false);
  expect(isOutside("http://pc-a", "")).toBe(false);
});

it("tells a press to read again from an effect that runs again for another reason", () => {
  const again = askedAgain(0);
  expect(again(0)).toBe(false);
  expect(again(0)).toBe(false);
  expect(again(1)).toBe(true);
  expect(again(1)).toBe(false);
  // the folder box counts the files made in it too: any other number is a new read
  expect(again(3)).toBe(true);
});
