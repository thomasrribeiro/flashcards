import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveReview } from '../storage/local-store.js';
import { recordReviewLocally } from './habit-client.js';
import { cleanup, getState, gradeCard, revealAnswer, startTodaySession } from './study-session.js';

vi.mock('../storage/local-store.js', () => ({ saveReview: vi.fn() }));
vi.mock('./habit-client.js', () => ({ recordReviewLocally: vi.fn() }));
vi.mock('../cards/markdown.js', () => ({
    renderCardFront: () => '',
    renderCardBack: () => ''
}));

function entry(hash) {
    return { card: { hash, type: 'basic' }, cardHash: hash, fsrsCard: null };
}

describe('grading a revealed card', () => {
    beforeEach(() => {
        vi.stubGlobal('document', {
            getElementById: () => ({ classList: { add() {}, remove() {} }, style: {} })
        });
    });

    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
        vi.unstubAllGlobals();
    });

    it('ignores another grade after the last card', async () => {
        const complete = vi.fn();
        startTodaySession([entry('a')], complete);
        revealAnswer();
        await gradeCard(3);
        await gradeCard(1);

        expect(saveReview).toHaveBeenCalledTimes(1);
        expect(recordReviewLocally).toHaveBeenCalledTimes(1);
        expect(complete).toHaveBeenCalledTimes(1);
        expect(getState()).toMatchObject({ isRevealed: false, reviewedCount: 1 });
    });

    it('advances only once if a second grade arrives before the save finishes', async () => {
        let finish;
        saveReview.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        startTodaySession([entry('a'), entry('b')]);
        revealAnswer();
        const first = gradeCard(3);
        const second = gradeCard(2);
        finish();
        await Promise.all([first, second]);

        expect(saveReview).toHaveBeenCalledTimes(1);
        expect(getState()).toMatchObject({ currentCard: { hash: 'b' }, reviewedCount: 1 });
    });
});
