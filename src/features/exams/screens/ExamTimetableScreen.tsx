// #19 Exam timetable (spec-screens #19, prototype S `exams` @1832 + examList/examInfo @2083–2101).
// Student: "1st term exams · 26 Nov – 4 Dec", the next exam (HeroCard: subject, "Thu 26 Nov · 08:00–10:00
// · Hall A", the countdown "10 days away", "Add all exams to calendar"), Day by day | Completed (C22), the
// exam rows (C42: date badge, subject, time · room, "in 10 d", add-to-calendar), the exam rules and the
// official exams. A row opens the exam sheet (date, time, countdown, room, seat, syllabus, Add to calendar,
// Remind me). Add to calendar / Remind me are local (spec): services/deviceCalendar, services/localReminders.
// The countdown is computed from today (Asia/Beirut), like the timetable's "Now". Parents get the same
// screen for the active child (C24); teachers their own list in C37.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import {
  isStudentExamTimetable,
  type ExamItem,
  type ExamTimetable,
  type StudentExamTimetable,
} from "../../../api/types/exams";
import { HeroCard } from "../../../components/data-display/HeroCard";
import { ListGroup } from "../../../components/data-display/ListGroup";
import { SectionHeader } from "../../../components/data-display/SectionHeader";
import { ExamRow } from "../../../components/domain/ExamRow";
import { Screen } from "../../../components/layout/Screen";
import { useToast } from "../../../components/overlays/Toast";
import { Card } from "../../../components/primitives/Card";
import { SegmentedControl } from "../../../components/primitives/SegmentedControl";
import { Text } from "../../../components/primitives/Text";
import { useNow } from "../../../hooks/useNow";
import { useStudentScope, withChildName } from "../../../hooks/useStudentScope";
import { isoLTR } from "../../../i18n/isoLTR";
import { useLanguage } from "../../../i18n/I18nProvider";
import {
  addToDeviceCalendar,
  type CalendarEntry,
} from "../../../services/deviceCalendar";
import { scheduleRevisionReminder } from "../../../services/localReminders";
import { useTheme } from "../../../theme";
import {
  beirutDay,
  daysBetween,
  formatDay,
  formatTimeRange,
} from "../../../utils/dates";
import { haptics } from "../../../utils/haptics";
import { useExamTimetable } from "../api";
import {
  ExamInfoSheet,
  type ExamSheetTarget,
} from "../components/ExamInfoSheet";

type Tab = "upcoming" | "done";

function isEmptyTimetable(data: ExamTimetable): boolean {
  return isStudentExamTimetable(data)
    ? data.items.length === 0 && data.completed.length === 0
    : data.items.length === 0;
}

