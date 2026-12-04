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
const HARD_LOW = [
  {
    id: 'allstar-q21', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 티니핑의 이름은 무엇인가요?',
    options: ['나나핑', '솔찌핑', '꾸래핑'], answer: 2,
    explanation: '꾸래핑은 3기(알쏭달쏭) 열쇠 로열 티니핑 중 하나로, 늘 웃는 얼굴로 양보를 잘하고 평화를 좋아해요.',
    image: './assets/characters/q21.png'
  },
  {
    id: 'allstar-q22', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 브롤러의 이름은 무엇인가요?',
    options: ['엘 프리모', '로사', '불'], answer: 1,
    explanation: '로사는 원거리 공격은 없지만 덤불(부쉬)을 잘 활용하고 특수 공격 보호막으로 근접전에서 버티는 힘이 강한 탱커예요.',
    image: './assets/characters/q22.png'
  },
  {
    id: 'allstar-q23', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 치이카와 캐릭터의 이름은 무엇인가요?',
    options: ['시사', '카니', '하치와레'], answer: 0,
    explanation: '시사는 라멘 가게 "로우"에서 일하며 라멘 갑옷 씨를 스승님으로 따르고, 오키나와 음식과 문화에 밝은 캐릭터예요.',
    image: './assets/characters/q23.png'
  },
  {
    id: 'allstar-q24', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 티니핑의 이름은 무엇인가요?',
    options: ['포실핑', '말랑핑', '샤샤핑'], answer: 2,
    explanation: '샤샤핑은 4기(새콤달콤) 디저트 로열 티니핑 중 하나로, 언제 어디서나 밝고 긍정적인 "긍정의 티니핑"이에요.',
    image: './assets/characters/q24.png'
  },
  {
    id: 'allstar-q25', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 브롤러의 이름은 무엇인가요?',
    options: ['게일', '루', '앰버'], answer: 1,
    explanation: '루는 특수 공격으로 적들이 미끄러져 방향을 바꾸기 어렵게 만드는 빙판 지역을 까는 컨트롤러 브롤러예요.',
    image: './assets/characters/q25.png'
  },
  {
    id: 'allstar-q29', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 티니핑의 이름은 무엇인가요?',
    options: ['포실핑', '샤샤핑', '말랑핑'], answer: 0,
    explanation: '포실핑은 4기(새콤달콤) 디저트 로열 티니핑 중 하나로, 다정하고 상냥한 성격을 지닌 "순수의 티니핑"이에요.',
    image: './assets/characters/q29.png'
  },
  {
    id: 'hard-low-01', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 티니핑 "하츄핑"이 상징하는 마음은 무엇인가요?',
    options: ['사랑', '용기', '질서'], answer: 0,
    explanation: '하츄핑은 "사랑의 티니핑"으로, 로미 공주와 함께 전 시즌에 걸쳐 활약해요.',
    image: './assets/characters/q01.png'
  },
  {
    id: 'hard-low-02', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 치이카와가 토벌할 때 들고 다니는 무기 "사스마타"의 색깔은 무엇인가요?',
    options: ['파란색', '분홍색', '노란색'], answer: 1,
    explanation: '치이카와는 분홍색 사스마타를, 하치와레는 파란색 사스마타를 주로 사용해요.',
    image: './assets/characters/q02.png'
  },
  {
    id: 'hard-low-03', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 노란 토끼 "우사기"가 자주 내는 소리는 무엇인가요?',
    options: ['야하·우라', '바롬·바롬', '메롱·메롱'], answer: 0,
    explanation: '우사기는 "우라!", "야하!" 같은 기합 소리를 지르며 거침없이 행동해요.',
    image: './assets/characters/q05.png'
  },
  {
    id: 'hard-low-04', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 전설 브롤러 "레온"이 특수 공격을 쓰면 어떤 능력이 발동하나요?',
    options: ['얼음 벽 생성', '거대 곰 소환', '일정 시간 투명 은신'], answer: 2,
    explanation: '레온은 특수 공격을 사용하면 일정 시간 동안 모습이 투명해져 몰래 적에게 다가갈 수 있어요.',
    image: './assets/characters/q03.png'
  },
  {
    id: 'hard-low-05', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 선인장 모습의 전설 브롤러 이름은 무엇인가요?',
    options: ['크로우', '스파이크', '샌디'], answer: 1,
    explanation: '스파이크는 터질 때 가시가 사방으로 퍼지는 선인장 수류탄을 던지는 브롤러예요.',
    image: './assets/characters/q06.png'
  },
  {
    id: 'hard-low-06', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 발명가 브롤러 "제시"가 설치하는 자동 공격 터렛의 이름은?',
    options: ['스크래피', '짐꾼', '브루스'], answer: 0,
    explanation: '제시는 특수 공격으로 귀여운 강아지 모양 터렛 "스크래피"를 설치해 적을 공격해요.',
    image: './assets/characters/q10.png'
  },
  {
    id: 'hard-low-07', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 파란 귀 "하치와레"가 살고 있는 집은 어디인가요?',
    options: ['초콜릿 성', '동굴 집', '구름 위 텐트'], answer: 1,
    explanation: '하치와레는 소박한 동굴 집에서 살지만 언제나 긍정적이고 다정하게 친구들을 챙겨요.',
    image: './assets/characters/q07.png'
  },
  {
    id: 'hard-low-08', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 1기 로열 티니핑 "바로핑"의 말버릇은 무엇인가요?',
    options: ['츄~', '차차!', '바롬!'], answer: 2,
    explanation: '"올바름의 티니핑"인 바로핑은 말끝마다 "바롬!"을 붙이는 것이 특징이에요.',
    image: './assets/characters/q04.png'
  },
  {
    id: 'hard-low-09', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 마인크래프트 "크리퍼"가 보면 무서워서 도망가는 동물은?',
    options: ['고양이', '양', '돼지'], answer: 0,
    explanation: '크리퍼는 고양이와 오셀롯을 무서워해서 가까이 가지 못하고 도망가요.',
    image: './assets/gimmicks/crumble_creeper.png'
  },
  {
    id: 'hard-low-10', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 전기 포켓몬 "피카츄"에게 천둥의돌을 쓰면 무엇으로 진화하나요?',
    options: ['이브이', '라이츄', '잠만보'], answer: 1,
    explanation: '피카츄는 천둥의돌을 사용하면 더 크고 강한 전기 포켓몬 "라이츄"로 진화해요.',
    image: './assets/gimmicks/speed_pikachu.png'
  },
  {
    id: 'hard-low-11', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 고양이 로봇 "도라에몽"이 세상에서 가장 좋아하는 간식은 무엇인가요?',
    options: ['팥빵(도라야키)', '감자튀김', '초코케이크'], answer: 0,
    explanation: '도라에몽은 팥소가 가득한 단팥빵 "도라야키"를 보면 눈이 번쩍 뜨일 만큼 좋아해요.',
    image: './assets/gimmicks/portal_doraemon.png'
  },
  {
    id: 'hard-low-12', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 "짱구"네 가족이 키우는 솜사탕 같은 하얀 강아지 이름은?',
    options: ['흰둥이', '바둑이', '별이'], answer: 0,
    explanation: '흰둥이는 짱구보다 더 눈치가 빠르고 똑똑할 때도 많은 충성스러운 반려견이에요.',
    image: './assets/gimmicks/ram_shinchan.png'
  },
  {
    id: 'hard-low-13', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 분홍색 히어로 "커비"가 적과 싸울 때 주로 쓰는 대표 능력은?',
    options: ['땅 밑으로 잠수하기', '빨아들여 능력 복사하기', '시간 멈추기'], answer: 1,
    explanation: '커비는 적이나 물건을 크게 빨아들인 뒤 삼켜서 그 능력을 그대로 "카피"할 수 있어요.',
    image: './assets/gimmicks/wind_kirby.png'
  },
  {
    id: 'hard-low-14', tier: '하', category: '하 난이도 · 캐릭터 기초',
    prompt: '그림 속 도라에몽 비밀도구의 이름은 무엇인가요?',
    options: ['비밀의 창문', '어디로든 문', '무지개 문'], answer: 1,
    explanation: '이 게임의 초록 출구 발판에서도 볼 수 있는 "어디로든 문"은 가고 싶은 곳을 말하면 바로 이어 줘요.',
    image: './assets/gimmicks/portal_anywhere_door.png'
  }
];

