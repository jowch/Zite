import { test } from "node:test";
import assert from "node:assert/strict";
import { type CitedLink, citationAt, citationChange, newLink, relocate, sameTarget } from "../src/citing.ts";

const A = "[Lee, 2019, p. 12](zotero://select/library/items/UJJS8NPL)";
const B = "[my \\[own\\] words](zotero://select/groups/4473385/items/ABCD1234?annotation=HLFOLD01)";
const C = "[Kim, 2020](zotero://select/library/items/L4XYR7PD)";
const NEW = newLink({ groupId: null, key: "NEWPAPER" }, undefined, "Ng [x], 2021");

/** The text once the citation at the offset has the links that edit returns */
function edited(text: string, offset: number, edit: (links: CitedLink[]) => CitedLink[]): string {
  const open = citationAt(text, offset)!;
  const change = citationChange(text, open, edit([...open.links]));
  return change ? text.slice(0, change.from) + change.text + text.slice(change.to) : text;
}

test("citationAt finds the citation that a link written there would join", () => {
  const text = `See ${A} ${B} , or\n${C}`;
  const from = text.indexOf(A);
  const to = text.indexOf(B) + B.length;
  for (const offset of [from - 1, from, from + 3, from + 40, from + A.length, to, to + 1]) {
    assert.equal(citationAt(text, offset)?.links.length, 2, `at ${offset}`);
  }
  assert.equal(citationAt(text, from - 2), null, "a word in between");
  assert.equal(citationAt(text, to + 2), null, "a comma in between");
  assert.equal(citationAt(text, text.indexOf(C) - 1), null, "a line break in between");
  assert.equal(citationAt(text, text.length)?.links.length, 1);
  assert.equal(citationAt("```\n" + A + "\n```", 10), null, "code");
});

test("citationAt with a selection finds the citation it cuts a link of", () => {
  const text = `See ${A} ${B} here.`;
  const from = text.indexOf(A);
  const to = text.indexOf(B) + B.length;
  const middle = from + A.length;
  assert.equal(citationAt(text, from + 1, from + 4)?.links.length, 2, "a word of the link text");
  assert.equal(citationAt(text, 0, from + 4)?.links.length, 2, "ends in a link");
  assert.equal(citationAt(text, middle - 3, text.length)?.links.length, 2, "starts in a link");
  assert.equal(citationAt(text, from, to), null, "the whole citation");
  assert.equal(citationAt(text, from, middle), null, "a whole link");
  assert.equal(citationAt(text, 0, 3), null, "a word before it");
});

test("the links that stay keep their exact source", () => {
  const text = `See ${A} ${B} ${C}, so.`;
  assert.equal(edited(text, 6, (l) => l), text);
  assert.equal(edited(text, 6, ([a, b, c]) => [c, a, b]), `See ${C} ${A} ${B}, so.`);
  assert.equal(edited(text, 6, ([a, b]) => [a, b, NEW]), `See ${A} ${B} [Ng \\[x\\], 2021](zotero://select/library/items/NEWPAPER), so.`);
});

test("spacing between links is left alone when nothing changes", () => {
  const text = `${A}${B}  ${C}`;
  assert.equal(citationChange(text, citationAt(text, 0)!, citationAt(text, 0)!.links), null);
});

test("removing every link takes one space with it", () => {
  const none = () => [];
  assert.equal(edited(`One ${A}.`, 5, none), "One.");
  assert.equal(edited(`One ${A} two`, 5, none), "One two");
  assert.equal(edited(`One ${A}[[Two]]`, 5, none), "One [[Two]]");
  assert.equal(edited(`${A} two`, 0, none), "two");
  assert.equal(edited(`One ${A}\ntwo`, 5, none), "One\ntwo");
  assert.equal(edited(`One ${A}`, 5, none), "One");
  assert.equal(edited(`**One ${A}** two`, 7, none), "**One** two");
  assert.equal(edited(`==One ${A}==`, 7, none), "==One==");
  assert.equal(edited(`One **${A} two** z`, 8, none), "One **two** z");
  assert.equal(edited(`x (${A} and y)`, 5, none), "x (and y)");
  assert.equal(edited(`**bold**${A} two`, 10, none), "**bold** two");
  assert.equal(edited(`One ${A}*two*`, 5, none), "One *two*");
  assert.equal(edited(`- ${A}\n- b`, 3, none), "- \n- b");
  assert.equal(edited(`- ${A} two`, 3, none), "- two");
  assert.equal(edited(A, 0, none), "");
  // The space after a list, task, heading or quote marker stays.
  for (const mark of ["- ", "12. ", "- [ ] ", "## ", "> ", "> * "]) assert.equal(edited(`a\n${mark}${A}, so`, mark.length + 4, none), `a\n${mark}, so`);
});

