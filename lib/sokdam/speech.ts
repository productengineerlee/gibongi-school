"use client";

import { voicePlayer } from "@/lib/voice/player";

/** 속담 읽어 주기. 파일은 scripts/make-sokdam-voice.mjs가 만든다. */
export const { prepare: prepareLines, say: sayLines, stop: stopLines } = voicePlayer("/sokdam/voice");