const HARD_MID = [
  {
    id: 'allstar-q26', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 치이카와 캐릭터의 이름은 무엇인가요?',
    options: ['카니(헌책방)', '시사', '치이카와'], answer: 0,
    explanation: '카니(헌책방)는 "古本(헌책)" 표지판을 걸고 제초 검정 교재·만화책·레시피집 등을 팔며 모몽가와 자주 어울려요.',
    image: './assets/characters/q26.png'
  },
  {
    id: 'allstar-q27', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 티니핑의 이름은 무엇인가요?',
    options: ['솔찌핑', '꾸래핑', '나나핑'], answer: 2,
    explanation: '나나핑은 3기(알쏭달쏭) 로열 티니핑 중 하나로, 열정과 자신감이 넘치지만 체력이 부족해 가끔 허당 같은 모습을 보여요.',
    image: './assets/characters/q27.png'
  },
  {
    id: 'allstar-q28', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 브롤러의 이름은 무엇인가요?',
    options: ['페니', '미스터 P', '니타'], answer: 1,
    explanation: '미스터 P는 벽을 넘어 튕기는 여행 가방을 던지고, 특수 공격으로 "짐꾼"을 소환하는 포탑을 설치해요.',
    image: './assets/characters/q28.png'
  },
  {
    id: 'allstar-q30', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 브롤러의 이름은 무엇인가요?',
    options: ['릴리', '오티스', '코델리우스'], answer: 2,
    explanation: '코델리우스는 "안돼! 내 버섯들 손 대지 마!"라는 대사를 하며, 특수 공격으로 적 한 명을 1대1 그림자 영역으로 끌고 가요.',
    image: './assets/characters/q30.png'
  },
  {
    id: 'allstar-q31', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 치이카와 캐릭터의 이름은 무엇인가요?',
    options: ['라멘 갑옷 씨', '포셰트 갑옷 씨', '대장 갑옷 씨'], answer: 1,
    explanation: '포셰트 갑옷 씨는 치이카와 일행을 위해 잠옷이나 포셰트 같은 귀여운 소품을 직접 만들어 주며 친하게 지내요.',
    image: './assets/characters/q31.png'
  },
  {
    id: 'allstar-q32', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 티니핑의 이름은 무엇인가요?',
    options: ['빛나핑', '샤샤핑', '행운핑'], answer: 0,
    explanation: '빛나핑은 5기(슈팅스타) 스타 로열 티니핑 중 하나로, 상냥하고 감성적인 성격을 지닌 "치유의 티니핑"이에요.',
    image: './assets/characters/q32.png'
  },
  {
    id: 'allstar-q34', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 치이카와 캐릭터의 이름은 무엇인가요?',
    options: ['포셰트 갑옷 씨', '라멘 갑옷 씨', '노동 갑옷 씨'], answer: 1,
    explanation: '라멘 갑옷 씨는 라멘 가게 "로우"를 운영하며, 시사가 존경해 같은 색 갑옷을 사서 입을 정도로 따르는 갑옷 아저씨예요.',
    image: './assets/characters/q34.png'
  },
  {
    id: 'hard-mid-01', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 브롤러 "에드거"가 가진 특수 공격의 가장 큰 특징은 무엇인가요?',
    options: ['시간이 지나면 자동 충전 후 벽 너머 도약', '적의 탄환을 반사하는 방패 소환', '지도 반대편으로 즉시 순간이동'], answer: 0,
    explanation: '에드거는 가만히 있어도 특수 공격 게이지가 자동으로 차올라, 벽을 뛰어넘어 근접 기습을 할 수 있어요.',
    image: './assets/characters/q08.png'
  },
  {
    id: 'hard-mid-02', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 까마귀 어쌔신 "크로우"의 단검 공격에 맞은 적에게 생기는 효과는?',
    options: ['이동 속도 2배 증가', '독으로 인한 지속 피해', '공격력 2배 상승'], answer: 1,
    explanation: '크로우는 독이 묻은 단검을 부채꼴로 던져 적이 숨더라도 독 피해를 계속 입게 만들어요.',
    image: './assets/characters/q13.png'
  },
  {
    id: 'hard-mid-03', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 로봇 브롤러 "리코"가 발사하는 탄환이 벽에 부딪히면 어떻게 되나요?',
    options: ['벽에 튕겨 사거리가 늘어난 채 날아감', '그 자리에서 바로 폭발함', '벽을 뚫고 그대로 직진함'], answer: 0,
    explanation: '리코의 탄환은 벽에 맞으면 튕겨 나가 좁은 골목이나 벽 뒤의 적을 맞힐 때 매우 강해요.',
    image: './assets/characters/q16.png'
  },
  {
    id: 'hard-mid-04', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 브롤러 "모티스"는 일반 공격 버튼을 누르면 어떻게 움직이나요?',
    options: ['뒤로 덤블링하며 물러남', '앞으로 짧게 돌진하며 공격함', '제자리에서 공중으로 점프함'], answer: 1,
    explanation: '모티스는 일반 공격 자체가 앞으로 빠르게 대시하는 동작이라 기동력이 매우 좋아요.',
    image: './assets/characters/q18.png'
  },
  {
    id: 'hard-mid-05', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 투척 브롤러 "틱"이 특수 공격을 쓰면 무엇이 날아가서 폭발하나요?',
    options: ['거대한 지뢰 10개', '화염 방사 불꽃', '분리된 자신의 머리'], answer: 2,
    explanation: '틱은 자신의 머리를 떼어내 적을 향해 빠르게 돌진시켜 크게 폭발시키는 특수 공격을 써요.',
    image: './assets/characters/q20.png'
  },
  {
    id: 'hard-mid-06', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 1기 로열 티니핑 "차차핑"의 상징은 무엇인가요?',
    options: ['희망의 티니핑', '비밀의 티니핑', '눈물의 티니핑'], answer: 0,
    explanation: '차차핑은 온화하고 긍정적인 성격을 가진 "희망의 티니핑"이에요.',
    image: './assets/characters/q12.png'
  },
  {
    id: 'hard-mid-07', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 1기 로열 티니핑 "아자핑"의 상징은 무엇인가요?',
    options: ['평화의 티니핑', '용기의 티니핑', '꿈의 티니핑'], answer: 1,
    explanation: '아자핑은 열정적이고 씩씩한 성격의 "용기의 티니핑"이에요.',
    image: './assets/characters/q09.png'
  },
  {
    id: 'hard-mid-08', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 1기 로열 티니핑 "라라핑"은 어떤 티니핑인가요?',
    options: ['수줍음의 티니핑', '정직의 티니핑', '즐거움의 티니핑'], answer: 2,
    explanation: '라라핑은 로미와 "프린세스 멜로디"로 변신하는 "즐거움의 티니핑"이에요.',
    image: './assets/characters/q14.png'
  },
  {
    id: 'hard-mid-09', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 해달 "랏코"의 치이카와 세계관 내 토벌 실력은?',
    options: ['토벌 랭킹 1위 강자', '빵집 배달부', '마법 학교 초보자'], answer: 0,
    explanation: '랏코는 망토와 롱소드를 지닌 토벌 랭킹 1위 실력자로, 치이카와와 하치와레의 동경의 대상이에요.',
    image: './assets/characters/q15.png'
  },
  {
    id: 'hard-mid-10', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 "시사"가 라멘 갑옷 씨를 도와 열심히 일하는 라멘 가게 이름은?',
    options: ['무챠', '로우', '요로이'], answer: 1,
    explanation: '시사는 어려운 아르바이트 자격증까지 따서 라멘 가게 "로우"에서 멋지게 일하고 있어요.',
    image: './assets/characters/q23.png'
  },
  {
    id: 'hard-mid-11', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 "쿠리만쥬"가 다른 친구들과 달리 태연하게 들어간 곳은?',
    options: ['차가운 얼음물 냉탕', '무서운 롤러코스터', '높은 번지점프대'], answer: 0,
    explanation: '쿠리만쥬는 다른 캐릭터들이 너무 차가워서 못 버티는 냉탕에도 느긋하게 들어가 쉬는 어른스러운 캐릭터예요.',
    image: './assets/characters/q19.png'
  },
  {
    id: 'hard-mid-12', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 "피카츄"가 되기 바로 전 단계의 아기 포켓몬 이름은?',
    options: ['파치리스', '데덴네', '피츄'], answer: 2,
    explanation: '피츄가 트레이너와 친밀도가 높아져 진화하면 피카츄가 되고, 천둥의돌을 쓰면 라이츄가 돼요.',
    image: './assets/gimmicks/speed_pikachu.png'
  },
  {
    id: 'hard-mid-13', tier: '중', category: '중 난이도 · 실력 도전',
    prompt: '그림 속 2기 로열 티니핑 "조아핑"이 특히 좋아하는 일은 무엇인가요?',
    options: ['동물 빗질하기와 돌보기', '기계 조립하기', '얼음 조각하기'], answer: 0,
    explanation: '조아핑은 2기(반짝반짝) 로열 티니핑 중 하나로, 동물들을 다정하게 보살피는 일을 아주 좋아해요.',
    image: './assets/characters/q17.png'
  }
];