test("a paper and its highlight are different targets", () => {
  const item = { groupId: null, key: "UJJS8NPL" };
  assert.ok(sameTarget(newLink(item, undefined, "a"), newLink(item, undefined, "b")));
  assert.ok(!sameTarget(newLink(item, undefined, "a"), newLink(item, "HLFOLD01", "a")));
  assert.ok(!sameTarget(newLink(item, undefined, "a"), newLink({ ...item, groupId: "1" }, undefined, "a")));
});

test("relocate follows a citation that moved, and gives up when it can't tell which it is", () => {
  const open = citationAt(`See ${A} ${B}.`, 6)!;
  const moved = `New. See ${A} ${B}.`;
  assert.equal(relocate(moved, open)?.from, moved.indexOf(A));
  assert.equal(relocate(`New. See ${A}.`, open), null, "it changed");
  assert.equal(relocate(`${A} ${B}, ${A} ${B}`, open), null, "there are two now");

  assert.equal(relocate(`See ${A} ${B} ${C}.`, open), null, "it gained a link at the end");
  assert.equal(relocate(`See ${C} ${A} ${B}.`, open), null, "it gained a link at the start");
  assert.equal(relocate(`\`See ${A} ${B}.\``, open), null, "it is code now");

  const two = `First ${A}.\nSecond ${A}.`;
  const [first, second] = [citationAt(two, two.indexOf(A))!, citationAt(two, two.lastIndexOf(A))!];
  assert.equal(relocate(two, second)?.from, second.from, "nothing changed");
  const both = `New.\n${two}\nMore.`;
  assert.equal(relocate(both, first)?.from, both.indexOf(A));
  assert.equal(relocate(both, second)?.from, both.lastIndexOf(A));
  const swapped = `Second ${A}.\nFirst ${A}.`;
  assert.equal(relocate(swapped, first)?.from, swapped.lastIndexOf(A), "the lines changed places");
  assert.equal(relocate(swapped, second)?.from, swapped.indexOf(A));
  assert.equal(relocate(`Second ${A}.`, first), null, "only the other one is left");
  assert.equal(relocate(`Third ${A}.\nSecond ${A}.`, first), null, "its line changed");
  const oneLine = citationAt(`Alpha ${A}. Beta ${A}.`, 6)!;
  assert.equal(relocate(`Beta ${A}. Alpha ${A}.`, oneLine), null, "swapped within the line");
  const same = citationAt(`${A}\n${A}`, 0)!;
  assert.equal(relocate(`${A}\n${A}\nMore.`, same), null, "two lines alike");
});

test("removing every link takes the marks and brackets that held only the citation", () => {
  const without = (text: string) => edited(text, text.indexOf(A) + 3, () => []);
  assert.equal(without(`One **${A}** two`), "One two");
  assert.equal(without(`One (*${A}*).`), "One.");
  assert.equal(without(`One\n\n**${A}**\n\ntwo`), "One\n\n\n\ntwo");
  assert.equal(without(A), "");
  assert.equal(without(`x (**${A}** and y)`), "x (and y)");
  assert.equal(without(`"**${A}**" x`), '"" x');
  assert.equal(without(`One^[${A}] two`), "One two");
  assert.equal(without(`[${A}](http://x.y) z`), "[](http://x.y) z");
  assert.equal(without(`word(${A}).`), "word.");
  assert.equal(without(`One ***${A}** two* z`), "One *two* z");
  assert.equal(without(`One (see ${A}) two`), "One (see) two");
  assert.equal(without(`One **bold ${A}** two`), "One **bold** two");
  assert.equal(without(`**a**${A}*b*`), "**a***b*");
  assert.equal(without(`==a==${A}==b==`), "==a====b==");
});
