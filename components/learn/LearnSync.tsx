"use client";

import { useEffect } from "react";
import { startSync } from "@/lib/learn/sync";

/** 초등수학·한자·속담·영어 화면이 떠 있는 동안 기록을 계정과 맞춘다 (보이는 것은 없다). */
export function LearnSync() {
  useEffect(() => startSync(), []);
  return null;
}
