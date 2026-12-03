export const SCHEMA = 'tower-race-course/v1';
export const MAX_QUESTIONS = 54;
export const COLORS = ['#68dfc6', '#ff947c', '#bbb0ff'];
export const DEMO = {
  schema: SCHEMA, id: 'demo-tower-v1', title: '처음 만나는 점프 타워',
  description: '조작법을 익히는 체험 코스예요. 나중에 원하는 학습 문제로 바꿔 보세요.',
  checkpointEvery: 3,
  questions: [
    ['첫걸음', '가까운 다음 발판으로 뛰려면 어떤 버튼을 누를까요?', ['점프', '소리', '처음으로'], 0, '다음 발판을 바라보고 앞으로 움직이면서 점프를 한 번 눌러요.'],
    ['첫걸음', '문제 광장에 도착했어요. 다음 층으로 가려면?', ['아무 발판이나 밟아요', '정답 발판을 골라요', '계속 기다려요'], 1, '정답을 고르면 문이 열려요. 번호 발판과 초록 징검다리를 직접 건너 다음 층으로 가요.'],
    ['첫걸음', '일반 모드에서 초록 깃발은 무엇을 뜻할까요?', ['결승점', '위험한 곳', '떨어졌을 때 돌아오는 곳'], 2, '아래 발판에 착지하면 그곳에서 다시 올라가요. 타워 바닥 아래까지 떨어지면 저장한 깃발에서 시작해요.'],
    ['한 걸음 더', '컴퓨터에서 점프할 때 사용하는 키는?', ['스페이스', 'Esc', 'M'], 0, '스페이스는 점프, Esc는 일시 정지예요. 숫자 1·2·3으로 답을 고를 수도 있어요.'],
    ['한 걸음 더', '움직이는 발판을 만났어요. 언제 점프하면 좋을까요?', ['가까이 왔을 때', '가장 멀리 있을 때', '화면 밖으로 사라졌을 때'], 0, '주황 발판은 옆이나 위아래로 움직여요. 가까워지는 순간에 발판 끝에서 직접 뛰어 보세요.'],
    ['한 걸음 더', '쉬는 시간에 기록 시계를 멈추려면?', ['소리를 꺼요', '일시 정지를 눌러요', '계속 움직여요'], 1, '일시 정지 중에는 기록 시간이 흐르지 않아요. 준비되면 이어서 할 수 있어요.'],
    ['정상을 향해', '다른 학습 내용으로 바꾸려면 어디로 가야 할까요?', ['콘텐츠 편집', '점프 버튼', '정상 깃발'], 0, '처음 화면의 콘텐츠 편집에서 제목, 문제, 보기, 정답과 해설을 바꿀 수 있어요.'],
    ['정상을 향해', '내가 편집한 코스를 다른 기기에서 열려면?', ['화면만 새로 고쳐요', '공유 링크나 코스 파일을 전달해요', '소리를 더 크게 해요'], 1, '저장한 코스 파일을 불러오거나, 콘텐츠 편집에서 만든 공유 링크를 열면 같은 문제로 플레이할 수 있어요.'],
    ['정상을 향해', '정상에 도착한 뒤 확인할 수 있는 것은?', ['다른 학생 전체 순위', '실시간 반 순위', '이번 기록과 이 기기의 최고 기록'], 2, '최고 기록은 같은 코스와 모드별로 이 기기에 저장돼요. 나의 이전 기록에 도전해 보세요.']
  ].map((q, i) => ({id: `demo-${i + 1}`, category: q[0], prompt: q[1], options: q[2], answer: q[3], explanation: q[4], image: ''}))
};

