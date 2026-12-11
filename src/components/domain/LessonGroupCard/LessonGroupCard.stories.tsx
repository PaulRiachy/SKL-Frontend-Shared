// Blueprint C58 LessonGroupCard: with new items, absent lesson, all seen; the revision SubjectGroupCard.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { MaterialRow } from '../MaterialRow';
import type { MaterialLessonGroup } from '../../../api/types/materials';
import { LessonGroupCard } from './LessonGroupCard';

const none = { category: null, contentType: null, sizeBytes: null, pages: null, durationSec: null, url: null };
const lesson: MaterialLessonGroup = {
  lessonId: 'les-82', date: '2026-11-16', period: 2, subject: 'Mathematics', subjectCode: 'M', teacher: 'Ms. Khoury',
  lesson: 'Ch.4 Thales’ theorem — converse', absent: false,
  items: [
    { materialId: 'mat-501', fileId: 'fil-501', title: 'Board — converse of Thales', kind: 'boardPhoto', isNew: true, ...none },
    { materialId: 'mat-502', fileId: 'fil-502', title: 'Exercises 1–6 — converse of Thales', kind: 'pdf', isNew: true, ...none, pages: 2, sizeBytes: 280000 },
  ],
};

const meta = {
  title: 'Domain/LessonGroupCard',
  component: LessonGroupCard,
  args: { lesson, renderItem: item => <MaterialRow material={item} onOpen={() => {}} onDownload={() => {}} /> },
} satisfies Meta<typeof LessonGroupCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithNew: Story = {};
export const Absent: Story = { args: { lesson: { ...lesson, absent: true } } };
export const AllSeen: Story = { args: { lesson: { ...lesson, items: lesson.items.map(i => ({ ...i, isNew: false })) } } };
export const Highlighted: Story = { args: { highlighted: true } };
