import assert from "node:assert/strict";
import test from "node:test";
import { translate } from "./translations.ts";

test("translates client portal labels for supported languages", () => {
  assert.equal(translate("Settings", "fr"), "Paramètres");
  assert.equal(translate("Settings", "sw"), "Mipangilio");
  assert.equal(translate("Settings", "ar"), "الإعدادات");
});

test("keeps English and unknown language strings readable", () => {
  assert.equal(translate("Settings", "en"), "Settings");
  assert.equal(translate("Not translated", "fr"), "Not translated");
  assert.equal(translate("Settings", "unknown"), "Settings");
});
