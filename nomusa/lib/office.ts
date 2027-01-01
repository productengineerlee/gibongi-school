/** 사무소 정보. 바뀌면 여기만 고친다. */
export const OFFICE = {
  name: "공인노무사 유정민 사무소",
  person: "유정민",
  tagline: "춘천의 노동 현장을 아는 노동행정 전문가",
  address: "강원특별자치도 춘천시 지석로 80, 1층 156호",
  building: "퇴계동, 시너스카펠라복합빌딩",
  mapQuery: "강원특별자치도 춘천시 지석로 80",
  tel: "033-818-3401",
  fax: "033-815-5509",
  blog: "https://m.blog.naver.com/db009",
  career: [
    "전) 강원지방노동위원회 사무국장",
    "전) 고용노동부 강원지청 근로개선지도과장",
    "전) 고용노동부 강원지청 산재예방지도과장",
  ],
} as const;

export const TEL_HREF = `tel:${OFFICE.tel.replaceAll("-", "")}`;

/** 공개 전 시안이면 true. 위쪽 띠가 보이고 검색에 잡히지 않는다. */
export const DRAFT = true;
