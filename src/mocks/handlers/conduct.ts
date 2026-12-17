// §6o Conduct notes handler (spec-conduct.md #87, spec-screens #20). Students see their own notes, parents
// their linked children's (403 NOT_LINKED otherwise). The summary covers the whole term (detentions count
// as warnings); `acknowledged`/`replySent` go to parents only.
// Parents acknowledge (#90: 204, repeatable, 400 for a positive note) and reply (#91: the text goes into the
// conversation with the teacher who wrote the note, and the note is acknowledged; 409 for a positive note, the Idempotency-Key replays).
// Teacher (C36, ADR-044): forClass (#88) lists the caller's own notes plus every staff note about students of
// a class they are homeroom teacher of, optionally for one class (403 CLASS_NOT_ASSIGNED). create (#89) writes
// to `db.conductNotes`, so the student, parent, agenda and badges see it at once; 422 field errors.
import { endpoints } from "../../api/endpoints";
import { problem, registerMockHandler } from "../../api/transport/mockRegistry";
import {
  CONDUCT_REPLY_MAX,
  CONDUCT_TEXT_MAX,
  CONDUCT_TYPES,
  type ConductClassNotes,
  type ConductCreateRequest,
  type ConductNote,
  type ConductNoteType,
  type ConductNotes,
  type ConductReplyResponse,
  type TeacherConductNote,
} from "../../api/types/conduct";
import { beirutDay } from "../../utils/dates";
import { withCaller } from "../auth";
import { mockClock } from "../clock";
import { db, find, nextId } from "../db";
import { isEmpty, listOrEmpty } from "../scenarios";
import type { SeedConductNote } from "../seed/conduct";
import type { SeedUser } from "../seed/types";
import { accessStudent, staffShortName } from "./access";
import { messageTeacher } from "./messaging";

function toNote(n: SeedConductNote, forParent: boolean): ConductNote {
  return {
    id: n.id,
    type: n.type,
    category: n.category,
    text: n.text,
    by: {
      name: staffShortName(n.byUserId),
      role: n.byUserId === "office" ? "office" : "teacher",
    },
    date: n.date,
    parentNotified: n.parentNotified,
    acknowledged: forParent ? n.acknowledged : null,
    replySent: forParent ? n.replySent : null,
  };
}

/** The note a parent may act on: 403 for other roles and other families, 404 unknown. */
function parentNote(
  user: SeedUser,
  id: string
):
  | { ok: true; note: SeedConductNote }
  | { ok: false; error: ReturnType<typeof problem> } {
  if (!user.roles.includes("parent")) {
    return { ok: false, error: problem(403, "FORBIDDEN", "Parents only") };
  }
  const note = db.conductNotes.find((n) => n.id === id);
  if (!note) {
    return {
      ok: false,
      error: problem(404, "NOT_FOUND", "Unknown conduct note"),
    };
  }
  const access = accessStudent(user, note.studentId);
  return access.ok ? { ok: true, note } : access;
}

// ---- teacher side (C36) ---------------------------------------------------------------------------

/** The class a student (a full student or a roster-only row) sits in, and the name to show. */
function studentIn(
  studentId: string
): { classId: string; name: string } | undefined {
  for (const [classId, rows] of Object.entries(db.rosters)) {
    const row = rows.find((r) => r.studentId === studentId);
    if (row) {
      return { classId, name: row.fullName };
    }
  }
  const s = find.student(studentId);
  return s
    ? { classId: s.classId, name: find.user(s.userId)?.fullName ?? studentId }
    : undefined;
}

/** Classes the teacher teaches or is homeroom teacher of. */
function teacherClassIds(user: SeedUser): Set<string> {
  return new Set([
    ...db.teachingAssignments
      .filter((a) => a.teacherId === user.id)
      .map((a) => a.classId),
    ...db.classes
      .filter((c) => c.homeroomTeacherId === user.id)
      .map((c) => c.id),
  ]);
}

function toTeacherNote(n: SeedConductNote): TeacherConductNote {
  const who = studentIn(n.studentId);
  const classId = who?.classId ?? "";
  return {
    ...toNote(n, true),
    studentId: n.studentId,
    studentName: who?.name ?? n.studentId,
    classId,
    className: find.class(classId)?.name ?? "",
    acknowledged: n.acknowledged,
    replySent: n.replySent,
  };
}

