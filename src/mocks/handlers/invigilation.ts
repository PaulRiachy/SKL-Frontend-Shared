// §6k Invigilation (Exams.md swap endpoints; C37 ADR-045, reworked in C44).
// - mine: the caller's paper tasks and duties by date; a duty carries its latest swap (short form) or null.
//   A swap shows on both duties it names (the requester's and the colleague's); cancelled ones are gone.
// - swapCandidates: colleagues with the duties the caller can take in exchange (not the co-invigilator, not a duty
//   already held by an open request).
// - requestSwap: a swap is duty for duty. 201 pending, both approvals pending, revision 1. 409 EXAM_CONFLICT if one of the
//   two duties is in an open request; 422 reason required (≤ 1000), unknown colleague or duty.
// - updateSwap: owner only, pending only (409 EXAM_CONFLICT); resets both approvals, revision + 1. 404 for someone else's.
// - mySwaps / swapDetail: participants only (detail 404 otherwise).
// - decideSwap: only the requested colleague (403 EXAM_FORBIDDEN); pending and the same revision, else 409 EXAM_CONFLICT.
//   Approving makes the colleague's side approved; the coordinator still decides in the CMS (not modelled), so the
//   request stays pending. Refusing closes it as rejected.
// - cancelSwap: owner only (403 EXAM_FORBIDDEN), pending only (409 EXAM_CONFLICT).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import { SWAP_REASON_MAX, type InvigilationDuty, type SwapDuty, type SwapRequest } from '../../api/types/exams';
import { withCaller } from '../auth';
import { db, nextId } from '../db';
import { listOrEmpty } from '../scenarios';
import type { SeedDuty, SeedSwap } from '../seed/examsTeacher';
import type { SeedUser } from '../seed/types';

const swapDuty = (id: string): SwapDuty => {
  const d = db.duties.find(x => x.dutyId === id);
  return { dutyId: id, date: d?.date ?? '', start: d?.start ?? '', end: d?.end ?? '', room: d?.room ?? '' };
};

const swapOf = (s: SeedSwap): SwapRequest => ({
  id: s.id,
  dutyId: s.dutyId,
  requesterId: s.requesterId,
  replacementDutyId: s.replacementDutyId,
  replacementTeacherId: s.replacementTeacherId,
  reason: s.reason,
  status: s.status,
  colleagueApproval: s.colleagueApproval,
  coordinatorApproval: s.coordinatorApproval,
  revision: s.revision,
  requestedAt: s.requestedAt,
  colleagueDecidedAt: s.colleagueDecidedAt,
  resolvedAt: s.resolvedAt,
  duty: swapDuty(s.dutyId),
  replacementDuty: swapDuty(s.replacementDutyId),
});

const isParticipant = (s: SeedSwap, user: SeedUser) => s.requesterId === user.id || s.replacementTeacherId === user.id;

/** Duties held by an open request (either side), except the ones of `exceptSwapId`. */
const reservedDuties = (exceptSwapId?: string) =>
  new Set(db.swaps.filter(s => s.status === 'pending' && s.id !== exceptSwapId).flatMap(s => [s.dutyId, s.replacementDutyId]));

function checkBody(
  user: SeedUser,
  duty: SeedDuty,
  body: { replacementTeacherId?: unknown; replacementDutyId?: unknown; reason?: unknown },
  exceptSwapId?: string,
): MockResult<never> | null {
  const errors: Record<string, string[]> = {};
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!reason || reason.length > SWAP_REASON_MAX) {
    errors.reason = [`Reason is required (max ${SWAP_REASON_MAX})`];
  }
  const colleague = db.users.find(u => u.id === body.replacementTeacherId && u.roles.includes('teacher'));
  if (!colleague || colleague.id === user.id || colleague.displayName === duty.coInvigilator) {
    errors.replacementTeacherId = ['Pick a colleague'];
  }
  const theirs = db.duties.find(d => d.dutyId === body.replacementDutyId && d.teacherId === colleague?.id);
  if (!theirs) {
    errors.replacementDutyId = ['Pick one of the colleague’s duties'];
  }
  if (Object.keys(errors).length > 0) {
    return problem(422, 'INVALID_FIELDS', 'Check the form', errors);
  }
  const reserved = reservedDuties(exceptSwapId);
  if (reserved.has(duty.dutyId) || reserved.has(theirs!.dutyId)) {
    return problem(409, 'EXAM_CONFLICT', 'One of the duties is already in an open swap request');
  }
  return null;
}

