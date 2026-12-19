/**
 * O,X 퀴즈 문제 목록 (초안 — 부모님 검수 전).
 * answer: "O" 맞다, "X" 틀리다, "△" 맞을 수도 틀릴 수도 있다.
 * review: 검수할 때 다시 볼 점 (정답이 애매하거나 표현을 고칠 만한 것).
 * sensitive: 무섭거나 어두운 주제라 부모님이 끌 수 있게 할 문제.
 */
export type OxAnswer = "O" | "X" | "△";

export type OxQuestion = {
  id: number;
  statement: string;
  answer: OxAnswer;
  explain: string;
  source: { title: string; url: string };
  review?: string;
  sensitive?: boolean;
  /** public/ 아래 그림 경로 (없으면 그림 없이 보여 준다) */
  image?: string;
};

const W = (page: string) => `https://en.wikipedia.org/wiki/${page}`;

export const oxQuestions: OxQuestion[] = [
  {
    id: 1,
    statement: "방귀에 불이 붙으면 폭발한다?",
    image: "/ox-quiz/q1.svg",
    answer: "O",
    explain:
      "방귀 속에는 메탄과 수소처럼 불에 타는 기체가 들어 있어요. 그래서 불이 닿으면 '펑!' 하고 파란 불꽃이 생겨요. 아주 위험해서 화상을 입을 수 있으니 절대 따라 하면 안 돼요!",
    source: { title: "Flatulence (Wikipedia)", url: W("Flatulence") },
    review: "실제로는 큰 폭발보다 순간 불꽃에 가까워요. '불이 붙는다'로 바꾸는 것도 방법이에요.",
  },
  {
    id: 2,
    statement: "어두운 곳에서 책을 읽거나 게임을 하면 눈이 나빠진다?",
    image: "/ox-quiz/q2.svg",
    answer: "X",
    explain:
      "어두운 곳에서 보면 눈이 금방 피곤해지고 뻑뻑해지지만, 그것 때문에 시력이 계속 나빠지지는 않아요. 쉬면 다시 괜찮아져요. 그래도 밝은 곳에서 보는 게 눈이 훨씬 편해요.",
    source: { title: "Medical myths (BMJ, 2007, 무료 전문)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2151163/" },
    review: "가까운 것만 오래 보면 근시가 될 수 있다는 연구는 있어요. '어두워서' 나빠지는 건 아니라는 뜻으로 설명했어요.",
  },
  {
    id: 3,
    statement: "지구에서 가장 큰 생물은 고래다?",
    image: "/ox-quiz/q3.svg",
    answer: "X",
    explain:
      "동물 중에서 가장 큰 건 대왕고래가 맞아요. 하지만 생물 전체로 보면 미국 오리건주 땅속에 사는 '뽕나무버섯' 한 덩어리가 축구장 1,000개보다 넓게 퍼져 있어서 더 커요.",
    source: { title: "Largest organisms (Wikipedia)", url: W("Largest_organisms") },
  },
  {
    id: 4,
    statement: "풍선으로 하늘을 날 수 있다?",
    image: "/ox-quiz/q4.svg",
    answer: "O",
    explain:
      "헬륨은 공기보다 가벼워서 풍선을 아주 많이 묶으면 사람도 떠오를 수 있어요. 1982년 미국에서 한 사람이 의자에 헬륨 풍선 40여 개를 달고 높이 날아오른 일이 실제로 있었어요.",
    source: { title: "Lawnchair Larry flight (Wikipedia)", url: W("Lawnchair_Larry_flight") },
  },
  {
    id: 5,
    statement: "개가 꼬리를 흔들면 기분이 좋다는 뜻이다?",
    image: "/ox-quiz/q5.svg",
    answer: "X",
    explain:
      "개는 기쁠 때도 꼬리를 흔들지만, 긴장하거나 경계할 때도 흔들어요. 꼬리를 높이 들고 빠르게 흔들면 '조심해!'라는 뜻일 수도 있어요. 그래서 꼬리만 보고 다가가면 안 돼요.",
    source: { title: "Tail wagging by dogs (Wikipedia)", url: W("Tail_wagging_by_dogs") },
  },
  {
    id: 6,
    statement: "운석에 맞는 것보다 복권 당첨이 더 어렵다?",
    image: "/ox-quiz/q6.svg",
    answer: "O",
    explain:
      "우리나라 로또 1등에 당첨될 확률은 약 814만 분의 1이에요. 과학자들이 계산해 보면, 평생 동안 하늘에서 떨어진 돌 때문에 다칠 확률이 이보다 조금 더 높대요. 둘 다 정말 일어나기 힘든 일이에요.",
    source: { title: "로또 6/45 (위키백과)", url: "https://ko.wikipedia.org/wiki/로또_6/45" },
    review:
      "운석 확률은 '큰 소행성 충돌까지 포함한 평생 확률'로 계산한 값이에요. 실제로 운석에 맞았다고 확인된 사람은 거의 없어서(1954년 앤 호지스) △로 바꾸는 것도 검토해 주세요.",
  },
  {
    id: 7,
    statement: "운동 능력은 태어날 때부터 정해져 있다?",
    image: "/ox-quiz/q7.svg",
    answer: "X",
    explain:
      "부모님께 물려받은 몸도 조금 영향을 주지만, 운동 실력은 연습할수록 쑥쑥 늘어요. 처음엔 못 하던 줄넘기도 매일 연습하면 잘하게 되는 것처럼요.",
    source: { title: "Practice (learning method) (Wikipedia)", url: W("Practice_(learning_method)") },
  },
  {
    id: 8,
    statement: "바다에 벼락이 치면 물고기도 감전된다?",
    image: "/ox-quiz/q8.svg",
    answer: "X",
    explain:
      "벼락의 전기는 바다 깊이 들어가지 않고 물 위쪽으로 넓게 퍼지면서 금방 약해져요. 물고기는 대부분 물속 깊은 곳에 있어서 괜찮아요. 하지만 물 위에서 수영하는 사람은 아주 위험해요!",
    source: { title: "Lightning (Wikipedia)", url: W("Lightning") },
    review: "물 표면 가까이 있던 물고기는 다칠 수 있어요. '대부분은 괜찮다'는 뜻으로 X를 유지했어요.",
  },
  {
    id: 9,
    statement: "하늘에서 물고기 비가 내렸다?",
    image: "/ox-quiz/q9.svg",
    answer: "O",
    explain:
      "바다나 호수 위에 '용오름'이라는 회오리바람이 생기면 물과 함께 작은 물고기를 빨아올려요. 그 물고기가 멀리 날아가 비처럼 떨어진 일이 여러 나라에서 실제로 있었어요.",
    source: { title: "Rain of animals (Wikipedia)", url: W("Rain_of_animals") },
  },
  {
    id: 10,
    statement: "아름다운 무지개는 일곱 가지 색이다?",
    image: "/ox-quiz/q10.svg",
    answer: "△",
    explain:
      "무지개 색은 빨강에서 보라까지 끊김 없이 이어져 있어서 사실 수없이 많은 색이 섞여 있어요. 옛날 과학자 뉴턴이 일곱 가지로 나눠 불렀고, 나라마다 다섯 가지나 여섯 가지라고 말하기도 해요.",
    source: { title: "Rainbow (Wikipedia)", url: W("Rainbow") },
  },
  {
    id: 11,
    statement: "초콜릿을 너무 많이 먹으면 코피가 난다?",
    image: "/ox-quiz/q11.svg",
    answer: "X",
    explain:
      "초콜릿 때문에 코피가 난다는 건 근거 없는 이야기예요. 코피는 코 안이 건조하거나, 코를 후비거나, 부딪혔을 때 잘 나요. 다만 초콜릿을 많이 먹으면 이가 썩을 수 있어요.",
    source: { title: "Nosebleed (Wikipedia)", url: W("Nosebleed") },
  },
  {
    id: 12,
    statement: "북극곰의 털은 흰색이 아니다?",
    image: "/ox-quiz/q12.svg",
    answer: "O",
    explain:
      "북극곰 털은 사실 투명하고 속이 비어 있어요. 빛이 털에 부딪혀 흩어지면서 하얗게 보이는 거예요. 털 아래 피부는 검은색이라 햇볕의 따뜻함을 잘 모아요.",
    source: { title: "Polar bear (Wikipedia)", url: W("Polar_bear") },
  },
  {
    id: 13,
    statement: "백중에 수영하면 귀신이 다가온다?",
    image: "/ox-quiz/q13.svg",
    answer: "X",
    explain:
      "백중(음력 7월 15일)에 물에 들어가면 귀신이 온다는 건 옛날부터 내려온 이야기일 뿐이에요. 이때는 늦여름이라 바닷물이 차가워지고 물살이 세져서, 조심하라는 뜻으로 생긴 말이에요.",
    source: { title: "백중 (위키백과)", url: "https://ko.wikipedia.org/wiki/백중" },
    review: "원문은 '백중에 수중하면'이었어요. '수영하면'으로 고쳤는데 맞는지 확인해 주세요.",
    sensitive: true,
  },
  {
    id: 14,
    statement: "사람의 영혼에도 무게가 있다?",
    image: "/ox-quiz/q14.svg",
    answer: "△",
    explain:
      "100여 년 전 한 의사가 '영혼은 21그램'이라는 실험을 했지만, 사람 수가 너무 적고 측정도 정확하지 않아서 과학자들은 믿지 않아요. 영혼이 있는지는 과학으로 잴 수 없어서 아무도 확실히 몰라요.",
    source: { title: "21 grams experiment (Wikipedia)", url: W("21_grams_experiment") },
    sensitive: true,
  },
  {
    id: 15,
    statement: "레몬의 신맛을 단맛으로 바꿔 주는 과일이 있다?",
    image: "/ox-quiz/q15.svg",
    answer: "O",
    explain:
      "아프리카에 사는 '기적의 열매'를 먹으면 혀가 잠깐 바뀌어서, 그다음에 먹는 레몬이 달콤하게 느껴져요. 열매 속 '미라큘린'이라는 성분 덕분이에요.",
    source: { title: "Synsepalum dulcificum (Wikipedia)", url: W("Synsepalum_dulcificum") },
  },
  {
    id: 16,
    statement: "밤에 휘파람을 불면 뱀이 나온다?",
    image: "/ox-quiz/q16.svg",
    answer: "X",
    explain:
      "옛날 어른들이 밤에 시끄럽게 하지 말라고 만든 말이에요. 뱀은 귓구멍이 없어서 공기로 전해지는 휘파람 소리를 잘 듣지 못해요. 대신 땅의 떨림을 느껴요.",
    source: { title: "Snake (Wikipedia)", url: W("Snake") },
  },
  {
    id: 17,
    statement: "오징어 먹물과 문어 먹물은 똑같다?",
    image: "/ox-quiz/q17.svg",
    answer: "X",
    explain:
      "오징어 먹물은 끈적해서 뭉쳐 있어요. 적이 그걸 오징어인 줄 알고 쫓는 사이에 도망가요. 문어 먹물은 묽어서 연기처럼 퍼지고, 그 뒤에 숨어서 도망가요.",
    source: { title: "Cephalopod ink (Wikipedia)", url: W("Cephalopod_ink") },
  },
  {
    id: 18,
    statement: "물로 단단한 철을 자를 수 있다?",
    image: "/ox-quiz/q18.svg",
    answer: "O",
    explain:
      "물을 아주 작은 구멍으로 엄청 세게 쏘면 철판도 자를 수 있어요. 이 기계를 '워터젯'이라고 하고, 공장에서 실제로 써요. 물에 모래 같은 가루를 섞으면 더 잘 잘려요.",
    source: { title: "Water jet cutter (Wikipedia)", url: W("Water_jet_cutter") },
  },
  {
    id: 19,
    statement: "네 가지 혈액형으로 생각을 알 수 있다?",
    image: "/ox-quiz/q19.svg",
    answer: "X",
    explain:
      "A형은 꼼꼼하고 B형은 자유롭다는 이야기가 있지만, 과학자들이 많은 사람을 조사해 보니 혈액형과 성격은 아무 관계가 없었어요. 사람의 생각과 성격은 혈액형이 아니라 저마다 달라요.",
    source: { title: "Blood type personality theory (Wikipedia)", url: W("Blood_type_personality_theory") },
  },
  {
    id: 20,
    statement: "옥수수 알갱이 개수와 옥수수수염 개수는 같다?",
    image: "/ox-quiz/q20.svg",
    answer: "O",
    explain:
      "옥수수수염 한 가닥은 알갱이가 될 자리 하나와 이어져 있어요. 수염에 꽃가루가 붙어야 그 자리에 알갱이가 생겨요. 그래서 수염 수와 알갱이 자리 수가 같아요.",
    source: { title: "Corn silk (Wikipedia)", url: W("Corn_silk") },
  },
  {
    id: 21,
    statement: "가위바위보를 할 때 '보'를 내면 이길 수 있다?",
    image: "/ox-quiz/q21.svg",
    answer: "O",
    explain:
      "사람들은 처음에 '바위'를 가장 많이 내고 '가위'를 가장 적게 낸대요. 그래서 '보'를 내면 이길 가능성이 조금 더 높아요. 하지만 늘 이기는 건 아니에요!",
    source: { title: "Rock paper scissors (Wikipedia)", url: W("Rock_paper_scissors") },
    review: "'항상 이긴다'가 아니라 '조금 유리하다'라서 △로 바꾸는 것도 검토해 주세요.",
  },
  {
    id: 22,
    statement: "사람의 뇌는 전체가 아니라 일부만 일한다?",
    image: "/ox-quiz/q22.svg",
    answer: "X",
    explain:
      "'뇌는 10%만 쓴다'는 말은 틀린 이야기예요. 뇌 사진을 찍어 보면 하루 동안 뇌의 거의 모든 부분이 번갈아 가며 일해요. 잠잘 때도 뇌는 쉬지 않아요.",
    source: { title: "Ten percent of the brain myth (Wikipedia)", url: W("Ten_percent_of_the_brain_myth") },
  },
  {
    id: 23,
    statement: "가위에 눌리는 것은 귀신 때문이다?",
    image: "/ox-quiz/q23.svg",
    answer: "X",
    explain:
      "가위눌림은 뇌는 깨어났는데 몸은 아직 자고 있어서 잠깐 움직이지 못하는 거예요. 많이 피곤하거나 잠을 불규칙하게 잘 때 잘 생겨요. 귀신과는 상관없어요.",
    source: { title: "Sleep paralysis (Wikipedia)", url: W("Sleep_paralysis") },
    sensitive: true,
  },
  {
    id: 24,
    statement: "드라큘라는 실제로 있었다?",
    image: "/ox-quiz/q24.svg",
    answer: "△",
    explain:
      "피를 마시는 드라큘라는 소설 속에 나오는 지어낸 인물이에요. 그런데 작가가 이름을 따온 '블라드 3세'라는 왕은 약 600년 전 루마니아에 실제로 살았어요.",
    source: { title: "Vlad the Impaler (Wikipedia)", url: W("Vlad_the_Impaler") },
    sensitive: true,
  },
  {
    id: 25,
    statement: "땀에도 종류가 있다?",
    image: "/ox-quiz/q25.svg",
    answer: "O",
    explain:
      "몸 전체에서 나와 몸을 식혀 주는 물 같은 땀이 있고, 겨드랑이처럼 특별한 곳에서 나오는 끈적한 땀이 있어요. 냄새는 주로 끈적한 땀을 세균이 먹으면서 생겨요.",
    source: { title: "Sweat gland (Wikipedia)", url: W("Sweat_gland") },
  },
  {
    id: 26,
    statement: "곰을 만났을 때 죽은 척하면 살 수 있다?",
    image: "/ox-quiz/q26.svg",
    answer: "X",
    explain:
      "죽은 척이 늘 통하는 건 아니에요. 곰을 만나면 먼저 소리 지르거나 뛰지 말고, 곰을 보면서 천천히 뒷걸음질로 멀어져야 해요. 곰은 사람보다 훨씬 빨리 달리거든요.",
    source: { title: "Staying Safe Around Bears (미국 국립공원관리청)", url: "https://www.nps.gov/subjects/bears/safety.htm" },
    review:
      "미국 국립공원관리청은 불곰(회색곰)이 공격하면 엎드려 죽은 척하라고 안내해요(흑곰은 반대). 종류와 상황에 따라 달라서 △가 더 정확할 수 있어요.",
  },
  {
    id: 27,
    statement: "칭찬받으면 머리가 좋아진다?",
    image: "/ox-quiz/q27.svg",
    answer: "△",
    explain:
      "칭찬을 받는다고 머리가 바로 좋아지지는 않아요. 그런데 '열심히 했구나'처럼 노력을 칭찬받은 아이는 어려운 문제에 더 도전하고 오래 연습해서 실력이 늘었다는 연구가 있어요.",
    source: { title: "Carol Dweck (Wikipedia)", url: W("Carol_Dweck") },
  },
  {
    id: 28,
    statement: "정수리를 꼭 누르면 배탈이 난다?",
    image: "/ox-quiz/q28.svg",
    answer: "X",
    explain:
      "정수리를 누른다고 배가 아프지는 않아요. 배탈은 상한 음식이나 세균, 바이러스 때문에 생기거나 너무 많이 먹었을 때 생겨요.",
    source: { title: "Gastroenteritis (Wikipedia)", url: W("Gastroenteritis") },
    review: "이 속설을 직접 다룬 자료는 찾지 못했어요. 배탈의 원인을 설명하는 자료로 대신했어요.",
  },
  {
    id: 29,
    statement: "벌에 두 번 쏘이면 죽는다?",
    image: "/ox-quiz/q29.svg",
    answer: "△",
    explain:
      "대부분의 사람은 벌에 두 번 쏘여도 아프고 붓기만 해요. 하지만 벌 독에 알레르기가 있는 사람은 두 번째에 몸이 크게 반응해서 숨쉬기 힘들어질 수 있어요. 그래서 쏘이면 꼭 어른께 알려야 해요.",
    source: { title: "Bee sting (Wikipedia)", url: W("Bee_sting") },
  },
  {
    id: 30,
    statement: "방귀 소리로 대화하는 생물이 있다?",
    image: "/ox-quiz/q30.svg",
    answer: "O",
    explain:
      "바다에 사는 청어는 엉덩이 쪽으로 공기 방울을 뿌웅 내보내며 '틱틱' 소리를 내요. 과학자들은 어두운 밤에 청어들이 이 소리로 서로 모여 있는다고 생각해요.",
    source: { title: "Herring (Wikipedia)", url: W("Herring") },
  },
  {
    id: 31,
    statement: "다시마는 바닷속에서 살 때도 감칠맛이 우러난다?",
    image: "/ox-quiz/q31.svg",
    answer: "X",
    explain:
      "살아 있는 다시마는 맛있는 성분을 몸속에 꼭 담아 두고 있어서 바닷물로 새어 나오지 않아요. 말린 다시마를 물에 넣고 끓여야 감칠맛이 우러나요.",
    source: { title: "Kombu (Wikipedia)", url: W("Kombu") },
  },
  {
    id: 32,
    statement: "우유를 마시면 키가 큰다?",
    image: "/ox-quiz/q32.svg",
    answer: "X",
    explain:
      "우유는 뼈에 좋은 영양소가 많지만, 우유만 마신다고 키가 크지는 않아요. 키는 부모님께 물려받은 것, 푹 자는 잠, 신나게 뛰어노는 운동, 골고루 먹는 밥이 함께 정해요.",
    source: { title: "Human height (Wikipedia)", url: W("Human_height") },
    review: "우유가 성장에 조금 도움이 된다는 연구도 있어요. '우유만으로는 안 된다'는 뜻이라 △가 더 정확할 수 있어요.",
  },
  {
    id: 33,
    statement: "개는 냄새를 잘 맡으려고 코가 촉촉하다?",
    image: "/ox-quiz/q33.svg",
    answer: "O",
    explain:
      "개 코의 촉촉한 물기는 공기 속 냄새 알갱이를 착 붙잡아 줘요. 그래서 냄새를 더 잘 맡을 수 있어요. 개는 코를 핥아서 촉촉하게 유지하기도 해요.",
    source: { title: "Dog anatomy (Wikipedia)", url: W("Dog_anatomy") },
  },
  {
    id: 34,
    statement: "먹고 바로 누우면 소가 된다?",
    image: "/ox-quiz/q34.svg",
    answer: "X",
    explain:
      "사람이 소로 변할 수는 없어요! 다만 먹자마자 누우면 위 속 음식과 위산이 목 쪽으로 올라와 속이 쓰릴 수 있어요. 그래서 어른들이 조심하라고 만든 말이에요.",
    source: { title: "Gastroesophageal reflux disease (Wikipedia)", url: W("Gastroesophageal_reflux_disease") },
  },
  {
    id: 35,
    statement: "바다 동물이라도 익사할 수 있다?",
    image: "/ox-quiz/q35.svg",
    answer: "O",
    explain:
      "고래, 돌고래, 바다거북은 물고기와 달리 사람처럼 폐로 숨을 쉬어서 물 위로 올라와야 해요. 그물에 걸려 올라오지 못하면 숨을 못 쉬어 죽을 수 있어요.",
    source: { title: "Bycatch (Wikipedia)", url: W("Bycatch") },
  },
  {
    id: 36,
    statement: "혈액형이 O형인 사람은 모기에 잘 물린다?",
    image: "/ox-quiz/q36.svg",
    answer: "△",
    explain:
      "O형을 모기가 더 좋아한다는 연구가 있지만, 아니라는 연구도 있어요. 모기는 혈액형보다 우리가 내쉬는 숨, 몸의 열, 땀 냄새를 더 따라와요. 그래서 운동하고 난 뒤에 더 잘 물려요.",
    source: { title: "Mosquito (Wikipedia)", url: W("Mosquito") },
  },
  {
    id: 37,
    statement: "바나나 껍질을 밟으면 꽈당 넘어진다?",
    image: "/ox-quiz/q37.svg",
    answer: "O",
    explain:
      "일본 과학자가 실험해 보니 바나나 껍질 안쪽은 밟으면 미끄러운 젤처럼 변해서 아주 잘 미끄러졌어요. 이 연구는 재미있는 과학에 주는 '이그노벨상'을 받았어요.",
    source: { title: "Banana peel (Wikipedia)", url: W("Banana_peel") },
  },
  {
    id: 38,
    statement: "미역을 먹으면 머리카락이 빨리 자란다?",
    image: "/ox-quiz/q38.svg",
    answer: "X",
    explain:
      "미역은 몸에 좋은 음식이지만 머리카락을 빨리 자라게 하지는 않아요. 머리카락은 한 달에 약 1센티미터씩 자라고, 골고루 먹고 잘 자는 게 가장 중요해요.",
    source: { title: "Human hair growth (Wikipedia)", url: W("Human_hair_growth") },
  },
  {
    id: 39,
    statement: "돌고래는 원래 땅에 살던 육상 생물이다?",
    image: "/ox-quiz/q39.svg",
    answer: "O",
    explain:
      "아주 오래전 돌고래와 고래의 조상은 개만 한 크기로 땅 위를 걸어 다녔어요. 오랜 시간이 지나며 물속 생활에 맞게 다리가 지느러미로 바뀌었어요. 그래서 지금도 폐로 숨을 쉬어요.",
    source: { title: "Evolution of cetaceans (Wikipedia)", url: W("Evolution_of_cetaceans") },
  },
  {
    id: 40,
    statement: "스파이로 일하는 사람이 진짜 있다?",
    image: "/ox-quiz/q40.svg",
    answer: "O",
    explain:
      "나라를 지키기 위해 몰래 정보를 모으는 사람들이 실제로 있어요. 우리나라에도 이런 일을 하는 '국가정보원'이 있어요. 영화처럼 멋진 장비보다 꼼꼼한 조사가 더 중요하대요.",
    source: { title: "Espionage (Wikipedia)", url: W("Espionage") },
  },
  {
    id: 41,
    statement: "인공지능이 발전하면 사람이 일할 필요가 없다?",
    image: "/ox-quiz/q41.svg",
    answer: "△",
    explain:
      "인공지능이 사람 대신 하는 일이 점점 많아지고 있어요. 하지만 새로운 일이 생기기도 하고, 사람만 할 수 있는 일도 있어서 앞으로 어떻게 될지는 아무도 확실히 몰라요.",
    source: { title: "Technological unemployment (Wikipedia)", url: W("Technological_unemployment") },
  },
  {
    id: 42,
    statement: "손가락을 뚝뚝 꺾으면 관절염이 생긴다?",
    image: "/ox-quiz/q42.svg",
    answer: "X",
    explain:
      "한 의사가 60년 동안 왼손만 꺾고 오른손은 안 꺾어 봤더니, 두 손 모두 관절염이 생기지 않았어요. '뚝' 소리는 관절 안에 있던 공기 방울이 터지는 소리예요.",
    source: { title: "Cracking joints (Wikipedia)", url: W("Cracking_joints") },
  },
  {
    id: 43,
    statement: "날지 못하는 새가 있다?",
    image: "/ox-quiz/q43.svg",
    answer: "O",
    explain:
      "펭귄, 타조, 키위는 새지만 날지 못해요. 펭귄은 날개로 물속을 헤엄치고, 타조는 튼튼한 다리로 자동차만큼 빨리 달려요.",
    source: { title: "Flightless bird (Wikipedia)", url: W("Flightless_bird") },
  },
  {
    id: 44,
    statement: "가슴이 두근거리면 사랑에 빠진 것이다?",
    image: "/ox-quiz/q44.svg",
    answer: "△",
    explain:
      "좋아하는 사람을 보면 가슴이 두근거릴 수 있어요. 하지만 달리기를 했을 때, 깜짝 놀랐을 때, 무서울 때도 두근거려요. 그래서 두근거림만으로는 알 수 없어요.",
    source: { title: "Misattribution of arousal (Wikipedia)", url: W("Misattribution_of_arousal") },
  },
  {
    id: 45,
    statement: "태양은 주황색이다?",
    image: "/ox-quiz/q45.svg",
    answer: "X",
    explain:
      "우주에서 보면 태양 빛은 사실 하얀색이에요. 지구의 공기를 지나오면서 파란빛이 흩어져서 노랗게 보이고, 해가 질 때는 더 많이 흩어져서 주황색이나 빨간색으로 보여요.",
    source: { title: "Sunlight (Wikipedia)", url: W("Sunlight") },
  },
  {
    id: 46,
    statement: "아주 고약한 냄새가 나는 꽃이 있다?",
    image: "/ox-quiz/q46.svg",
    answer: "O",
    explain:
      "'시체꽃'이라고도 부르는 타이탄 아룸은 사람 키보다 크게 피고, 썩은 고기 같은 냄새가 나요. 이 냄새로 파리와 딱정벌레를 불러 꽃가루를 옮기게 해요.",
    source: { title: "Amorphophallus titanum (Wikipedia)", url: W("Amorphophallus_titanum") },
  },
  {
    id: 47,
    statement: "메기가 요란하게 날뛰면 지진이 일어난다?",
    image: "/ox-quiz/q47.svg",
    answer: "△",
    explain:
      "일본에는 땅속 커다란 메기가 날뛰면 지진이 난다는 옛이야기가 있어요. 지진 전에 동물이 이상하게 행동했다는 이야기도 많지만, 과학자들은 아직 이걸로 지진을 미리 알 수 있다고 밝히지 못했어요.",
    source: { title: "Earthquake prediction (Wikipedia)", url: W("Earthquake_prediction") },
  },
  {
    id: 48,
    statement: "욕실에서 부르면 노래 실력이 좋아진다?",
    image: "/ox-quiz/q48.svg",
    answer: "X",
    explain:
      "욕실은 벽이 단단하고 매끈해서 소리가 이리저리 울려요. 그래서 노래가 더 크고 듣기 좋게 들릴 뿐, 실력이 늘어난 건 아니에요.",
    source: { title: "Reverberation (Wikipedia)", url: W("Reverberation") },
  },
  {
    id: 49,
    statement: "신데렐라는 유리 구두를 신고 있지 않았다?",
    image: "/ox-quiz/q49.svg",
    answer: "O",
    explain:
      "신데렐라 이야기는 나라마다 여러 가지예요. 우리가 아는 프랑스 이야기에서는 유리 구두지만, 독일의 그림 형제 이야기에서는 금 구두를 신어요.",
    source: { title: "Cinderella (Wikipedia)", url: W("Cinderella") },
    review: "유명한 페로 판은 유리 구두가 맞아요. 이야기에 따라 다르니 △가 더 정확할 수 있어요.",
  },
  {
    id: 50,
    statement: "코딱지는 병균 덩어리이다?",
    image: "/ox-quiz/q50.svg",
    answer: "O",
    explain:
      "코 안의 끈적한 콧물은 숨 쉴 때 들어오는 먼지와 세균을 붙잡아요. 그게 말라서 굳은 것이 코딱지예요. 그래서 코딱지에는 세균이 많으니 먹으면 안 돼요!",
    source: { title: "Mucus (Wikipedia)", url: W("Mucus") },
  },
  {
    id: 51,
    statement: "감기는 남에게 옮기면 바로 낫는다?",
    image: "/ox-quiz/q51.svg",
    answer: "X",
    explain:
      "감기 바이러스는 나눠 주는 게 아니라 다른 사람에게 새로 퍼지는 거예요. 내 몸의 감기는 몸속 면역 군대가 바이러스를 물리쳐야 나아요. 옮겨도 나는 그대로 아파요.",
    source: { title: "Common cold (Wikipedia)", url: W("Common_cold") },
  },
  {
    id: 52,
    statement: "번데기 속은 흐물흐물한 액체이다?",
    image: "/ox-quiz/q52.svg",
    answer: "O",
    explain:
      "애벌레가 번데기가 되면 몸의 대부분이 녹아서 죽처럼 흐물흐물해져요. 그 속에서 날개, 다리, 더듬이를 새로 만들어 나비로 다시 태어나요.",
    source: { title: "Pupa (Wikipedia)", url: W("Pupa") },
  },
  {
    id: 53,
    statement: "게의 내장이라고 부르는 건 사실 뇌이다?",
    image: "/ox-quiz/q53.svg",
    answer: "X",
    explain:
      "게 껍데기 안의 노란 부분은 뇌가 아니라 '중장선'이에요. 사람의 간과 이자처럼 음식을 소화하고 영양분을 모아 두는 일을 해요. 게의 뇌는 아주 작아요.",
    source: { title: "Hepatopancreas (Wikipedia)", url: W("Hepatopancreas") },
  },
  {
    id: 54,
    statement: "빙수 시럽은 전부 같은 맛이다?",
    image: "/ox-quiz/q54.svg",
    answer: "O",
    explain:
      "딸기, 멜론, 레몬 빙수 시럽은 대부분 단맛은 같고 색깔과 향만 달라요. 눈으로 색을 보고 코로 향을 맡으면 뇌가 '딸기 맛이네!' 하고 다르게 느끼는 거예요.",
    source: { title: "Flavor (Wikipedia)", url: W("Flavor") },
    review: "일본 빙수 시럽(가키고리)에 대한 이야기예요. 과즙을 넣은 시럽은 맛이 달라서, 표현을 '대부분'으로 바꾸는 것도 방법이에요.",
  },
  {
    id: 55,
    statement: "사람이 죽는 원인 1위는 질병이다?",
    image: "/ox-quiz/q55.svg",
    answer: "O",
    explain:
      "사람이 세상을 떠나는 가장 큰 이유는 사고가 아니라 심장병이나 암 같은 병이에요. 그래서 골고루 먹고, 운동하고, 건강검진을 받는 게 중요해요.",
    source: { title: "The top 10 causes of death (WHO)", url: "https://www.who.int/news-room/fact-sheets/detail/the-top-10-causes-of-death" },
    review: "원문은 '사람이 죽은 원인'이었어요. '죽는 원인'으로 고쳤어요.",
    sensitive: true,
  },
  {
    id: 56,
    statement: "검은 고양이가 스쳐 지나가면 불행한 일이 생긴다?",
    image: "/ox-quiz/q56.svg",
    answer: "X",
    explain:
      "검은 고양이는 불행과 아무 상관이 없어요. 오히려 영국이나 일본에서는 검은 고양이가 행운을 가져온다고 믿기도 해요. 나라마다 믿는 게 다른 걸 보면 그냥 옛이야기예요.",
    source: { title: "Black cat (Wikipedia)", url: W("Black_cat") },
  },
  {
    id: 57,
    statement: "연어의 살은 분홍색이 아니다?",
    image: "/ox-quiz/q57.svg",
    answer: "O",
    explain:
      "연어 살은 원래 하얀색에 가까워요. 바다에서 새우나 크릴처럼 붉은 색소가 든 먹이를 먹어서 살이 분홍색으로 물드는 거예요. 플라밍고가 분홍색인 것도 같은 이유예요.",
    source: { title: "Astaxanthin (Wikipedia)", url: W("Astaxanthin") },
  },
  {
    id: 58,
    statement: "나이에 따라 잘 보이는 색이 다르다?",
    image: "/ox-quiz/q58.svg",
    answer: "O",
    explain:
      "갓 태어난 아기는 빨간색처럼 진한 색부터 보기 시작해요. 할머니 할아버지는 눈 속 렌즈가 조금씩 노랗게 변해서 파란색이나 보라색이 잘 안 보일 수 있어요.",
    source: { title: "Color vision (Wikipedia)", url: W("Color_vision") },
  },
  {
    id: 59,
    statement: "블루베리를 먹으면 눈이 좋아진다?",
    image: "/ox-quiz/q59.svg",
    answer: "X",
    explain:
      "블루베리는 맛있고 몸에 좋은 과일이지만, 먹는다고 시력이 좋아진다는 증거는 없어요. 옛날 전쟁 때 '조종사들이 블루베리를 먹고 밤에 잘 본다'는 소문이 퍼진 게 시작이에요.",
    source: { title: "Bilberry (Wikipedia)", url: W("Bilberry") },
  },
  {
    id: 60,
    statement: "몸집이 거대한 괴물은 지구에서 살 수 없다?",
    image: "/ox-quiz/q60.svg",
    answer: "O",
    explain:
      "몸이 2배 커지면 무게는 8배나 무거워지지만 뼈의 힘은 4배밖에 세지지 않아요. 그래서 영화 속 괴물처럼 커지면 자기 무게를 못 버티고 뼈가 부러져요.",
    source: { title: "Square–cube law (Wikipedia)", url: W("Square%E2%80%93cube_law") },
  },
  {
    id: 61,
    statement: "즐거운 시간은 눈 깜짝할 사이에 지나간다?",
    image: "/ox-quiz/q61.svg",
    answer: "O",
    explain:
      "재미있는 일에 푹 빠지면 시계를 볼 틈이 없어서 시간이 금방 지나간 것처럼 느껴져요. 반대로 지루하면 시간을 자꾸 세게 돼서 아주 길게 느껴져요. 실제 시간은 똑같아요.",
    source: { title: "Time perception (Wikipedia)", url: W("Time_perception") },
  },
];
