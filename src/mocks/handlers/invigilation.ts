// §6k Invigilation (spec-exams.md #57, #59–#61; screens #72, #74; C37, ADR-045).
// - mine: the caller's paper tasks and duties by date; each duty carries its latest swap request (or null).
// - swapCandidates: every other teacher except the co-invigilator.
// - requestSwap: 201 pending, both approvals pending. 409 SWAP_PENDING if one is open; 422 reason ≤ 200 / unknown colleague.
// - updateSwap: owner only, pending only (409 SWAP_CLOSED); resets both approvals. 404 for someone else's request.
// The colleague and the coordinator approve in the CMS (not modelled): a request stays pending.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import { SWAP_REASON_MAX, type InvigilationDuty, type SwapRequest } from '../../api/types/exams';
import { withCaller } from '../auth';
import { db, find, nextId } from '../db';
import { listOrEmpty } from '../scenarios';
import type { SeedSwap } from '../seed/examsTeacher';
import type { SeedUser } from '../seed/types';

const swapOf = (s: SeedSwap): SwapRequest => ({
  id: s.id,
  replacementTeacherId: s.replacementTeacherId,
  replacementName: find.user(s.replacementTeacherId)?.displayName ?? s.replacementTeacherId,
  reason: s.reason,
  status: s.status,
  colleagueApproval: s.colleagueApproval,
  coordinatorApproval: s.coordinatorApproval,
});

function checkBody(user: SeedUser, duty: { coInvigilator: string | null } | null, body: { replacementTeacherId?: unknown; reason?: unknown }): MockResult<never> | null {
  const errors: Record<string, string[]> = {};
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!reason || reason.length > SWAP_REASON_MAX) {
    errors.reason = [`Reason is required (max ${SWAP_REASON_MAX})`];
  }
  const colleague = db.users.find(u => u.id === body.replacementTeacherId && u.roles.includes('teacher'));
  if (!colleague || colleague.id === user.id || colleague.displayName === duty?.coInvigilator) {
    errors.replacementTeacherId = ['Pick a colleague'];
  }
  return Object.keys(errors).length > 0 ? problem(422, 'INVALID_FIELDS', 'Check the form', errors) : null;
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
          const swap = [...db.swaps].reverse().find(s => s.dutyId === d.dutyId && s.teacherId === user.id);
          return { dutyId: d.dutyId, date: d.date, start: d.start, end: d.end, exam: d.exam, room: d.room, coInvigilator: d.coInvigilator, swap: swap ? swapOf(swap) : null };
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
      const items = db.users
        .filter(u => u.roles.includes('teacher') && u.id !== user.id && u.displayName !== duty.coInvigilator)
        .map(u => ({ teacherId: u.id, name: u.displayName }));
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
      if (db.swaps.some(s => s.dutyId === duty.dutyId && s.status === 'pending')) {
        return problem(409, 'SWAP_PENDING', 'A swap request is already open for this duty');
      }
      const swap: SeedSwap = {
        id: nextId('swap'),
        dutyId: duty.dutyId,
        teacherId: user.id,
        replacementTeacherId: req.body.replacementTeacherId,
        reason: req.body.reason.trim(),
        status: 'pending',
        colleagueApproval: 'pending',
        coordinatorApproval: 'pending',
      };
      db.swaps.push(swap);
      return { status: 201, body: swapOf(swap) };
    }),
  );

  registerMockHandler(endpoints.invigilation.updateSwap, req =>
    withCaller(req, user => {
      const swap = db.swaps.find(s => s.id === String(req.path.id) && s.teacherId === user.id);
      if (!swap) {
        return problem(404, 'NOT_FOUND', 'Swap request not found');
      }
      if (swap.status !== 'pending') {
        return problem(409, 'SWAP_CLOSED', 'Only a pending request can be changed');
      }
      const duty = db.duties.find(d => d.dutyId === swap.dutyId) ?? null;
      const bad = checkBody(user, duty, req.body);
      if (bad) {
        return bad;
      }
      swap.replacementTeacherId = req.body.replacementTeacherId;
      swap.reason = req.body.reason.trim();
      swap.colleagueApproval = 'pending';
      swap.coordinatorApproval = 'pending';
      return { body: swapOf(swap) };
    }),
  );
}
