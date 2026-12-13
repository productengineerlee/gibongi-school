import type { ComponentType } from "react";
import type { QuizQuestion } from "@/components/quiz/QuizRunner";

export type ChapterMeta = {
  slug: string;
  title: string;
  order: number;
};

export type Course = {
  slug: string;
  title: string;
  description: string;
  placeholder: boolean;
  chapters: ChapterMeta[];
};

export type Subject = {
  slug: string;
  name: string;
  tagline: string;
  /** true면 상단 메뉴·첫 화면에서 숨긴다 (데이터와 주소는 그대로) */
  hidden?: boolean;
  courses: Course[];
};

export type ChapterEntry = {
  Component: ComponentType;
  quiz: QuizQuestion[];
};

export type ExamQuestion = QuizQuestion;

export type { QuizQuestion };