const HARD_HIGH = [
  {
    id: 'allstar-q33', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 브롤러의 이름은 무엇인가요?',
    options: ['맥스', '바이런', '그레이'], answer: 2,
    explanation: '그레이는 대사 없이 효과음만으로 소통하며, 특수 공격으로 포탈을 열어 팀원과 함께 벽을 뚫고 이동할 수 있어요.',
    image: './assets/characters/q33.png'
  },
  {
    id: 'allstar-q35', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 티니핑의 이름은 무엇인가요?',
    options: ['행운핑', '새콤핑', '오로라핑'], answer: 0,
    explanation: '행운핑은 3기(알쏭달쏭)에 등장하며, 로열 티니핑보다 더 강력한 마법의 힘을 지닌 최초의 레전드 티니핑이에요.',
    image: './assets/characters/q35.png'
  },
  {
    id: 'allstar-q36', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 치이카와 캐릭터의 이름은 무엇인가요?',
    options: ['세이렌과 인어', '갑옷 씨 삼인방', '파자마 파티즈'], answer: 2,
    explanation: '파자마 파티즈는 초록·핑크·흰색·보라색 잠옷을 입고 노래와 춤을 선보이는 4인조로, 치이카와 일행과 무챠 페스 무대에 함께 섰어요.',
    image: './assets/characters/q36.png'
  },
  {
    id: 'allstar-q38', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 치이카와 캐릭터의 이름은 무엇인가요?',
    options: ['세이렌', '아노코', '키메라'], answer: 1,
    explanation: '아노코는 치이카와 세계관에서 매우 강한 힘을 지닌 거대한 괴물로, 토벌 대상 중에서도 특히 인상적인 캐릭터예요.',
    image: './assets/characters/q38.png'
  },
  {
    id: 'allstar-q39', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 브롤러의 이름은 무엇인가요?',
    options: ['카제', '루미', '시리우스'], answer: 2,
    explanation: '시리우스는 브롤스타즈의 100번째 브롤러로 등장했으며, 원본 브롤러의 특수 능력을 쓰는 그림자 소환수를 다루는 최고 등급 브롤러예요.',
    image: './assets/characters/q39.png'
  },
  {
    id: 'allstar-q40', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 티니핑의 이름은 무엇인가요?',
    options: ['달콤핑', '오로라핑', '앙대핑'], answer: 1,
    explanation: '오로라핑은 5기(슈팅스타)의 레전드 티니핑으로, 하트 문양을 가진 이전 레전드 티니핑들과 달리 왕관 아래에 "별" 문양이 그려져 있어요.',
    image: './assets/characters/q40.png'
  },
  {
    id: 'hard-high-01', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 최초의 레전드 티니핑 "행운핑"이 처음 등장한 시즌은 몇 기인가요?',
    options: ['1기 (캐치! 티니핑)', '3기 (알쏭달쏭 캐치! 티니핑)', '5기 (슈팅스타 캐치! 티니핑)'], answer: 1,
    explanation: '행운핑은 3기(알쏭달쏭 캐치! 티니핑)에 등장한 첫 번째 레전드 티니핑이에요.',
    image: './assets/characters/q35.png'
  },
  {
    id: 'hard-high-02', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 5기 레전드 티니핑 "오로라핑"의 왕관 아래에 그려진 특별한 문양은 무엇인가요?',
    options: ['별 문양', '하트 문양', '클로버 문양'], answer: 0,
    explanation: '기존 레전드 티니핑들의 하트 문양과 달리 5기 오로라핑은 별 문양을 가지고 있어요.',
    image: './assets/characters/q40.png'
  },
  {
    id: 'hard-high-03', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 브롤스타즈의 100번째 브롤러 "시리우스"가 전투에서 다루는 것은?',
    options: ['얼음 장판', '독 구름', '그림자 소환수'], answer: 2,
    explanation: '시리우스는 브롤스타즈 100번째 브롤러로, 그림자 소환수를 불러내어 싸워요.',
    image: './assets/characters/q39.png'
  },
  {
    id: 'hard-high-04', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 버섯 브롤러 "코델리우스"가 특수 공격을 맞혔을 때 벌어지는 현상은?',
    options: ['적 1명을 1대1 그림자 영역으로 끌고 감', '맵 전체에 독버섯 비를 내림', '모든 벽을 부수고 돌진함'], answer: 0,
    explanation: '코델리우스는 적 한 명을 "그림자 영역"으로 데려가 다른 적의 방해 없이 1대1 대결을 벌여요.',
    image: './assets/characters/q30.png'
  },
  {
    id: 'hard-high-05', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 마임 브롤러 "그레이"가 특수 공격으로 바닥에 설치하는 이동 수단은 무엇인가요?',
    options: ['점프 패드', '순간 이동 포탈 2개', '얼음 레일'], answer: 1,
    explanation: '그레이는 두 지점을 잇는 포탈을 열어 자신은 물론 팀원도 벽을 넘어 이동할 수 있게 해 줘요.',
    image: './assets/characters/q33.png'
  },
  {
    id: 'hard-high-06', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 "미스터 P"가 특수 공격 포탑에서 계속 소환하는 로봇 유닛은?',
    options: ['로봇 쥐', '미니 짐꾼', '황금 가방'], answer: 1,
    explanation: '미스터 P의 포탑에서는 귀여운 로봇 "짐꾼"이 계속 소환되어 적의 총알을 빼거나 압박해요.',
    image: './assets/characters/q28.png'
  },
  {
    id: 'hard-high-07', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 아이스크림 브롤러 "루"의 특수 공격 영역 위에 올라간 적은 어떤 방해를 받나요?',
    options: ['빙판 위에서 미끄러져 방향 전환이 어려움', '공격이 3초 동안 완전히 봉인됨', '이동 속도가 2배 빨라짐'], answer: 0,
    explanation: '루의 특수 공격은 바닥에 시럽 빙판을 깔아 적이 원하는 방향으로 움직이기 힘들게 만들어요.',
    image: './assets/characters/q25.png'
  },
  {
    id: 'hard-high-08', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 치이카와 아이돌 팀 "파자마 파티즈"는 원래 몇 인조 그룹인가요?',
    options: ['2인조', '3인조', '4인조'], answer: 2,
    explanation: '초록·핑크·흰색·보라색 잠옷을 입은 4인조가 함께 "파자마 파티즈"를 결성해 공연했어요.',
    image: './assets/characters/q36.png'
  },
  {
    id: 'hard-high-09', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 게 캐릭터 "카니"가 가게 표지판에 걸어 둔 한자 "古本"의 뜻은 무엇인가요?',
    options: ['헌책(중고 서적)', '신선한 과일', '따뜻한 라멘'], answer: 0,
    explanation: '카니는 숲속에서 헌책(古本)을 파는 헌책방 주인이라 "고본(후루혼)" 가게로도 불려요.',
    image: './assets/characters/q26.png'
  },
  {
    id: 'hard-high-10', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 "포셰트 갑옷 씨"가 직접 손으로 만들어 친구들에게 선물하는 것으로 유명한 물건은?',
    options: ['잠옷과 작은 가방(포셰트)', '나무 칼과 투구', '별사탕과 케이크'], answer: 0,
    explanation: '포셰트 갑옷 씨는 바느질 솜씨가 뛰어나 귀여운 잠옷이나 파우치·포셰트를 직접 만들어 주곤 해요.',
    image: './assets/characters/q31.png'
  },
  {
    id: 'hard-high-11', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 마인크래프트 "크리퍼"가 번개에 맞으면 무엇으로 변하나요?',
    options: ['황금 크리퍼', '충전된 크리퍼', '얼음 크리퍼'], answer: 1,
    explanation: '크리퍼는 번개를 맞으면 파란 아우라가 감도는 "충전된 크리퍼"가 되어 폭발 위력이 훨씬 강해져요.',
    image: './assets/gimmicks/crumble_creeper.png'
  },
  {
    id: 'hard-high-12', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 도라에몽이 22세기 공장에서 처음 만들어졌을 때 원래 가지고 있던 몸 색깔은?',
    options: ['하얀색', '초록색', '노란색'], answer: 2,
    explanation: '원래 도라에몽은 맑은 노란색 로봇이었는데, 눈물을 너무 많이 흘려 페인트가 벗겨지면서 지금의 파란색이 되었어요.',
    image: './assets/gimmicks/portal_doraemon.png'
  },
  {
    id: 'hard-high-13', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 전기 타입 포켓몬 "피카츄"의 전기 공격이 전혀 통하지 않는 타입은?',
    options: ['땅 타입', '물 타입', '비행 타입'], answer: 0,
    explanation: '포켓몬스터 배틀 상성에서 전기 타입 기술은 땅 타입 포켓몬에게 효과가 전혀 없어요(0배).',
    image: './assets/gimmicks/speed_pikachu.png'
  },
  {
    id: 'hard-high-14', tier: '상', category: '상 난이도 · 마스터 정상',
    prompt: '그림 속 빙글빙글 도는 밈 고양이 캐릭터의 이름은 무엇인가요?',
    options: ['팝캣', '맥스웰 고양이', '냥캣'], answer: 1,
    explanation: '이 게임의 회전 발판 위에서도 볼 수 있는 "맥스웰 고양이(Maxwell Cat)"는 턱시도 고양이 밈 캐릭터예요.',
    image: './assets/gimmicks/rotor_maxwell.png'
  }
];

