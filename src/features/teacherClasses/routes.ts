// #49 Class detail is a detail screen of the `classes` stack (Teacher app, C29). Teacher Home (shared) opens it.
export const CLASS_DETAIL_ROUTE = 'classes.detail';

export interface ClassDetailRouteParams {
  classId: string;
  /** Which of the teacher's courses in the class (class + subject, C43). */
  classCourseId?: string;
}