export function registerInvigilationHandlers(): void {
  registerMockHandler(endpoints.invigilation.mine, req =>
    withCaller(req, user => {
      if (!user.roles.includes('teacher')) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      const duties: InvigilationDuty[] = db.duties
        .filter(d => d.teacherId === user.id && d.termId === termId)
        .sort((a, b) => (a.date === b.date ? a.start.localeCompare(b.start) : a.date.localeCompare(b.date)))
        .map(d => {
          const swap = [...db.swaps].reverse().find(s => s.status !== 'cancelled' && (s.dutyId === d.dutyId || s.replacementDutyId === d.dutyId));
          const short = swap ? { id: swap.id, status: swap.status, colleagueApproval: swap.colleagueApproval, coordinatorApproval: swap.coordinatorApproval, revision: swap.revision } : null;
          return { dutyId: d.dutyId, date: d.date, start: d.start, end: d.end, exam: d.exam, room: d.room, coInvigilator: d.coInvigilator, swap: short };
        });
      const paperTasks = db.paperTasks
        .filter(t => t.teacherId === user.id)
        .map(({ teacherId: _t, ...task }) => task);
      return { body: { paperTasks: listOrEmpty(req, paperTasks), duties: listOrEmpty(req, duties) } };
    }),
  );

  registerMockHandler(endpoints.invigilation.swapCandidates, req =>
    withCaller(req, user => {
      const duty = db.duties.find(d => d.dutyId === String(req.path.dutyId) && d.teacherId === user.id);
      if (!duty) {
        return problem(404, 'NOT_FOUND', 'Duty not found');
      }
      // The caller's own open request on this duty is being edited, so its duties stay on offer.
      const own = db.swaps.find(x => x.status === 'pending' && x.dutyId === duty.dutyId && x.requesterId === user.id);
      const reserved = reservedDuties(own?.id);
      const items = reserved.has(duty.dutyId)
        ? []
        : db.users
            .filter(u => u.roles.includes('teacher') && u.id !== user.id && u.displayName !== duty.coInvigilator)
            .map(u => ({
              teacherId: u.id,
              name: u.displayName,
              duties: db.duties.filter(d => d.teacherId === u.id && !reserved.has(d.dutyId)).map(d => swapDuty(d.dutyId)),
            }))
            .filter(c => c.duties.length > 0);
      return { body: { items: listOrEmpty(req, items) } };
    }),
  );

  registerMockHandler(endpoints.invigilation.requestSwap, req =>
    withCaller(req, user => {
      const duty = db.duties.find(d => d.dutyId === String(req.path.dutyId) && d.teacherId === user.id);
      if (!duty) {
        return problem(404, 'NOT_FOUND', 'Duty not found');
      }
      const bad = checkBody(user, duty, req.body);
      if (bad) {
        return bad;
      }
      const swap: SeedSwap = {
        id: nextId('swap'),
        dutyId: duty.dutyId,
        requesterId: user.id,
        replacementDutyId: req.body.replacementDutyId,
        replacementTeacherId: req.body.replacementTeacherId,
        reason: req.body.reason.trim(),
        status: 'pending',
        colleagueApproval: 'pending',
        coordinatorApproval: 'pending',
        revision: 1,
        requestedAt: new Date().toISOString(),
        colleagueDecidedAt: null,
        resolvedAt: null,
      };
      db.swaps.push(swap);
      return { status: 201, body: swapOf(swap) };
    }),
  );

  registerMockHandler(endpoints.invigilation.updateSwap, req =>
    withCaller(req, user => {
      const swap = db.swaps.find(s => s.id === String(req.path.id) && s.requesterId === user.id);
      if (!swap) {
        return problem(404, 'NOT_FOUND', 'Swap request not found');
      }
      if (swap.status !== 'pending') {
        return problem(409, 'EXAM_CONFLICT', 'Only a pending request can be changed');
      }
      const duty = db.duties.find(d => d.dutyId === swap.dutyId);
      const bad = duty ? checkBody(user, duty, req.body, swap.id) : problem(404, 'NOT_FOUND', 'Duty not found');
      if (bad) {
        return bad;
      }
      swap.replacementTeacherId = req.body.replacementTeacherId;
      swap.replacementDutyId = req.body.replacementDutyId;
      swap.reason = req.body.reason.trim();
      swap.colleagueApproval = 'pending';
      swap.coordinatorApproval = 'pending';
      swap.colleagueDecidedAt = null;
      swap.revision += 1;
      return { body: swapOf(swap) };
    }),
  );

  registerMockHandler(endpoints.invigilation.mySwaps, req =>
    withCaller(req, user => {
      if (!user.roles.includes('teacher')) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const newest = (a: SeedSwap, b: SeedSwap) => b.requestedAt.localeCompare(a.requestedAt);
      const mine = db.swaps.filter(s => isParticipant(s, user));
      return {
        body: {
          incoming: listOrEmpty(req, mine.filter(s => s.replacementTeacherId === user.id).sort(newest).map(swapOf)),
          outgoing: listOrEmpty(req, mine.filter(s => s.requesterId === user.id).sort(newest).map(swapOf)),
        },
      };
    }),
  );

  registerMockHandler(endpoints.invigilation.swapDetail, req =>
    withCaller(req, user => {
      const swap = db.swaps.find(s => s.id === String(req.path.id) && isParticipant(s, user));
      return swap ? { body: swapOf(swap) } : problem(404, 'NOT_FOUND', 'Swap request not found');
    }),
  );

  registerMockHandler(endpoints.invigilation.decideSwap, req =>
    withCaller(req, user => {
      const swap = db.swaps.find(s => s.id === String(req.path.id) && isParticipant(s, user));
      if (!swap) {
        return problem(404, 'NOT_FOUND', 'Swap request not found');
      }
      if (swap.replacementTeacherId !== user.id) {
        return problem(403, 'EXAM_FORBIDDEN', 'Only the requested colleague can decide');
      }
      if (typeof req.body.approved !== 'boolean' || !Number.isInteger(req.body.revision)) {
        return problem(400, 'INVALID_FIELDS', 'Send approved and revision');
      }
      if (swap.status !== 'pending' || swap.revision !== req.body.revision) {
        return problem(409, 'EXAM_CONFLICT', 'The request changed or is closed');
      }
      swap.colleagueDecidedAt = new Date().toISOString();
      swap.colleagueApproval = req.body.approved ? 'approved' : 'rejected';
      if (!req.body.approved) {
        swap.status = 'rejected';
        swap.resolvedAt = swap.colleagueDecidedAt;
      }
      return { body: swapOf(swap) };
    }),
  );

  registerMockHandler(endpoints.invigilation.cancelSwap, req =>
    withCaller(req, user => {
      const swap = db.swaps.find(s => s.id === String(req.path.id) && isParticipant(s, user));
      if (!swap) {
        return problem(404, 'NOT_FOUND', 'Swap request not found');
      }
      if (swap.requesterId !== user.id) {
        return problem(403, 'EXAM_FORBIDDEN', 'Only the request owner can cancel');
      }
      if (swap.status !== 'pending') {
        return problem(409, 'EXAM_CONFLICT', 'Only a pending request can be cancelled');
      }
      swap.status = 'cancelled';
      swap.resolvedAt = new Date().toISOString();
      return { body: swapOf(swap) };
    }),
  );
}
