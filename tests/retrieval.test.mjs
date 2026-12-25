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
test('draft respects per-item points, photo instructions and unfamiliar details', () => {
  const prompt='Сроки молока 40 баллов, фото обязательно, температура холодильника 25 баллов, форма бариста 10 баллов без фото';
  for (const {items} of [suggest(prompt),splitNotes(prompt)]) {
    assert.equal(items.length,3);
    assert.deepEqual(items.map(i=>[i.points,i.photo]),[[40,true],[25,false],[10,false]]);
    assert.match(items[0].q,/Молоко/);
    assert.match(items[1].q,/Температура/);
    assert.match(items[2].q,/Бариста/);
  }
  assert.equal(suggest('Сроки молока 40 баллов с фото').items[0].photo,true);
  assert.equal(suggest('контроль пломб').items[0].q,'контроль пломб');
  assert.equal(splitNotes('температура холодильника до 4,5 °C с фото').items[0].q,'температура холодильника до 4,5 °C');
});