export function ExamTimetableScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const scope = useStudentScope();
  const { studentId } = scope;
  const toast = useToast();
  const today = beirutDay(useNow());
  const timetable = useExamTimetable(studentId);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [sheet, setSheet] = useState<ExamSheetTarget | null>(null);
  const ltr = (s: string) => (language === "ar" ? isoLTR(s) : s);

  // A parent's calendar holds every child's exams: "Omar · Mathematics".
  const titleOf = (item: ExamItem) => (scope.childLine && scope.firstName ? `${scope.firstName} · ${item.subject}` : item.subject);
  const entryOf = (item: ExamItem): CalendarEntry => ({
    title: titleOf(item),
    date: item.date,
    start: item.start,
    end: item.end,
    location: `${item.room} · ${t("exams.seat")} ${item.seat}`,
    description: item.syllabus,
  });

  const calendarFailed = () => {
    haptics.error();
    toast.show({ tone: "error", message: t("exams.calendarFailed") });
  };

  const addToCalendar = async (items: ExamItem[], single?: ExamItem) => {
    const result = await addToDeviceCalendar(items.map(entryOf));
    if (result.status === "added") {
      haptics.light();
      toast.show({
        tone: "success",
        message: single
          ? t("exams.added", {
              name: single.subject,
              day: formatDay(single.date, language, "medium"),
            })
          : t("exams.addedAll", { count: result.count }),
      });
    } else {
      haptics.error();
      toast.show({
        tone: "error",
        message: t(
          result.status === "denied"
            ? "exams.calendarDenied"
            : "exams.calendarFailed"
        ),
      });
    }
  };

  const remind = async (item: ExamItem) => {
    const result = await scheduleRevisionReminder({
      id: item.examSessionItemId,
      title: titleOf(item),
      date: item.date,
      start: item.start,
      studentId: scope.studentId,
    }).catch(() => "failed" as const);
    setSheet(null);
    if (result !== "set") {
      toast.show(
        result === "failed"
          ? { tone: "error", message: t("errors.UNKNOWN") }
          : { tone: "info", message: t(`push.reminder.${result}`) }
      );
      return;
    }
    toast.show({ tone: "success", message: t("exams.reminderSet", { context: scope.childLine ? "parent" : undefined, name: scope.firstName }) });
  };

  const loaded =
    timetable.data && isStudentExamTimetable(timetable.data)
      ? timetable.data
      : undefined;
  const subtitle =
    loaded?.session && loaded.from && loaded.to
      ? t("exams.subtitle", {
          session: loaded.session,
          range: `${formatDay(loaded.from, language, "short")} – ${formatDay(
            loaded.to,
            language,
            "short"
          )}`,
        })
      : undefined;

  return (
    <>
      <Screen
        testID="exams"
        header={{ title: t("exams.title"), subtitle: withChildName(scope, subtitle) }}
        query={timetable}
        isEmpty={isEmptyTimetable}
        empty={{
          icon: "graduation-cap",
          title: t("exams.emptyTitle"),
          message: t("exams.emptyBody"),
        }}
        skeleton={{ variant: "card", count: 3 }}
      >
        {(data: ExamTimetable) => {
          if (!isStudentExamTimetable(data)) {
            return null; // Teachers: C37.
          }
          const tt: StudentExamTimetable = data;
          const upcoming = tt.items.filter((i) => i.date >= today);
          const next = upcoming[0];
          const nextDays = next ? daysBetween(today, next.date) : 0;

          return (
            <View style={{ gap: theme.space[4] }}>
              {next ? (
                <HeroCard
                  testID="exams.next"
                  eyebrow={t("exams.nextExam")}
                  title={next.subject}
                  caption={[
                    formatDay(next.date, language, "medium"),
                    formatTimeRange(next.start, next.end, language),
                    ltr(next.room),
                  ].join(" · ")}
                  value={nextDays <= 0 ? undefined : nextDays}
                  valueCaption={
                    nextDays <= 0
                      ? t("exams.todayAway")
                      : t("exams.daysAway", { count: nextDays })
                  }
                  action={{
                    label: t("exams.addAll"),
                    onPress: () => {
                      addToCalendar(upcoming).catch(calendarFailed);
                    },
                    testID: "exams.addAll",
                  }}
                />
              ) : null}

              <SegmentedControl<Tab>
                testID="exams.tabs"
                segments={[
                  { key: "upcoming", label: t("exams.tabs.upcoming") },
                  { key: "done", label: t("exams.tabs.done") },
                ]}
                value={tab}
                onChange={setTab}
              />

              {tab === "upcoming" ? (
                upcoming.length === 0 ? (
                  <Card testID="exams.noUpcoming">
                    <Text variant="bodySmall" color="textMuted" align="center">
                      {t("exams.noUpcoming")}
                    </Text>
                  </Card>
                ) : (
                  <View style={{ gap: theme.space[3] }} testID="exams.list">
                    {upcoming.map((item, i) => {
                      const countdown = daysBetween(today, item.date);
                      return (
                        <ExamRow
                          key={item.examSessionItemId}
                          testID={`exams.item.${item.examSessionItemId}`}
                          state={i === 0 ? "next" : "later"}
                          date={item.date}
                          subject={item.subject}
                          subjectCode={item.subjectCode ?? undefined}
                          start={item.start}
                          end={item.end}
                          room={item.room}
                          countdown={countdown}
                          onPress={() =>
                            setSheet({ kind: "upcoming", item, countdown })
                          }
                          onAddToCalendar={() => {
                            addToCalendar([item], item).catch(calendarFailed);
                          }}
                        />
                      );
                    })}
                  </View>
                )
              ) : tt.completed.length === 0 ? (
                <Card testID="exams.noDone">
                  <Text variant="bodySmall" color="textMuted" align="center">
                    {t("exams.noDone")}
                  </Text>
                </Card>
              ) : (
                <View style={{ gap: theme.space[3] }} testID="exams.completed">
                  {tt.completed.map((exam, i) => (
                    <ExamRow
                      key={`${exam.date}.${i}`}
                      testID={`exams.done.${i}`}
                      state="done"
                      date={exam.date}
                      subject={exam.name}
                      subjectCode={exam.subjectCode ?? undefined}
                      result={exam.result}
                      outOf20={exam.outOf20}
                      onPress={() => setSheet({ kind: "done", exam })}
                    />
                  ))}
                </View>
              )}

              {tt.rules.length > 0 ? (
                <View style={{ gap: theme.space[2] }}>
                  <SectionHeader
                    title={t("exams.rules")}
                    testID="exams.rulesTitle"
                  />
                  <Card testID="exams.rules">
                    <View style={{ gap: theme.space[2] }}>
                      {tt.rules.map((rule, i) => (
                        <View
                          key={`${i}.${rule.title}`}
                          style={[styles.row, { gap: theme.space[2] }]}
                        >
                          <View
                            style={{
                              width: theme.layout.bullet,
                              height: theme.layout.bullet,
                              borderRadius: theme.layout.bullet / 2,
                              marginTop: theme.space[2],
                              backgroundColor: theme.colors.accent,
                            }}
                          />
                          <View style={styles.grow}>
                            <Text variant="bodySmall">{rule.title}</Text>
                            {rule.description ? (
                              <Text variant="caption" color="textMuted">
                                {rule.description}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      ))}
                    </View>
                  </Card>
                </View>
              ) : null}

              {tt.official.length > 0 ? (
                <View style={{ gap: theme.space[2] }}>
                  <SectionHeader
                    title={t("exams.official")}
                    testID="exams.officialTitle"
                  />
                  <ListGroup
                    testID="exams.official"
                    rows={tt.official.map((o, i) => ({
                      key: `${o.month}.${i}`,
                      testID: `exams.official.${i}`,
                      icon: "graduation-cap" as const,
                      title: o.name,
                      value: formatDay(`${o.month}-01`, language, "monthYear"),
                    }))}
                  />
                </View>
              ) : null}
            </View>
          );
        }}
      </Screen>
      <ExamInfoSheet
        target={sheet}
        onClose={() => setSheet(null)}
        onAddToCalendar={(item) => {
          setSheet(null);
          addToCalendar([item], item).catch(calendarFailed);
        }}
        onRemind={(item) => {
          remind(item).catch(() => haptics.error());
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start" },
  grow: { flex: 1 },
});
