import { describe, it, expect } from 'vitest';
import { ORDER_STAGES, statusForStage, stageLabel, nextOrderStage } from '../types';

describe('nextOrderStage', () => {
  it('advances one step at a time through the whole pipeline', () => {
    for (let i = 0; i < ORDER_STAGES.length - 1; i++) {
      expect(nextOrderStage(ORDER_STAGES[i].key)).toBe(ORDER_STAGES[i + 1].key);
    }
  });

  it('stays on the final stage once delivered', () => {
    const last = ORDER_STAGES[ORDER_STAGES.length - 1].key;
    expect(nextOrderStage(last)).toBe(last);
  });
});

describe('statusForStage', () => {
  it('is "pending" for the earliest two stages', () => {
    expect(statusForStage('booked')).toBe('pending');
    expect(statusForStage('pickup_assigned')).toBe('pending');
  });

  it('is "completed" only once delivered', () => {
    expect(statusForStage('delivered')).toBe('completed');
  });

  it('is "in_progress" for every stage in between', () => {
    const middleStages = ORDER_STAGES.slice(2, -1).map((s) => s.key);
    for (const stage of middleStages) {
      expect(statusForStage(stage)).toBe('in_progress');
    }
  });
});

describe('stageLabel', () => {
  it('returns the human-readable label for a known stage', () => {
    expect(stageLabel('booked')).toBe('Order Confirmed');
    expect(stageLabel('delivered')).toBe('Delivered');
  });
});
