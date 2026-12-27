# AI 튜터 DB (Supabase)

번호 순서대로 실행하는 SQL 파일이에요. 모든 파일은 여러 번 실행해도 안전하게 써 두었어요(`if not exists`, `drop policy if exists`, `create or replace`).

- **처음 만드는 DB**: `01`부터 끝까지 번호 순서대로 Supabase SQL Editor에서 실행해요.
- **이미 쓰고 있는 DB**: 새로 생긴 번호의 파일만 실행해요.
- 새 변경은 기존 파일을 고치지 않고, 다음 번호의 새 파일로 추가해요.

| 파일 | 내용 |
|---|---|
| `01_stage3_children.sql` | 아이 프로필 (`tutor_children`) |
| `02_stage4_diagnosis.sql` | 진단 (`tutor_assessments`, `tutor_assessment_items`) |
| `03_stage5_scripts_usage.sql` | 수업 대본·AI 사용 기록 (`tutor_scripts`, `tutor_usage`, `hanja_admins`) |
| `04_stage6_lessons.sql` | 수업·진도·생각 기록·걱정 표시, 하루 사용량 함수 |
| `05_stage6-7_usage_own_child.sql` | 사용 기록은 자기 아이 것으로만 쓰기 |
| `06_stage7-5_week_summary.sql` | 주간 보고서 요약 저장 (`tutor_reports`) |
| `07_stage7-6_budget_excludes_scripts.sql` | 대본 만들기를 하루 예산에서 빼기 |
| `08_stage8-2_unit_tests.sql` | 단원 평가 (`tutor_unit_tests`, `tutor_unit_test_items`), 진도 결정에 단원 평가 더하기 |
| `09_stage8-3_post_diagnosis.sql` | 사후 진단 (`kind = post`, 시작 단계, 부모 요청 시각) |
| `10_stage8-6_result_summary.sql` | 단원·학기 결과보고서 AI 요약 저장 (`tutor_result_reports`) |
| `11_stage9-2_grade2.sql` | 2학년 과정: 선행 범위·사후 진단 시작 단계를 0~4로 |
| `12_stage9-8_challenge.sql` | 도전 문제: 수업 끝 보너스·도전 놀이 (수업 종류·문제 목적·생각 기록·진도 결정에 `challenge`) |
| `13_ox_quiz.sql` | O,X 퀴즈: 도전 기록·답과 이유·보상 쿠폰·부모 설정 (`ox_rounds`, `ox_answers`, `ox_coupons`, `ox_settings`) |
| `14_learn_sync.sql` | 학습 기록 연동: 초등수학·한자·속담 진도를 아이별로 저장 (`learn_progress`), 합치기 함수 `learn_sync` |
| `15_english_days.sql` | 어린이 영어 출석·공부 시간·점수: 아이마다 하루 한 줄 (`english_days`), 합치기 함수 `english_log` |
| `16_english_talks.sql` | AI 영어 친구: 대화 시간·횟수 (`english_talks`), 하루 5분을 재는 함수 `english_talk`. 대화 내용은 저장하지 않음 |

관리자 이메일은 저장소에 적지 말고 SQL Editor에서 직접 넣어요:
`insert into hanja_admins (email) values ('관리자 이메일') on conflict do nothing;`
