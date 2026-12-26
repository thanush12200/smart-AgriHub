import test from 'node:test';
import assert from 'node:assert/strict';
import { readForest } from '../src/demo/forest.js';
import { roundLikePython } from '../src/demo/rounding.js';
import { readJson } from './helpers.js';

const shownOnTheWebsite = readJson('../src/data/modelAccuracy.json').models;
const largest = (numbers) => numbers.indexOf(Math.max(...numbers));

// Both files are written by ml-service/scripts/export_for_browser.py.
for (const [name, title] of [['crop', 'Crop recommendation'], ['fertilizer', 'Fertilizer prediction']]) {
  const forest = readForest(readJson(`../src/demo/models/${name}.json`));
  const rows = readJson(`./python/${name}.json`);

  test(`${name}: same class and same probabilities as scikit-learn`, () => {
    assert.ok(rows.length >= 300, `only ${rows.length} rows`);
    for (const { input, probabilities } of rows) {
      const expected = forest.classes.map((label) => probabilities[label] ?? 0);
      const answer = forest.probabilities(input);
      assert.equal(largest(answer), largest(expected), JSON.stringify(input));
      answer.forEach((share, at) =>
        assert.ok(Math.abs(share - expected[at]) < 1e-8, `${forest.classes[at]} for ${JSON.stringify(input)}`)
      );
    }
  });

  test(`${name}: the accuracy on the website is the accuracy of this forest`, () => {
    const { accuracy, tested } = shownOnTheWebsite.find((model) => model.name === title);
    const unseen = rows.filter((row) => row.label);
    const right = unseen.filter((row) => forest.classes[largest(forest.probabilities(row.input))] === row.label);
    assert.equal(unseen.length, tested);
    assert.equal(roundLikePython(right.length / unseen.length, 4), accuracy);
  });
}
