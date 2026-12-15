import { expect, it } from 'vitest';
import { computeCalmState } from '../../src/newtab/components/CalmMode.jsx';

it('computes 60s countdown and 4s in / 6s out breath cycle', () => {
  expect(computeCalmState(0)).toEqual({ completed: false, countdown: '1:00', breathKey: 'breathIn' });
  expect(computeCalmState(4000)).toEqual({ completed: false, countdown: '0:56', breathKey: 'breathOut' });
  expect(computeCalmState(10000)).toEqual({ completed: false, countdown: '0:50', breathKey: 'breathIn' });
  expect(computeCalmState(59000)).toEqual({ completed: false, countdown: '0:01', breathKey: 'breathOut' });
  expect(computeCalmState(60000)).toEqual({ completed: true, countdown: '0:00', breathKey: 'breathOut' });
});

