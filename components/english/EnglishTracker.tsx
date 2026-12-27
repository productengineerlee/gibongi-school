"use client";

import { useEffect } from "react";
import { startTracking } from "@/lib/english/activity";
import { useActiveChild } from "@/lib/learn/sync";

/** 아이를 골랐으면 영어 화면이 떠 있는 동안 공부 시간을 잰다 (보이는 것은 없다). */
export function EnglishTracker() {
  const id = useActiveChild()?.id;
  useEffect(() => (id ? startTracking() : undefined), [id]);
  return null;
}
