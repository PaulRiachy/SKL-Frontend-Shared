// §6e Announcements handler (spec-announcements-notifications.md #19, spec-screens #10).
// S: school + own class. P: the union over their children (or one child with studentId). T: school + their
// classes; mine=true = their own posts incl. scheduled. Published only for S/P. Newest first, paged.
// The teacher create (#20, C36, ADR-044): title ≤ 120, body ≤ 2000, ≥ 1 class of the caller's (403 CLASS_NOT_ASSIGNED),
// students and/or parents, ≤ 5 files uploaded first (purpose=announcement), `scheduledAt` in the future → status
// `scheduled` (hidden from students and parents). 422 field errors. `recipientCount` = roster size × audiences.
import { endpoints } from "../../api/endpoints";
import {
  problem,
  registerMockHandler,
  type MockResult,
} from "../../api/transport/mockRegistry";
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_MAX_FILES,
  ANNOUNCEMENT_TITLE_MAX,
  type Announcement,
  type AnnouncementCreateRequest,
  type AnnouncementCreateResponse,
  type AnnouncementsPage,
} from "../../api/types/announcements";
import { withCaller } from "../auth";
import { mockClock } from "../clock";
import { db, find, nextId } from "../db";
import { listOrEmpty } from "../scenarios";
import type { SeedAnnouncement } from "../seed/announcements";
import type { SeedUser } from "../seed/types";
import { accessStudent, intParam, staffShortName } from "./access";

const DEFAULT_PAGE_SIZE = 20;
/** Spec §1.2: feeds take pageSize ≤ 50. */
const MAX_PAGE_SIZE = 50;
const OFFICE_NAME = "Al-Arz Administration";

const classesOf = (a: SeedAnnouncement): string[] =>
  a.classId ? [a.classId, ...(a.moreClassIds ?? [])] : [];

function toItem(a: SeedAnnouncement): Announcement {
  return {
    id: a.id,
    by: { name: staffShortName(a.byUserId, OFFICE_NAME), detail: a.detail },
    scope: a.classId ? "class" : "school",
    audienceLabel: a.classId
      ? classesOf(a)
          .map((id) => find.class(id)?.name ?? "")
          .join(", ")
      : "Whole school",
    tag: a.tag,
    badge: a.badge,
    isHighlighted: a.isHighlighted,
    title: a.title,
    body: a.body,
    attachments: a.files.map((f) => ({
      fileId: f.fileId,
      name: f.name,
      contentType: f.contentType,
    })),
    cta: a.cta,
    status: a.status,
    at: a.at,
  };
}

type Visible =
  | { ok: true; rows: SeedAnnouncement[] }
  | { ok: false; error: MockResult<never> };

function visibleTo(
  user: SeedUser,
  studentId: string | undefined,
  mine: boolean
): Visible {
  if (user.roles.includes("teacher")) {
    if (mine) {
      return {
        ok: true,
        rows: db.announcements.filter((a) => a.byUserId === user.id),
      };
    }
    const classIds = new Set([
      ...db.teachingAssignments
        .filter((t) => t.teacherId === user.id)
        .map((t) => t.classId),
      ...db.classes
        .filter((c) => c.homeroomTeacherId === user.id)
        .map((c) => c.id),
    ]);
    return {
      ok: true,
      rows: db.announcements.filter(
        (a) =>
          a.status === "published" &&
          (!a.classId || classesOf(a).some((id) => classIds.has(id)))
      ),
    };
  }
  let classIds: Set<string>;
  if (studentId) {
    const access = accessStudent(user, studentId);
    if (!access.ok) {
      return { ok: false, error: access.error };
    }
    classIds = new Set([access.student.classId]);
  } else if (user.roles.includes("student")) {
    const own = user.studentId ? find.student(user.studentId) : undefined;
    classIds = new Set(own ? [own.classId] : []);
  } else {
    classIds = new Set(
      find
        .childrenOf(user.id)
        .map((l) => find.student(l.studentId)?.classId)
        .filter((c): c is string => !!c)
    );
  }
  return {
    ok: true,
    rows: db.announcements.filter(
      (a) =>
        a.status === "published" &&
        (!a.classId ||
          (classesOf(a).some((id) => classIds.has(id)) &&
            (user.roles.includes("student")
              ? a.toStudents !== false
              : a.toParents !== false)))
    ),
  };
}

