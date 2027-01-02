/**
 * 속담 카드 삽화. 그림은 public/sokdam/art/이름.webp (960×640)이고,
 * 장면 설명은 scripts/sokdam-scenes.txt, 만드는 법은 scripts/make-sokdam-art.mjs 에 있다.
 * 같은 이름의 그림을 바꾸면 VERSION을 올려야 기기에 남은 옛 그림이 바뀐다.
 */
const VERSION = 1;

const artUrl = (name: string) => `/sokdam/art/${name}.webp?v=${VERSION}`;

export function SokdamArt({ name, lazy = false }: { name: string; lazy?: boolean }) {
  return (
    // 이미 작게 줄여 둔 파일이라 next/image의 변환을 거치지 않는다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={name}
      src={artUrl(name)}
      alt=""
      width={960}
      height={640}
      loading={lazy ? "lazy" : undefined}
      decoding="async"
      className="h-auto w-full bg-[#FFF6E0]"
    />
  );
}

/** 다음 카드 그림을 미리 받아 둔다. */
export function SokdamArtPreload({ name }: { name: string }) {
  return <link rel="preload" as="image" href={artUrl(name)} />;
}