export const DIFFICULTY_META = {
  easy: { id: 'allstar-easy-7', label: '이지', tag: '이지 난이도', floors: 7 },
  normal: { id: 'allstar-normal-13', label: '노말', tag: '노말 난이도', floors: 13 },
  hard: { id: 'allstar-hard-20', label: '하드', tag: '하드 난이도', floors: 20 }
};
export const BUILT_IN_COURSES = [
  {
    "schema": "tower-race-course/v1",
    "id": "allstar-easy-7",
    "title": "올스타 캐릭터 타워 · 이지 (7층)",
    "description": "티니핑·브롤스타즈·치이카와 대표 캐릭터 7문제로 가볍게 도전해요.",
    "checkpointEvery": 3,
    "questions": [
      {
        "id": "allstar-q01",
        "category": "1구역 · 워밍업 광장",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "하츄핑",
          "조아핑",
          "샤샤핑"
        ],
        "answer": 0,
        "explanation": "하츄핑은 이모션 왕국 로미 공주의 단짝이자 '사랑의 티니핑'으로, 캐치! 티니핑 전 시즌에 걸쳐 함께하는 메인 로열 티니핑이에요.",
        "image": "./assets/characters/q01.png"
      },
      {
        "id": "allstar-q02",
        "category": "1구역 · 워밍업 광장",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "하치와레",
          "치이카와",
          "우사기"
        ],
        "answer": 1,
        "explanation": "치이카와는 겁이 많고 눈물이 많지만 친구를 위해 용기를 내는 주인공으로, 분홍색 사스마타를 무기로 사용해요.",
        "image": "./assets/characters/q02.png"
      },
      {
        "id": "allstar-q03",
        "category": "1구역 · 워밍업 광장",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "샌디",
          "크로우",
          "레온"
        ],
        "answer": 2,
        "explanation": "레온은 가까울수록 강해지는 표창을 던지고, 특수 공격으로 일정 시간 투명해져 은신할 수 있는 전설 어쌔신이에요.",
        "image": "./assets/characters/q03.png"
      },
      {
        "id": "allstar-q04",
        "category": "1구역 · 워밍업 광장",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "아자핑",
          "바로핑",
          "똑똑핑"
        ],
        "answer": 1,
        "explanation": "바로핑은 1기 로열 티니핑 중 '올바름의 티니핑'으로, 규칙과 질서를 중요하게 여기며 말끝에 '바롬!'을 붙여요.",
        "image": "./assets/characters/q04.png"
      },
      {
        "id": "allstar-q05",
        "category": "1구역 · 워밍업 광장",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "우사기(토끼)",
          "모몽가",
          "쿠리만쥬"
        ],
        "answer": 0,
        "explanation": "우사기(토끼)는 '우라', '야하' 같은 괴성을 지르며 거침없이 행동하는 노란 토끼 캐릭터예요.",
        "image": "./assets/characters/q05.png"
      },
      {
        "id": "allstar-q06",
        "category": "2구역 · 스타터 타워",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "스프라우트",
          "거스",
          "스파이크"
        ],
        "answer": 2,
        "explanation": "스파이크는 대사가 전혀 없는 선인장 브롤러로, 터질 때 가시가 사방으로 퍼지는 선인장 수류탄을 던져요.",
        "image": "./assets/characters/q06.png"
      },
      {
        "id": "allstar-q07",
        "category": "2구역 · 스타터 타워",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "우사기",
          "하치와레(가르마)",
          "시사"
        ],
        "answer": 1,
        "explanation": "하치와레(가르마)는 주연 삼인방 중 유일하게 정확한 문장으로 말하며, 동굴 집에서 살고 파란색 사스마타를 써요.",
        "image": "./assets/characters/q07.png"
      }
    ]
  },
  {
    "schema": "tower-race-course/v1",
    "id": "allstar-normal-13",
    "title": "올스타 캐릭터 타워 · 노말 (13층)",
    "description": "인기 주연과 단골 캐릭터 13문제로 실력을 겨뤄 보세요.",
    "checkpointEvery": 3,
    "questions": [
      {
        "id": "allstar-q08",
        "category": "2구역 · 스타터 타워",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "에드거",
          "모티스",
          "팽"
        ],
        "answer": 0,
        "explanation": "에드거는 시간이 지나면 특수 공격이 자동으로 차올라 벽을 넘어 도약할 수 있고, 일반 공격을 맞힐 때마다 체력을 회복해요.",
        "image": "./assets/characters/q08.png"
      },
      {
        "id": "allstar-q09",
        "category": "2구역 · 스타터 타워",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "바로핑",
          "믿어핑",
          "아자핑"
        ],
        "answer": 2,
        "explanation": "아자핑은 1기 로열 티니핑 중 '용기의 티니핑'으로, 로미와 함께 '프린세스 스타'로 변신해요.",
        "image": "./assets/characters/q09.png"
      },
      {
        "id": "allstar-q10",
        "category": "2구역 · 스타터 타워",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "페니",
          "제시",
          "팸"
        ],
        "answer": 1,
        "explanation": "제시는 특수 공격으로 적을 자동으로 공격하는 터렛 '스크래피'를 설치하는 초희귀 브롤러예요.",
        "image": "./assets/characters/q10.png"
      },
      {
        "id": "allstar-q11",
        "category": "3구역 · 구름 다리",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "모몽가(하늘다람쥐)",
          "치이카와",
          "카니"
        ],
        "answer": 0,
        "explanation": "모몽가(하늘다람쥐)는 복슬복슬한 꼬리를 가지고 귀여운 척 떼를 자주 쓰며, 이기적이고 철없는 성격으로 주변을 당황하게 해요.",
        "image": "./assets/characters/q11.png"
      },
      {
        "id": "allstar-q12",
        "category": "3구역 · 구름 다리",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "라라핑",
          "해핑",
          "차차핑"
        ],
        "answer": 2,
        "explanation": "차차핑은 1기 로열 티니핑 중 '희망의 티니핑'으로, 로미와 함께 '프린세스 클로버'로 변신해요.",
        "image": "./assets/characters/q12.png"
      },
      {
        "id": "allstar-q13",
        "category": "3구역 · 구름 다리",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "레온",
          "크로우",
          "스파이크"
        ],
        "answer": 1,
        "explanation": "크로우는 독 단검을 부채꼴로 던져 지속 피해를 주고, 특수 공격으로 공중 도약해 사방에 단검을 뿌리는 전설 어쌔신이에요.",
        "image": "./assets/characters/q13.png"
      },
      {
        "id": "allstar-q14",
        "category": "3구역 · 구름 다리",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "라라핑",
          "해핑",
          "방글핑"
        ],
        "answer": 0,
        "explanation": "라라핑은 1기 로열 티니핑 중 '즐거움의 티니핑'으로, 로미와 함께 '프린세스 멜로디'로 변신해요.",
        "image": "./assets/characters/q14.png"
      },
      {
        "id": "allstar-q15",
        "category": "3구역 · 구름 다리",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "쿠리만쥬",
          "우사기",
          "랏코(해달)"
        ],
        "answer": 2,
        "explanation": "랏코(해달)는 오른쪽 눈 위에 십자 흉터가 있고 망토와 롱소드를 지닌 토벌 랭킹 1위 실력자로, 단 음식을 아주 좋아해요.",
        "image": "./assets/characters/q15.png"
      },
      {
        "id": "allstar-q16",
        "category": "4구역 · 바람의 회랑",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "콜트",
          "리코",
          "8비트"
        ],
        "answer": 1,
        "explanation": "리코는 탄환을 벽에 튕겨 공격하는 브롤러로, '통통탄 발사기' 가젯과 '슈퍼 통통탄' 스타 파워를 가지고 있어요.",
        "image": "./assets/characters/q16.png"
      },
      {
        "id": "allstar-q17",
        "category": "4구역 · 바람의 회랑",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "조아핑",
          "믿어핑",
          "방글핑"
        ],
        "answer": 0,
        "explanation": "조아핑은 2기(반짝반짝) 로열 티니핑 중 하나로, 동물들 빗질하기와 먹이 주기처럼 동물을 보살피는 일을 좋아해요.",
        "image": "./assets/characters/q17.png"
      },
      {
        "id": "allstar-q18",
        "category": "4구역 · 바람의 회랑",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "에드거",
          "멜로디",
          "모티스"
        ],
        "answer": 2,
        "explanation": "모티스는 일반 공격 자체가 앞으로 돌진하는 공격이고, 특수 공격으로 박쥐 떼를 날려 적에게 피해를 주며 체력을 회복해요.",
        "image": "./assets/characters/q18.png"
      },
      {
        "id": "allstar-q19",
        "category": "4구역 · 바람의 회랑",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "랏코",
          "쿠리만쥬(밤만쥬)",
          "시사"
        ],
        "answer": 1,
        "explanation": "쿠리만쥬(밤만쥬)는 술과 안주를 즐기는 어른스러운 성격으로, 다른 캐릭터들이 차가워서 못 버티는 냉탕에도 태연하게 들어가요.",
        "image": "./assets/characters/q19.png"
      },
      {
        "id": "allstar-q20",
        "category": "4구역 · 바람의 회랑",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "틱",
          "다이너마이크",
          "발리"
        ],
        "answer": 0,
        "explanation": "틱은 세 갈래 지뢰를 벽 너머로 던지고, 특수 공격으로 자신의 머리를 분리해 적에게 돌진시켜 폭발시키는 투척수예요.",
        "image": "./assets/characters/q20.png"
      }
    ]
  },
  {
    "schema": "tower-race-course/v1",
    "id": "allstar-hard-20",
    "title": "올스타 캐릭터 타워 · 하드 (20층)",
    "description": "마니아·희귀·최신 시즌 캐릭터 20문제로 정상에 도전해요.",
    "checkpointEvery": 4,
    "questions": [
      {
        "id": "allstar-q21",
        "category": "5구역 · 안개 신전",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "나나핑",
          "솔찌핑",
          "꾸래핑"
        ],
        "answer": 2,
        "explanation": "꾸래핑은 3기(알쏭달쏭) 열쇠 로열 티니핑 중 하나로, 늘 웃는 얼굴로 양보를 잘하고 평화를 좋아해요.",
        "image": "./assets/characters/q21.png"
      },
      {
        "id": "allstar-q22",
        "category": "5구역 · 안개 신전",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "엘 프리모",
          "로사",
          "불"
        ],
        "answer": 1,
        "explanation": "로사는 원거리 공격은 없지만 덤불(부쉬)을 잘 활용하고 특수 공격 보호막으로 근접전에서 버티는 힘이 강한 탱커예요.",
        "image": "./assets/characters/q22.png"
      },
      {
        "id": "allstar-q23",
        "category": "5구역 · 안개 신전",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "시사",
          "카니",
          "하치와레"
        ],
        "answer": 0,
        "explanation": "시사는 라멘 가게 '로우'에서 일하며 라멘 갑옷 씨를 스승님으로 따르고, 오키나와 음식과 문화에 밝은 캐릭터예요.",
        "image": "./assets/characters/q23.png"
      },
      {
        "id": "allstar-q24",
        "category": "5구역 · 안개 신전",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "포실핑",
          "말랑핑",
          "샤샤핑"
        ],
        "answer": 2,
        "explanation": "샤샤핑은 4기(새콤달콤) 디저트 로열 티니핑 중 하나로, 언제 어디서나 밝고 긍정적인 '긍정의 티니핑'이에요.",
        "image": "./assets/characters/q24.png"
      },
      {
        "id": "allstar-q25",
        "category": "5구역 · 안개 신전",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "게일",
          "루",
          "앰버"
        ],
        "answer": 1,
        "explanation": "루는 특수 공격으로 적들이 미끄러져 방향을 바꾸기 어렵게 만드는 빙판 지역을 까는 컨트롤러 브롤러예요.",
        "image": "./assets/characters/q25.png"
      },
      {
        "id": "allstar-q26",
        "category": "6구역 · 별빛 고원",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "카니(헌책방)",
          "시사",
          "치이카와"
        ],
        "answer": 0,
        "explanation": "카니(헌책방)는 '古本(헌책)' 표지판을 걸고 제초 검정 교재·만화책·레시피집 등을 팔며 모몽가와 자주 어울려요.",
        "image": "./assets/characters/q26.png"
      },
      {
        "id": "allstar-q27",
        "category": "6구역 · 별빛 고원",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "솔찌핑",
          "꾸래핑",
          "나나핑"
        ],
        "answer": 2,
        "explanation": "나나핑은 3기(알쏭달쏭) 로열 티니핑 중 하나로, 열정과 자신감이 넘치지만 체력이 부족해 가끔 허당 같은 모습을 보여요.",
        "image": "./assets/characters/q27.png"
      },
      {
        "id": "allstar-q28",
        "category": "6구역 · 별빛 고원",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "페니",
          "미스터 P",
          "니타"
        ],
        "answer": 1,
        "explanation": "미스터 P는 벽을 넘어 튕기는 여행 가방을 던지고, 특수 공격으로 '짐꾼'을 소환하는 포탑을 설치해요.",
        "image": "./assets/characters/q28.png"
      },
      {
        "id": "allstar-q29",
        "category": "6구역 · 별빛 고원",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "포실핑",
          "샤샤핑",
          "말랑핑"
        ],
        "answer": 0,
        "explanation": "포실핑은 4기(새콤달콤) 디저트 로열 티니핑 중 하나로, 다정하고 상냥한 성격을 지닌 '순수의 티니핑'이에요.",
        "image": "./assets/characters/q29.png"
      },
      {
        "id": "allstar-q30",
        "category": "6구역 · 별빛 고원",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "릴리",
          "오티스",
          "코델리우스"
        ],
        "answer": 2,
        "explanation": "코델리우스는 '안돼! 내 버섯들 손 대지 마!'라는 대사를 하며, 특수 공격으로 적 한 명을 1대1 그림자 영역으로 끌고 가요.",
        "image": "./assets/characters/q30.png"
      },
      {
        "id": "allstar-q31",
        "category": "7구역 · 은하수 관문",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "라멘 갑옷 씨",
          "포셰트 갑옷 씨",
          "대장 갑옷 씨"
        ],
        "answer": 1,
        "explanation": "포셰트 갑옷 씨는 치이카와 일행을 위해 잠옷이나 포셰트 같은 귀여운 소품을 직접 만들어 주며 친하게 지내요.",
        "image": "./assets/characters/q31.png"
      },
      {
        "id": "allstar-q32",
        "category": "7구역 · 은하수 관문",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "빛나핑",
          "초롱핑",
          "빤짝핑"
        ],
        "answer": 0,
        "explanation": "빛나핑은 5기(슈팅스타) 스타 로열 티니핑 중 하나로, 상냥하고 감성적인 성격을 지닌 '치유의 티니핑'이에요.",
        "image": "./assets/characters/q32.png"
      },
      {
        "id": "allstar-q33",
        "category": "7구역 · 은하수 관문",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "맥스",
          "바이런",
          "그레이"
        ],
        "answer": 2,
        "explanation": "그레이는 대사 없이 효과음만으로 소통하며, 특수 공격으로 포탈을 열어 팀원과 함께 벽을 뚫고 이동할 수 있어요.",
        "image": "./assets/characters/q33.png"
      },
      {
        "id": "allstar-q34",
        "category": "7구역 · 은하수 관문",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "포셰트 갑옷 씨",
          "라멘 갑옷 씨",
          "노동 갑옷 씨"
        ],
        "answer": 1,
        "explanation": "라멘 갑옷 씨는 라멘 가게 '로우'를 운영하며, 시사가 존경해 같은 색 갑옷을 사서 입을 정도로 따르는 갑옷 아저씨예요.",
        "image": "./assets/characters/q34.png"
      },
      {
        "id": "allstar-q35",
        "category": "7구역 · 은하수 관문",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "행운핑",
          "새콤핑",
          "오로라핑"
        ],
        "answer": 0,
        "explanation": "행운핑은 3기(알쏭달쏭)에 등장하며, 로열 티니핑보다 더 강력한 마법의 힘을 지닌 최초의 레전드 티니핑이에요.",
        "image": "./assets/characters/q35.png"
      },
      {
        "id": "allstar-q36",
        "category": "8구역 · 우주 정상",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "세이렌과 인어",
          "갑옷 씨 삼인방",
          "파자마 파티즈"
        ],
        "answer": 2,
        "explanation": "파자마 파티즈는 초록·핑크·흰색·보라색 잠옷을 입고 노래와 춤을 선보이는 4인조로, 치이카와 일행과 무챠 페스 무대에 함께 섰어요.",
        "image": "./assets/characters/q36.png"
      },
      {
        "id": "allstar-q37",
        "category": "8구역 · 우주 정상",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "빛나핑",
          "빤짝핑",
          "초롱핑"
        ],
        "answer": 1,
        "explanation": "빤짝핑은 5기(슈팅스타) 로열 티니핑 중 해맑고 엉뚱한 '밝음의 티니핑'으로, 마법의 솜인형에서 초승달 2개를 소환해요.",
        "image": "./assets/characters/q37.png"
      },
      {
        "id": "allstar-q38",
        "category": "8구역 · 우주 정상",
        "prompt": "그림 속 치이카와 캐릭터의 이름은 무엇인가요?",
        "options": [
          "세이렌",
          "아노코",
          "키메라"
        ],
        "answer": 1,
        "explanation": "아노코는 치이카와 세계관에서 매우 강한 힘을 지닌 거대한 괴물로, 토벌 대상 중에서도 특히 인상적인 캐릭터예요.",
        "image": "./assets/characters/q38.png"
      },
      {
        "id": "allstar-q39",
        "category": "8구역 · 우주 정상",
        "prompt": "그림 속 브롤러의 이름은 무엇인가요?",
        "options": [
          "카제",
          "루미",
          "시리우스"
        ],
        "answer": 2,
        "explanation": "시리우스는 브롤스타즈의 100번째 브롤러로 등장했으며, 원본 브롤러의 특수 능력을 쓰는 그림자 소환수를 다루는 최고 등급 브롤러예요.",
        "image": "./assets/characters/q39.png"
      },
      {
        "id": "allstar-q40",
        "category": "8구역 · 우주 정상",
        "prompt": "그림 속 티니핑의 이름은 무엇인가요?",
        "options": [
          "달콤핑",
          "오로라핑",
          "앙대핑"
        ],
        "answer": 1,
        "explanation": "오로라핑은 5기(슈팅스타)의 레전드 티니핑으로, 하트 문양을 가진 이전 레전드 티니핑들과 달리 왕관 아래에 '별' 문양이 그려져 있어요.",
        "image": "./assets/characters/q40.png"
      }
    ]
  }
];

