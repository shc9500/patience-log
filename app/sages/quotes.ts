import type { StaticImageData } from "next/image";
import aristotle from "./aristotle.jpg";
import aurelius from "./aurelius.jpg";
import confucius from "./confucius.jpg";
import epictetus from "./epictetus.jpg";
import laozi from "./laozi.jpg";
import mencius from "./mencius.jpg";
import seneca from "./seneca.jpg";
import xunzi from "./xunzi.jpg";

type Quote = { name: string; source: string; text: string; face: StaticImageData };

// 원전에서 확인한 말만 넣는다. 원문과 그림 출처는 README.md에 있다. 동양과 서양을 번갈아 둔다.
export const QUOTES: Quote[] = [
  {
    name: "공자",
    source: "논어",
    text: "작은 것을 참지 못하면 큰일을 그르친다.",
    face: confucius,
  },
  {
    name: "에픽테토스",
    source: "엥케이리디온",
    text: "즐거움이 유혹하면 휩쓸리지 말고, 잠시 미루어 시간을 벌어라.",
    face: epictetus,
  },
  {
    name: "순자",
    source: "순자",
    text: "반걸음이 쌓이지 않으면 천 리에 이를 수 없다.",
    face: xunzi,
  },
  {
    name: "세네카",
    source: "도덕 서한",
    text: "자신을 다스리는 것이 가장 큰 다스림이다.",
    face: seneca,
  },
  {
    name: "노자",
    source: "도덕경",
    text: "남을 이기는 사람은 힘이 있고, 자신을 이기는 사람은 강하다.",
    face: laozi,
  },
  {
    name: "아리스토텔레스",
    source: "니코마코스 윤리학",
    text: "즐거움을 참으면 절제하는 사람이 되고, 그렇게 되면 더 잘 참을 수 있다.",
    face: aristotle,
  },
  {
    name: "맹자",
    source: "맹자",
    text: "하늘은 마음을 흔들고 참을성을 길러, 못하던 일을 해내게 한다.",
    face: mencius,
  },
  {
    name: "마르쿠스 아우렐리우스",
    source: "명상록",
    text: "타고난 힘으로 견디지 못할 일은 누구에게도 일어나지 않는다.",
    face: aurelius,
  },
];
