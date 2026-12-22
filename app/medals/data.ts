// 메달의 종류. ring은 테두리, ribbon은 횟수를 적는 띠, text는 첫 화면 위 작은 메달의 색이다.
export const TIERS = {
  bronze: {
    name: "동메달",
    ring: "border-orange-400",
    ribbon: "bg-orange-400",
    text: "text-orange-400",
  },
  silver: {
    name: "은메달",
    ring: "border-slate-300",
    ribbon: "bg-slate-300",
    text: "text-slate-400",
  },
  gold: {
    name: "금메달",
    ring: "border-amber-300",
    ribbon: "bg-amber-400",
    text: "text-amber-400",
  },
  emerald: {
    name: "에메랄드 메달",
    ring: "border-emerald-300",
    ribbon: "bg-emerald-400",
    text: "text-emerald-400",
  },
  diamond: {
    name: "다이아몬드 메달",
    ring: "border-cyan-200",
    ribbon: "bg-cyan-300",
    text: "text-cyan-400",
  },
};
export type Tier = keyof typeof TIERS;

export type MedalInfo = {
  // 이만큼 참으면 받는다.
  goal: number;
  tier: Tier;
  name: string;
  // 받는 순간 축하 팝업에서 하는 말
  title: string;
  body: string;
};

// 1, 3, 5, 7, 10번, 그 뒤로는 100번까지 5번마다 하나씩 받는다.
// 며칠 연속이 아니라 쌓인 횟수로 받는다. 무너진 날이 있어도 줄지 않는다(PRD 지킬 것 1).
export const MEDALS: MedalInfo[] = [
  {
    goal: 1,
    tier: "bronze",
    name: "첫 참음",
    title: "이걸 참아?!",
    body: "첫 번째부터 해내 버렸네. 시작한 것만으로도 너 진짜 대단해!",
  },
  {
    goal: 3,
    tier: "bronze",
    name: "참을 인 셋",
    title: "세 번이나?! 너 뭐야!",
    body: "참을 인(忍)이 벌써 셋이야. 한 번은 우연이어도 세 번은 실력이지!",
  },
  {
    goal: 5,
    tier: "bronze",
    name: "다섯 손가락",
    title: "다섯 번! 손뼉 쳐!",
    body: "다섯 손가락을 꽉 채웠어. 너 짱이야, 진짜 짱이야!",
  },
  {
    goal: 7,
    tier: "bronze",
    name: "럭키 세븐",
    title: "럭키 세븐!!",
    body: "운이 아니라 네가 다 해낸 거야. 이리 와, 부둥부둥!",
  },
  {
    goal: 10,
    tier: "silver",
    name: "두 자릿수",
    title: "두 자릿수 돌파!!!",
    body: "열 번을 참는 사람이 어딨어? 여기 있네! 최고야, 최고!",
  },
  {
    goal: 15,
    tier: "silver",
    name: "참기 특기생",
    title: "열다섯 번이라니!",
    body: "이쯤 되면 참는 게 특기 아니야? 자랑하고 다녀도 돼!",
  },
  {
    goal: 20,
    tier: "silver",
    name: "스무 고개",
    title: "스무 번!! 이게 돼?",
    body: "되네! 네가 하니까 되네! 너무 멋있어서 할 말을 잃었어!",
  },
  {
    goal: 25,
    tier: "silver",
    name: "사분의 일",
    title: "백 번의 4분의 1!",
    body: "벌써 여기까지 왔어? 말도 안 돼, 너 진짜 대단해!",
  },
  {
    goal: 30,
    tier: "gold",
    name: "든든한 방패",
    title: "서른 번째 승리!",
    body: "서른 번이나 너를 지켜 냈어. 완전 든든해, 완전 멋져!",
  },
  {
    goal: 35,
    tier: "gold",
    name: "전설의 시작",
    title: "또 해냈어, 또!",
    body: "서른다섯 번이면 이제 전설의 시작이지. 정말 짱이야!",
  },
  {
    goal: 40,
    tier: "gold",
    name: "믿기 힘든 사람",
    title: "마흔 번?! 진짜로?",
    body: "보고도 안 믿겨. 이 어려운 걸 네가 계속 해내고 있어!",
  },
  {
    goal: 45,
    tier: "gold",
    name: "못 말리는 사람",
    title: "아무도 널 못 말려!",
    body: "마흔다섯 번이나 이긴 사람, 그게 바로 너야. 최고야!",
  },
  {
    goal: 50,
    tier: "gold",
    name: "반환점",
    title: "50번!!! 절반 왔다!!!",
    body: "백 번까지 반이나 왔어! 현인들도 모두 일어나 박수 치는 중이야!",
  },
  {
    goal: 55,
    tier: "emerald",
    name: "기적 말고 실력",
    title: "쉰다섯 번의 기적!",
    body: "아니, 기적이 아니라 실력이야. 부둥부둥 백 번 해 줄게!",
  },
  {
    goal: 60,
    tier: "emerald",
    name: "교장 선생님",
    title: "예순 번!! 박수!!",
    body: "참을성 학교가 있으면 네가 교장 선생님이야!",
  },
  {
    goal: 65,
    tier: "emerald",
    name: "또 참은 사람",
    title: "이걸 또 참아?!",
    body: "예순다섯 번째인데도 매번 놀라워. 너 진짜 짱이야!",
  },
  {
    goal: 70,
    tier: "emerald",
    name: "공자의 스승",
    title: "일흔 번, 이건 전설!",
    body: "공자님도 한 수 배우러 오시겠어. 완전 대단해!",
  },
  {
    goal: 75,
    tier: "emerald",
    name: "사분의 삼",
    title: "4분의 3 지점 통과!",
    body: "여기까지 온 너를 좀 봐. 눈물 나게 멋있다, 진짜!",
  },
  {
    goal: 80,
    tier: "diamond",
    name: "되는 사람",
    title: "여든 번!! 말이 돼?",
    body: "돼! 네가 했잖아! 최고야, 최고라고!",
  },
  {
    goal: 85,
    tier: "diamond",
    name: "참기의 신",
    title: "참기의 신 등장!",
    body: "이제는 유혹이 너를 보면 도망가겠어. 완전 무적이야!",
  },
  {
    goal: 90,
    tier: "diamond",
    name: "백의 문턱",
    title: "아흔 번!!! 떨린다!",
    body: "백 번이 코앞이야! 우리 지금 다 같이 발 구르는 중이야!",
  },
  {
    goal: 95,
    tier: "diamond",
    name: "다섯 걸음 앞",
    title: "딱 다섯 번 남았어!!",
    body: "아흔다섯 번을 참다니, 너 진짜 뭐야? 심장이 두근거려!",
  },
  {
    goal: 100,
    tier: "diamond",
    name: "백 번의 전설",
    title: "백 번!!!!! 전설이다!!!",
    body: "참을 인 백 개를 네 손으로 채웠어. 세상에서 네가 제일 대단해!",
  },
];

// 방금 이 횟수가 되어 받은 메달. 받는 횟수가 아니면 없다.
export const medalAt = (count: number) =>
  MEDALS.find(({ goal }) => goal === count);

export const nextMedal = (count: number) =>
  MEDALS.find(({ goal }) => goal > count);

// 레벨은 지금까지 모은 메달 수다.
export const levelOf = (count: number) =>
  MEDALS.filter(({ goal }) => goal <= count).length;