export const BGM_TRACKS = {
  easy: './assets/audio/bgm-easy.mp3',
  normal: './assets/audio/bgm-normal.mp3',
  hard: './assets/audio/bgm-hard.mp3'
};
export function bgmForCourse(course) {
  if (course?.id === DIFFICULTY_META.hard.id) return BGM_TRACKS.hard;
  if (course?.id === DIFFICULTY_META.easy.id) return BGM_TRACKS.easy;
  return BGM_TRACKS.normal;
}
export function uid() { return globalThis.crypto?.randomUUID?.() ?? `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`; }
export function clone(v) { return JSON.parse(JSON.stringify(v)); }
export function blankQuestion() { return { id: uid(), category: '', prompt: '', options: ['', '', ''], answer: 0, explanation: '', image: '' }; }
export function newCourse() { return { schema: SCHEMA, id: uid(), title: '나의 새 코스', description: '', checkpointEvery: 3, questions: [blankQuestion()] }; }
export function imageURL(v) {
  if (typeof v !== 'string' || !v) return '';
  if (/^\.\/assets\/characters\/[a-zA-Z0-9_-]+\.(png|webp|jpeg|jpg)$/i.test(v)) return v;
  if (/^https:\/\//i.test(v)) {
    try { const u = new URL(v); return !u.username && !u.password ? u.href : ''; } catch { return ''; }
  }
  const match = /^data:image\/(png|webp|jpeg);base64,/i.exec(v);
  if (!match) return '';
  const data = v.slice(match[0].length);
  if (!data || data.length % 4 === 1 || /[^A-Za-z0-9+/=]/.test(data)) return '';
  const pad = data.indexOf('=');
  if (pad >= 0 && (pad < data.length-2 || data.length % 4 || !/^={1,2}$/.test(data.slice(pad)))) return '';
  try {
    const header = atob(data.slice(0, 24));
    const type = match[1].toLowerCase();
    if (type === 'png' && !header.startsWith('\x89PNG\r\n\x1a\n')) return '';
    if (type === 'jpeg' && !header.startsWith('\xff\xd8\xff')) return '';
    if (type === 'webp' && !(header.startsWith('RIFF') && header.slice(8,12)==='WEBP')) return '';
    return v;
  } catch { return ''; }
}
export const MAX_FILE_BYTES = 64 * 1024 * 1024;
export function parseCourseFile(text) {
  let raw;
  const source = text.replace(/^\uFEFF/, '');
  try { raw = JSON.parse(source); }
  catch (e) {
    const position = Number(/position (\d+)/i.exec(e.message)?.[1] ?? source.length);
    const prefix = source.slice(0, position), line = prefix.split('\n').length;
    const start = /"questions"\s*:\s*\[/.exec(prefix);
    let floor = 0, level = 0, inString = false, escape = false, row = 0;
    if (start) for (let i=start.index+start[0].length; i<prefix.length; i++) {
      const char=prefix[i];
      if (inString) { if (escape) escape=false; else if(char==='\\')escape=true; else if(char==='"')inString=false; continue; }
      if(char==='"')inString=true;
      else if(char==='{'){if(!level){floor++;row=i;}level++;}
      else if(char==='}')level--;
    }
    const keys = floor ? [...prefix.slice(row).matchAll(/"(prompt|options|answer|explanation|image|category|id)"\s*:/g)] : [];
    const field = keys.at(-1)?.[1];
    throw new Error((floor ? floor+'층 문제'+(field?' · '+field:'')+' 부근, ' : '')+line+'번째 줄의 JSON 문법을 확인해 주세요.');
  }
  return cleanCourse(raw);
}
export function validateCourse(c) {
  const errors = [];
  if (!c || typeof c !== 'object') return ['코스 파일 형식이 올바르지 않아요.'];
  if (c.schema !== undefined && c.schema !== SCHEMA) errors.push('파일 버전(schema)이 tower-race-course/v1인지 확인해 주세요.');
  if (typeof c.title !== 'string' || !c.title.trim()) errors.push('코스 제목을 입력해 주세요.');
  if (typeof c.title === 'string' && c.title.length > 60) errors.push('코스 제목은 60자까지 입력할 수 있어요.');
  if (!Number.isInteger(c.checkpointEvery) || c.checkpointEvery < 1 || c.checkpointEvery > 9) errors.push('깃발 간격은 1~9층으로 정해 주세요.');
  if (!Array.isArray(c.questions) || c.questions.length < 1 || c.questions.length > MAX_QUESTIONS) errors.push(`문제는 1~${MAX_QUESTIONS}개 넣어 주세요.`);
  for (const [i, q] of (Array.isArray(c.questions) ? c.questions.slice(0, MAX_QUESTIONS + 1) : []).entries()) {
    const pre = `${i + 1}층 문제 · `;
    if (!q || typeof q.prompt !== 'string' || !q.prompt.trim()) errors.push(pre + '질문을 입력해 주세요.');
    if (q?.prompt?.length > 600) errors.push(pre + '질문은 600자까지 입력할 수 있어요.');
    if (!Array.isArray(q?.options) || q.options.length !== 3) errors.push(pre + '보기(options)는 정확히 3개여야 해요.');
    else {
      q.options.forEach((v,j) => { if(typeof v !== 'string' || !v.trim() || v.length>120) errors.push(pre + '보기 '+(j+1)+'을 1~120자로 입력해 주세요.'); });
      if(new Set(q.options.map(v=>typeof v==='string'?v.trim():v)).size!==3) errors.push(pre+'서로 다른 보기 3개를 입력해 주세요.');
    }
    if (!Number.isInteger(q?.answer) || q.answer < 0 || q.answer > 2) errors.push(pre + '정답(answer)은 0, 1, 2 중 하나예요.');
    if (q?.image != null && q.image!=='' && !imageURL(q.image)) errors.push(pre + '이미지(image)의 HTTPS 주소 또는 PNG·WebP·JPEG base64 데이터와 형식을 확인해 주세요.');
    if (q?.explanation && (typeof q.explanation !== 'string' || q.explanation.length > 1000)) errors.push(pre + '해설은 1,000자까지 입력할 수 있어요.');
    if (q?.category && (typeof q.category !== 'string' || q.category.length > 40)) errors.push(pre + '구역 이름은 40자까지 입력할 수 있어요.');
  }
  if (c.description && (typeof c.description !== 'string' || c.description.length > 200)) errors.push('코스 소개는 200자까지 입력할 수 있어요.');
  return errors;
}
export function cleanCourse(c) {
  const errors = validateCourse(c); if (errors.length) throw new Error(errors[0]);
  return { schema: SCHEMA, id: typeof c.id === 'string' ? c.id.slice(0, 100) : uid(), title: c.title.trim(), description: (c.description || '').trim(), checkpointEvery: c.checkpointEvery,
    questions: c.questions.map(q => ({id: typeof q.id === 'string' ? q.id.slice(0, 100) : uid(), category: (q.category || '').trim(), prompt: q.prompt.trim(), options: q.options.map(s => s.trim()), answer: q.answer, explanation: (q.explanation || '').trim(), image: imageURL(q.image)})) };
}
export function courseKey(c, mode, ruleset = 'ability-tower-v8') {
  const content = JSON.stringify([c.title, c.questions.map(q => [q.prompt, q.options, q.answer]), c.checkpointEvery, mode, ruleset]);
  let hash = 2166136261;
  for (let i=0; i<content.length; i++) hash = Math.imul(hash ^ content.charCodeAt(i), 16777619);
  return `tower-record-${(hash >>> 0).toString(36)}`;
}
function b64(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''); }
function unb64(s) { if (!/^[\w-]+$/.test(s)) throw new Error('공유 링크 형식이 올바르지 않아요.'); return Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), v => v.charCodeAt(0)); }
async function transform(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
export async function encodeCourse(course) {
  const bytes = new TextEncoder().encode(JSON.stringify(cleanCourse(course)));
  if (bytes.length>MAX_FILE_BYTES) throw new Error('이미지가 큰 코스는 파일 저장으로 전달해 주세요.');
  const packed=typeof CompressionStream!=='undefined'?await transform(bytes,new CompressionStream('deflate')):bytes;
  if (Math.ceil(packed.length*4/3)+2>100000) throw new Error('이미지가 포함되어 공유 링크가 너무 길어요. 파일 저장으로 코스를 전달해 주세요.');
  return (packed===bytes?'j.':'z.')+b64(packed);
}
export async function decodeCourse(code) {
  if (typeof code !== 'string' || code.length > 100000) throw new Error('공유 링크가 너무 길거나 올바르지 않아요.');
  const [kind, body, extra] = code.split('.'); if (!['j', 'z'].includes(kind) || !body || extra) throw new Error('공유 링크 형식이 올바르지 않아요.');
  let bytes = unb64(body);
  if (kind === 'z') {
    if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저에서는 압축된 링크를 열 수 없어요. 코스 파일을 불러와 주세요.');
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    const chunks = []; let size = 0;
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > MAX_FILE_BYTES) { await reader.cancel(); throw new Error('코스 데이터가 너무 커요.'); } chunks.push(value); }
    bytes = new Uint8Array(size); let off = 0; for (const chunk of chunks) { bytes.set(chunk, off); off += chunk.length; }
  }
  if (bytes.length > MAX_FILE_BYTES) throw new Error('코스 데이터가 너무 커요.');
  return cleanCourse(JSON.parse(new TextDecoder().decode(bytes)));
}
export function formatTime(s) { s = Math.floor(Math.max(0, s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
