import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateNextReview } from '../src/services/sm2.js';
test('первое успешное повторение назначается через один день',()=>{const r=calculateNextReview({grade:4});assert.equal(r.intervalDays,1);assert.equal(r.repetitionCount,1);});
test('второе успешное повторение назначается через шесть дней',()=>{const r=calculateNextReview({grade:4,repetitionCount:1,intervalDays:1});assert.equal(r.intervalDays,6);assert.equal(r.repetitionCount,2);});
test('ошибка сбрасывает серию повторений',()=>{const r=calculateNextReview({grade:1,repetitionCount:4,intervalDays:20});assert.equal(r.intervalDays,1);assert.equal(r.repetitionCount,0);});
test('оценка вне диапазона отклоняется',()=>{assert.throws(()=>calculateNextReview({grade:8}),/от 0 до 5/);});