// Newest day first; the same day keeps the array order (a note just written was unshifted, so it comes first).
const byNewest = (a: SeedConductNote, b: SeedConductNote) =>
  a.date < b.date ? 1 : a.date > b.date ? -1 : 0;

function registerTeacherConduct(): void {
  registerMockHandler(endpoints.conduct.forClass, (req) =>
    withCaller<ConductClassNotes>(req, (user) => {
      if (!user.roles.includes("teacher")) {
        return problem(403, "FORBIDDEN", "Teachers only");
      }
      const mine = teacherClassIds(user);
      const classId = req.query.classId ? String(req.query.classId) : undefined;
      if (classId && !find.class(classId)) {
        return problem(404, "NOT_FOUND", "Unknown class");
      }
      if (classId && !mine.has(classId)) {
        return problem(
          403,
          "CLASS_NOT_ASSIGNED",
          "You do not teach this class"
        );
      }
      const termId = req.query.termId
        ? String(req.query.termId)
        : db.school.activeTermId;
      const term = db.terms.find((t) => t.termId === termId);
      if (!term) {
        return problem(404, "NOT_FOUND", "Unknown term");
      }
      const rows = listOrEmpty(
        req,
        db.conductNotes.filter((n) => {
          const cls = studentIn(n.studentId)?.classId;
          return (
            n.termId === termId &&
            !!cls &&
            (classId ? cls === classId : mine.has(cls)) &&
            (n.byUserId === user.id ||
              find.class(cls)?.homeroomTeacherId === user.id)
          );
        })
      ).sort(byNewest);
      return {
        body: {
          term: `${term.label} ${db.school.academicYear.replace("-", "–")}`,
          summary: {
            positive: rows.filter((n) => n.type === "positive").length,
            concern: rows.filter((n) => n.type === "concern").length,
            warning: rows.filter(
              (n) => n.type === "warning" || n.type === "detention"
            ).length,
          },
          items: rows.map(toTeacherNote),
        },
      };
    })
  );

  registerMockHandler(
    endpoints.conduct.create,
    (req) =>
      withCaller<TeacherConductNote>(req, (user) => {
        if (!user.roles.includes("teacher")) {
          return problem(403, "FORBIDDEN", "Teachers only");
        }
        const body = (req.body ?? {}) as Partial<ConductCreateRequest>;
        const text = typeof body.text === "string" ? body.text.trim() : "";
        const category =
          typeof body.category === "string" ? body.category.trim() : "";
        const errors: Record<string, string[]> = {};
        if (
          !body.type ||
          !CONDUCT_TYPES.includes(body.type as ConductNoteType)
        ) {
          errors.type = ["Choose a type"];
        }
        if (!category) {
          errors.category = ["Choose a category"];
        }
        if (!text || text.length > CONDUCT_TEXT_MAX) {
          errors.text = [`1 to ${CONDUCT_TEXT_MAX} characters`];
        }
        const who = body.studentId ? studentIn(body.studentId) : undefined;
        if (!body.studentId) {
          errors.studentId = ["Choose a student"];
        }
        if (Object.keys(errors).length) {
          return problem(422, "VALIDATION", "Check the form", errors);
        }
        if (!who) {
          return problem(404, "NOT_FOUND", "Unknown student");
        }
        if (!teacherClassIds(user).has(who.classId)) {
          return problem(
            403,
            "CLASS_NOT_ASSIGNED",
            "You do not teach this student"
          );
        }
        const note: SeedConductNote = {
          id: nextId("cn"),
          studentId: body.studentId as string,
          termId: db.school.activeTermId,
          type: body.type as ConductNoteType,
          category,
          text,
          byUserId: user.id,
          date: beirutDay(mockClock.now()),
          parentNotified: body.notifyParent ?? body.type !== "positive",
          acknowledged: false,
          replySent: false,
        };
        db.conductNotes.unshift(note);
        return { status: 201, body: toTeacherNote(note) };
      }),
    // The documented refusal in the `errors` scenario (spec #89: a student of another class).
    {
      onErrorScenario: () =>
        problem(403, "CLASS_NOT_ASSIGNED", "You do not teach this student"),
    }
  );
}

