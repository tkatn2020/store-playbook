# 섹터 내용 파일 형식

섹터 하나 = `content/sectors/NN.json` 파일 하나(NN은 `01`~`12`). 파일을 추가하면 `content/manifest.json` 의 `ready` 에 번호를 넣고 `version` 을 올린다.

```json
{
  "id": "01",
  "updated": "2026-12-09",
  "blocks": [ { "type": "intro", "text": "…" }, … ]
}
```

블록은 위에서 아래 순서대로 그려진다. 모든 블록은 선택 칸 `title` 을 받는다. 필수 칸이 빠지거나 모르는 `type` 이면 그 블록만 건너뛴다(콘솔에 경고).

| type | 필수 칸 | 모양과 움직임 |
|---|---|---|
| `intro` | `text` | 섹터 소개 문단 |
| `steps` | `items[{title, body?}]` 1개 이상 | 단계 카드 한 장씩 넘김, 진행 점, 이전·다음 버튼 |
| `flow` | `items[{label, note?}]` | 순서도, 연결선이 차례로 채워짐. 좁은 화면에서는 세로 |
| `decision` | `question`, `branches[{when, then}]` | 갈림길 도표, 갈래가 차례로 펼쳐짐 |
| `dialogue` | `lines[{who: "staff" 또는 "customer", text}]` | 말풍선. 직원은 오른쪽 남색, 고객은 왼쪽 흰색 |
| `diagram` | `src`(`diagrams/이름.svg`), `spots[{n?, label, body?}]` | `content/diagrams/` 의 SVG + 번호 설명 목록 |
| `compare` | `do[]`, `dont[]` | 「이렇게 / 이렇게는 안 돼요」 두 칸 |
| `cautions` | `items[]` | 주의 목록 |
| `summary` | `points[]` | 섹터 맨 아래 요약 카드 |
| `refs` | `items[{title, summary, url, kind?, source?, points?[]}]` | 참고 자료 카드. `url` 은 `https://…`(새 창, 「원문 보기」) 또는 `#/ref/이름`(사이트 안 글, 「글 읽기」)만 |
| `para` | `paragraphs[]` | 글 본문 문단. `**굵게**` 만 강조로 바뀐다 |
| `image` | `src`(`images/이름.png·jpg·webp`), `alt?`, `caption?` | `content/images/` 의 사진·캡처 |

## 예시

```json
{
  "id": "01",
  "updated": "2026-12-09",
  "blocks": [
    { "type": "intro", "text": "고객이 들어온 순간부터 상담석에 앉기까지의 응대 흐름입니다." },
    { "type": "steps", "title": "진행 순서", "items": [
      { "title": "맞이 인사", "body": "문이 열리면 3초 안에 먼저 인사합니다." },
      { "title": "방문 목적 확인", "body": "예약, 검사, 수령, AS 중 무엇인지 확인합니다." }
    ] },
    { "type": "dialogue", "title": "이렇게 말해요", "lines": [
      { "who": "staff", "text": "어서 오세요. 예약하신 분이실까요?" },
      { "who": "customer", "text": "네, 3시에 예약했어요." }
    ] },
    { "type": "summary", "points": ["먼저 다가가서, 이름을 불러 맞이합니다."] }
  ]
}
```

`body` 와 말풍선의 줄바꿈(`\n`)은 화면에서도 줄바꿈으로 보인다(단계 카드).

## 참고 자료 안의 글 한 편

사용자가 직접 쓴 글은 `content/refs/이름.json` 에 두고 `#/ref/이름` 으로 연다(이름은 영문 소문자·숫자·`-`). 12번 섹터의 `refs` 카드에서 이 주소로 연결한다. 남이 쓴 논문·칼럼은 원문 파일을 올리지 않고 요약과 https 링크만 쓴다.

```json
{ "title": "글 제목", "author": "조엘", "updated": "2026-12-09", "blocks": [ … ] }
```