export const HARD_QUESTION_BANK = [...HARD_LOW, ...HARD_MID, ...HARD_HIGH];

function pickShuffled(items, count, rng) {
  const arr = items.map(q => ({
    id: q.id,
    category: q.category,
    prompt: q.prompt,
    options: [...q.options],
    answer: q.answer,
    explanation: q.explanation,
    image: q.image
  }));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, count);
}

export function buildHardQuestions(rng = Math.random) {
  return [
    ...pickShuffled(HARD_LOW, 4, rng),
    ...pickShuffled(HARD_MID, 7, rng),
    ...pickShuffled(HARD_HIGH, 9, rng)
  ];
}

const BUILT_IN_EASY_COURSE = {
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
  };

const BUILT_IN_NORMAL_COURSE = {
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
  };

export const BUILT_IN_COURSES = [
  BUILT_IN_EASY_COURSE,
  BUILT_IN_NORMAL_COURSE,
  {
    schema: SCHEMA,
    id: 'allstar-hard-20',
    title: '올스타 캐릭터 타워 · 하드 (20층)',
    description: '상·중·하 60문제 은행에서 매번 20문제가 랜덤 출제돼요.',
    checkpointEvery: 4,
    questions: [
      ...HARD_LOW.slice(0, 4),
      ...HARD_MID.slice(0, 7),
      ...HARD_HIGH.slice(0, 9)
    ].map(({id, category, prompt, options, answer, explanation, image}) => ({
      id, category, prompt, options: [...options], answer, explanation, image
    }))
  }
];

export function prepareCourseForRun(course, rng = Math.random) {
  if (course?.id === DIFFICULTY_META.hard.id) {
    return cleanCourse({...course, questions: buildHardQuestions(rng)});
  }
  return cleanCourse(course);
}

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
  if (/^\.\/assets\/(characters|gimmicks)\/[a-zA-Z0-9_-]+\.(png|webp|jpeg|jpg)$/i.test(v)) return v;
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
  const payload = c?.id === DIFFICULTY_META.hard.id && ruleset === 'ability-tower-v8'
    ? ['hard-bank-v1', c.id, c.title, c.checkpointEvery, mode, ruleset]
    : [c.title, c.questions.map(q => [q.prompt, q.options, q.answer]), c.checkpointEvery, mode, ruleset];
  const content = JSON.stringify(payload);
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