export function registerConductHandlers(): void {
  registerTeacherConduct();

  registerMockHandler(endpoints.conduct.forStudent, (req) =>
    withCaller<ConductNotes>(req, (user) => {
      const access = accessStudent(user, String(req.path.studentId ?? ""));
      if (!access.ok) {
        return access.error;
      }
      const termId = req.query.termId
        ? String(req.query.termId)
        : db.school.activeTermId;
      const term = db.terms.find((t) => t.termId === termId);
      if (!term) {
        return problem(404, "NOT_FOUND", "Unknown term");
      }
      const student = access.student;
      const forParent =
        user.roles.includes("parent") && user.studentId !== student.id;
      const rows = listOrEmpty(
        req,
        db.conductNotes.filter(
          (n) => n.studentId === student.id && n.termId === termId
        )
      ).sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)
      );
      // Empty scenario: a term with no grade and no notes yet.
      const grade = isEmpty(req)
        ? undefined
        : db.conductGrades[student.id]?.[termId];
      const year = db.school.academicYear.replace("-", "–");
      return {
        body: {
          term: `${term.label} ${year}`,
          grade: grade?.grade ?? "",
          gradeBy: grade ? `${staffShortName(grade.byUserId)} (homeroom)` : "",
          summary: {
            positive: rows.filter((n) => n.type === "positive").length,
            concern: rows.filter((n) => n.type === "concern").length,
            warning: rows.filter(
              (n) => n.type === "warning" || n.type === "detention"
            ).length,
          },
          items: rows.map((n) => toNote(n, forParent)),
        },
      };
    })
  );

  registerMockHandler(
    endpoints.conduct.acknowledge,
    (req) =>
      withCaller<void>(req, (user) => {
        const found = parentNote(user, String(req.path.id ?? ""));
        if (!found.ok) {
          return found.error;
        }
        if (found.note.type === "positive") {
          return problem(
            400,
            "VALIDATION",
            "A positive note needs no acknowledgement"
          );
        }
        found.note.acknowledged = true;
        return { status: 204 };
      }),
    { onErrorScenario: () => problem(404, "NOT_FOUND", "Unknown conduct note") }
  );

  registerMockHandler(
    endpoints.conduct.reply,
    (req) =>
      withCaller<ConductReplyResponse>(req, (user) => {
        const found = parentNote(user, String(req.path.id ?? ""));
        if (!found.ok) {
          return found.error;
        }
        const { note } = found;
        const key = req.headers["idempotency-key"];
        const scope = key
          ? `${user.id}|POST|/conduct-notes/${note.id}/reply|${key}`
          : undefined;
        const replay = scope ? db.idempotency[scope] : undefined;
        if (replay) {
          return {
            status: replay.status,
            body: replay.body as ConductReplyResponse,
          };
        }
        const text =
          typeof req.body?.text === "string" ? req.body.text.trim() : "";
        if (!text || text.length > CONDUCT_REPLY_MAX) {
          return problem(
            400,
            "VALIDATION",
            `1 to ${CONDUCT_REPLY_MAX} characters`,
            { text: [`1 to ${CONDUCT_REPLY_MAX} characters`] }
          );
        }
        if (note.type === "positive") {
          return problem(409, "NOTE_CLOSED", "This note takes no reply");
        }
        if (note.byUserId === "office") {
          return problem(403, "FORBIDDEN", "Replies go to teachers only");
        }
        const sent = messageTeacher(user, note.byUserId, note.studentId, text);
        if (!sent.ok) {
          return sent.error;
        }
        note.acknowledged = true;
        note.replySent = true;
        const body: ConductReplyResponse = {
          conversationId: sent.conversationId,
          messageId: sent.messageId,
        };
        if (scope) {
          db.idempotency[scope] = { status: 201, body };
        }
        return { status: 201, body };
      }),
    {
      onErrorScenario: () =>
        problem(429, "RATE_LIMITED", "Too many messages, wait a minute"),
    }
  );
}
