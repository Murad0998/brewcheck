import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggest, splitNotes } from '../src/catalog.mjs';
test('top question matches ten reference phrases from café routines', () => {
  const examples = [['сроки годности молока', 'годности'], ['протереть столы и стойку', 'Столы'], ['форма и бейджи персонала', 'бейджем'], ['проверить температуру холодильника', 'Температура'], ['закрытие кассы', 'закрыта'], ['мыло в санузле', 'мыло'], ['приветствие гостя', 'приветствуют'], ['кофемашина и паровая трубка', 'Кофемашина'], ['наличие ценников', 'ценники'], ['время вскрытия сливок', 'вскрытия']];
  for (const [text, expected] of examples) assert.ok(suggest(text).items[0].q.includes(expected), text);
});
test('unfamiliar fragments stay visible, confident duplicates are folded', () => {
  const {
    items,
    review
  } = splitNotes('сроки годности молока, сроки годности молока; зонт');
  assert.equal(items.length, 2);
  assert.deepEqual(review, ['зонт']);
});