export function registerAnnouncementsHandlers(): void {
  registerMockHandler(endpoints.announcements.list, (req) =>
    withCaller<AnnouncementsPage>(req, (user) => {
      const page = intParam(req.query.page, 1);
      const pageSize = intParam(req.query.pageSize, DEFAULT_PAGE_SIZE);
      if (page === null || pageSize === null || pageSize > MAX_PAGE_SIZE) {
        return problem(
          400,
          "VALIDATION",
          `page and pageSize must be positive integers (pageSize ≤ ${MAX_PAGE_SIZE})`
        );
      }
      const studentId = req.query.studentId
        ? String(req.query.studentId)
        : undefined;
      const mine = String(req.query.mine ?? "") === "true";
      const visible = visibleTo(user, studentId, mine);
      if (!visible.ok) {
        return visible.error;
      }
      const rows = listOrEmpty(req, visible.rows).sort((a, b) =>
        b.at.localeCompare(a.at)
      );
      const start = (page - 1) * pageSize;
      return {
        body: {
          items: rows.slice(start, start + pageSize).map(toItem),
          total: rows.length,
        },
      };
    })
  );

  registerMockHandler(
    endpoints.announcements.create,
    (req) =>
      withCaller<AnnouncementCreateResponse>(req, (user) => {
        if (!user.roles.includes("teacher")) {
          return problem(403, "FORBIDDEN", "Teachers only");
        }
        const body = (req.body ?? {}) as Partial<AnnouncementCreateRequest>;
        const title = typeof body.title === "string" ? body.title.trim() : "";
        const text = typeof body.body === "string" ? body.body.trim() : "";
        const classIds = [...new Set(body.audience?.classIds ?? [])];
        const toStudents = body.audience?.includeStudents === true;
        const toParents = body.audience?.includeParents === true;
        const fileIds = body.attachmentFileIds ?? [];
        const now = mockClock.now();
        const errors: Record<string, string[]> = {};
        if (!title || title.length > ANNOUNCEMENT_TITLE_MAX) {
          errors.title = [`1 to ${ANNOUNCEMENT_TITLE_MAX} characters`];
        }
        if (!text || text.length > ANNOUNCEMENT_BODY_MAX) {
          errors.body = [`1 to ${ANNOUNCEMENT_BODY_MAX} characters`];
        }
        if (!classIds.length || (!toStudents && !toParents)) {
          errors.audience = ["Choose at least one class and who gets it"];
        }
        if (fileIds.length > ANNOUNCEMENT_MAX_FILES) {
          errors.attachmentFileIds = [
            `At most ${ANNOUNCEMENT_MAX_FILES} files`,
          ];
        }
        if (
          body.scheduledAt &&
          !(Date.parse(body.scheduledAt) > now.getTime())
        ) {
          errors.scheduledAt = ["Pick a time in the future"];
        }
        const files = fileIds.map((id) =>
          db.files.find((f) => f.fileId === id && f.ownerId === user.id)
        );
        if (files.some((f) => !f)) {
          errors.attachmentFileIds = ["Unknown file"];
        }
        if (Object.keys(errors).length) {
          return problem(422, "VALIDATION", "Check the form", errors);
        }
        const mine = new Set([
          ...db.teachingAssignments
            .filter((a) => a.teacherId === user.id)
            .map((a) => a.classId),
          ...db.classes
            .filter((c) => c.homeroomTeacherId === user.id)
            .map((c) => c.id),
        ]);
        if (classIds.some((id) => !find.class(id))) {
          return problem(404, "NOT_FOUND", "Unknown class");
        }
        if (classIds.some((id) => !mine.has(id))) {
          return problem(
            403,
            "CLASS_NOT_ASSIGNED",
            "You do not teach this class"
          );
        }
        const scheduled = !!body.scheduledAt;
        const at = scheduled
          ? new Date(body.scheduledAt as string).toISOString()
          : now.toISOString();
        const subject = find.subject(
          db.teachingAssignments.find(
            (a) => a.teacherId === user.id && a.classId === classIds[0]
          )?.subjectCode ?? ""
        );
        const rows = files.filter((f): f is NonNullable<typeof f> => !!f);
        for (const f of rows) {
          f.classIds = [...new Set([...(f.classIds ?? []), ...classIds])];
        }
        const post: SeedAnnouncement = {
          id: nextId("ann-t"),
          byUserId: user.id,
          detail: `${subject?.name ?? ""} ${
            find.class(classIds[0])?.name ?? ""
          }`.trim(),
          classId: classIds[0],
          moreClassIds: classIds.slice(1),
          toStudents,
          toParents,
          tag: null,
          badge: null,
          isHighlighted: false,
          title,
          body: text,
          files: rows.map((f) => ({
            fileId: f.fileId,
            name: f.name,
            contentType: f.contentType,
            sizeBytes: f.sizeBytes,
          })),
          cta: null,
          status: scheduled ? "scheduled" : "published",
          at,
        };
        db.announcements.unshift(post);
        const perClass = classIds.reduce(
          (n, id) =>
            n + (db.rosters[id]?.length ?? find.class(id)?.studentsCount ?? 0),
          0
        );
        return {
          status: 201,
          body: {
            id: post.id,
            status: post.status,
            recipientCount:
              perClass * ((toStudents ? 1 : 0) + (toParents ? 1 : 0)),
            publishedAt: scheduled ? null : at,
          },
        };
      }),
    // The documented refusal in the `errors` scenario (spec #20: a class that is not the teacher's).
    {
      onErrorScenario: () =>
        problem(403, "CLASS_NOT_ASSIGNED", "You do not teach this class"),
    }
  );
}
