import test from 'node:test';
import assert from 'node:assert/strict';
import { modulePerformance, aggregatePerformance } from './performance.js';

test('performance formula keeps positive, zero and negative raw values', () => {
  assert.equal(modulePerformance(3, 1), 66.67);
  assert.equal(modulePerformance(3, 3), 0);
  assert.equal(modulePerformance(2, 4), -100);
  assert.equal(modulePerformance(2, 6), -200);
});

test('performance aggregation uses summed estimate and actual, not averaged percentages', () => {
  const result = aggregatePerformance([
    { status: 'Complete', estimated_hours: 3, actual_hours: 1 },
    { status: 'Complete', estimated_hours: 2, actual_hours: 4 },
  ]);
  assert.equal(result.completed_modules, 2);
  assert.equal(result.total_estimated_hours, 5);
  assert.equal(result.total_actual_hours, 5);
  assert.equal(result.performance, 0);
});

test('incomplete, zero-actual and zero-estimate modules are excluded', () => {
  const result = aggregatePerformance([
    { status: 'In Progress', estimated_hours: 3, actual_hours: 1 },
    { status: 'Complete', estimated_hours: 3, actual_hours: 0 },
    { status: 'Complete', estimated_hours: 0, actual_hours: 2 },
    { status: 'Complete', estimated_hours: 2, actual_hours: 1 },
  ]);
  assert.equal(result.completed_modules, 1);
  assert.equal(result.performance, 50);
});
