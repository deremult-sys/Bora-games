const DIR = 'Chin/';

const imgEl = document.getElementById('scene-img');
const videoEl = document.getElementById('scene-video');
const curtainEl = document.getElementById('fade-curtain');
const hotspotsEl = document.getElementById('hotspots-layer');
const spaceEndingEl = document.getElementById('space-ending');
const spaceTitleEl = document.getElementById('space-title');
const replayBtn = document.getElementById('replay-btn');
const stampEl = document.getElementById('stamp-overlay');
const foodHudEl = document.getElementById('food-hud');
const roundLabelEl = document.getElementById('round-label');
const moodLabelEl = document.getElementById('mood-label');
const progressFillEl = document.getElementById('progress-fill');
const collectionBadgeEl = document.getElementById('collection-badge');
const skipBtn = document.getElementById('skip-video-btn');
const bgMusic = document.getElementById('bg-music');
const audioBtn = document.getElementById('audio-btn');
const introOverlay = document.getElementById('intro-overlay');
const startGameBtn = document.getElementById('start-game-btn');

let musicEnabled = true;
let foodRound = 1;
let foodMood = 50;
let usedFoodsInRun = new Set();
let allTriedFoods = new Set(JSON.parse(localStorage.getItem('vozmukh_tried_foods') || '[]'));

// 8 блюд со светящимися точками на столе (5.JPG)
const FOODS = [
  { id: 'eat',  label: 'Чёрная икра',         video: 'eat.MP4',  delta: +35, x: 24, y: 66 },
  { id: 'eat7', label: 'Красная икра',        video: 'eat7.MP4', delta: +30, x: 76, y: 66, left: true },
  { id: 'eat8', label: 'Запечённый осётр',    video: 'eat8.MP4', delta: +40, x: 22, y: 75 },
  { id: 'eat6', label: 'Огурчик с картошкой', video: 'eat6.MP4', delta: +25, x: 78, y: 75, left: true },
  { id: 'eat2', label: 'Кислый лимон',        video: 'eat2.MP4', delta: -30, x: 24, y: 84 },
  { id: 'eat3', label: 'Сухой Доширак',       video: 'eat3.MP4', delta: -35, x: 76, y: 84, left: true },
  { id: 'eat4', label: 'Пустая пшёнка',       video: 'eat4.MP4', delta: -25, x: 24, y: 92 },
  { id: 'eat5', label: 'Столовская котлета',  video: 'eat5.MP4', delta: -25, x: 76, y: 92, left: true }
];

// Дерево сцен со светящимися точками
const SCENES = {
  door: {
    img: '6.JPG',
    preload: ['4.MP4', '1.MP4', '2.MP4', '3.MP4'],
    hotspots: [
      { label: 'Постучать', x: 52, y: 38, video: '1.MP4', next: 'after_knock' },
      { label: 'Открыть',   x: 24, y: 55, video: '2.MP4', next: 'after_open' },
      { label: 'С ноги!',   x: 46, y: 74, video: '3.MP4', next: 'after_kick' },
      { label: 'Позвонить', x: 78, y: 86, left: true, video: '4.MP4', next: 'after_phone' }
    ]
  },

  // После 4.MP4 (Телефон) -> Фото 4.JPG (довольный)
  after_phone: {
    img: '4.JPG',
    preload: ['book.MP4', 'eat.MP4', 'eat6.MP4'],
    hotspots: [
      { label: 'Накрыть стол',  x: 34, y: 74, action: () => startFoodMode(60) },
      { label: 'Подать бумагу', x: 74, y: 82, left: true, video: 'book.MP4', next: 'back_to_door' }
    ]
  },

  // После 1.MP4 (Стук) -> Фото 2.JPG (злой)
  after_knock: {
    img: '2.JPG',
    preload: ['low.MP4', 'book.MP4'],
    hotspots: [
      { label: 'По закону',  x: 36, y: 68, video: 'low.MP4',  next: 'back_to_door' },
      { label: 'По бумагам', x: 76, y: 78, left: true, video: 'book.MP4', next: 'back_to_door' }
    ]
  },

  // После 2.MP4 (Открыть) -> Фото 1.JPG (спокойный)
  after_open: {
    img: '1.JPG',
    preload: ['yes.MP4', 'book.MP4'],
    hotspots: [
      { label: '«Ну, если вы...»', x: 35, y: 66, video: 'yes.MP4',  next: 'end_resolve' },
      { label: 'По бумагам',        x: 75, y: 80, left: true, video: 'book.MP4', next: 'back_to_door' }
    ]
  },

  // После 3.MP4 (С ноги) -> Фото 3.JPG (испуганный)
  after_kick: {
    img: '3.JPG',
    preload: ['yes.MP4', 'fight.MP4', 'eat.MP4'],
    hotspots: [
      { label: 'В морду!',          x: 50, y: 42, action: () => triggerFightEnding() },
      { label: '«Ну, если вы...»', x: 32, y: 65, video: 'yes.MP4', next: 'end_resolve' },
      { label: 'Успокоить едой',    x: 68, y: 80, left: true, action: () => startFoodMode(55) }
    ]
  },

  // После «Законы» и «Бюрократия» -> возврат к двери
  back_to_door: {
    img: '2.JPG',
    preload: ['6.JPG'],
    hotspots: [
      { label: 'Вернуться к двери', x: 50, y: 78, action: () => goToScene('door', true) }
    ]
  },

  // Финал 1: РЕШИЛ [ V ] -> Фото 4.JPG (довольный) -> вылет fin.mp4
  end_resolve: {
    img: '4.JPG',
    stamp: { text: 'РЕШИЛ [ V ]', type: 'resolve' },
    preload: ['fin.mp4'],
    hotspots: [
      { label: 'Выйти из кабинета', x: 50, y: 82, action: () => triggerSpaceEnding('РЕЗОЛЮЦИЯ ПОЛУЧЕНА. МОЖЕТЕ УЛЕТАТЬ.') }
    ]
  },

  // Финал 2: ОТКАЗАЛ [ — ] -> Фото 2.JPG (злой) -> вылет fin.mp4
  end_reject: {
    img: '2.JPG',
    stamp: { text: 'ОТКАЗАЛ [ — ]', type: 'reject' },
    preload: ['fin.mp4'],
    hotspots: [
      { label: 'Выйти из кабинета', x: 50, y: 82, action: () => triggerSpaceEnding('БОЛЬШЕ СЮДА НЕ ПРИЛЕТАЙТЕ') }
    ]
  }
};

function updateCollectionBadge() {
  const star = allTriedFoods.size >= 8 ? ' ★' : '';
  collectionBadgeEl.textContent = `Блюд: ${allTriedFoods.size} / 8${star}`;
}
updateCollectionBadge();

audioBtn.addEventListener('click', () => {
  musicEnabled = !musicEnabled;
  if (musicEnabled) {
    bgMusic.volume = 0.22;
    bgMusic.play().catch(() => {});
    audioBtn.textContent = 'ЗВУК: ВКЛ';
  } else {
    bgMusic.pause();
    audioBtn.textContent = 'ЗВУК: ВЫКЛ';
  }
});

const preloadCache = new Map();
function preloadVideos(videoList) {
  videoList.forEach(src => {
    if (!src || preloadCache.has(src)) return;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'video';
    link.href = DIR + src;
    document.head.appendChild(link);
    preloadCache.set(src, true);
  });
}

function createHotspotElement({ label, x, y, left = false, tried = false, usedNow = false, onClick }) {
  const el = document.createElement('div');
  el.className = 'hotspot';
  if (left) el.classList.add('label-left');
  if (tried) el.classList.add('tried');
  if (usedNow) el.classList.add('used-now');
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;

  const dot = document.createElement('div');
  dot.className = 'hotspot-dot';

  const txt = document.createElement('div');
  txt.className = 'hotspot-label';
  txt.textContent = label;

  el.append(dot, txt);
  el.addEventListener('click', onClick);
  return el;
}

function playTransitionVideo(videoSrc, onComplete, nextImg = null, holdLastFrame = false) {
  hotspotsEl.classList.add('hidden');
  stampEl.classList.remove('show', 'reject');
  if (musicEnabled) bgMusic.volume = 0.03;

  videoEl.src = DIR + videoSrc;
  videoEl.currentTime = 0;

    const finishVideo = () => {
    skipBtn.style.display = 'none';
    if (musicEnabled) {
      bgMusic.volume = 0.45;
      bgMusic.play().catch(() => {});
    }

    if (musicEnabled) bgMusic.volume = 0.22;

    if (holdLastFrame) {
      videoEl.pause();
      onComplete();
      return;
    }

    videoEl.classList.remove('active');
    setTimeout(() => {
      videoEl.pause();
      videoEl.removeAttribute('src');
      onComplete();
    }, 300);
  };

  videoEl.oncanplay = () => {
    videoEl.classList.add('active');
    if (nextImg) {
      setTimeout(() => {
        imgEl.src = DIR + nextImg;
      }, 450);
    }
    videoEl.play().catch(() => finishVideo());
    skipBtn.style.display = 'block';
  };

  videoEl.onended = finishVideo;
  videoEl.onerror = finishVideo;
  skipBtn.onclick = finishVideo;
}

function goToScene(sceneKey, useCurtain = false) {
  const scene = SCENES[sceneKey];
  if (!scene) return;

  foodHudEl.style.display = 'none';
  spaceEndingEl.classList.remove('show');
  stampEl.classList.remove('show', 'reject');

  const applyScene = () => {
    videoEl.classList.remove('active');
    videoEl.pause();
    videoEl.removeAttribute('src');

    imgEl.src = DIR + scene.img;
        imgEl.style.opacity = '1';

    hotspotsEl.innerHTML = '';

    scene.hotspots.forEach(spot => {
      const node = createHotspotElement({
        label: spot.label,
        x: spot.x,
        y: spot.y,
        left: spot.left,
        onClick: () => {
          if (spot.action) spot.action();
          else if (spot.video) {
            const nextObj = SCENES[spot.next];
            playTransitionVideo(
              spot.video,
              () => goToScene(spot.next, false),
              nextObj ? nextObj.img : null
            );
          }
        }
      });
      hotspotsEl.appendChild(node);
    });

    if (scene.stamp) {
      stampEl.textContent = scene.stamp.text;
      if (scene.stamp.type === 'reject') stampEl.classList.add('reject');
      setTimeout(() => stampEl.classList.add('show'), 150);
    }

    if (scene.preload) preloadVideos(scene.preload);
    hotspotsEl.classList.remove('hidden');
  };

  if (useCurtain) {
    hotspotsEl.classList.add('hidden');
    curtainEl.classList.add('dark');
    setTimeout(() => {
      applyScene();
      setTimeout(() => curtainEl.classList.remove('dark'), 80);
    }, 350);
  } else {
    applyScene();
  }
}

// Ветка «В морду!» -> fight.MP4 -> сразу вылет fin.mp4 без штампа
function triggerFightEnding() {
  preloadVideos(['fin.mp4']);
  playTransitionVideo('fight.MP4', () => {
    triggerSpaceEnding('ВЫ РЕШИЛИ ВОПРОС ПО-СВОЕМУ. БОЛЬШЕ НЕ ПРИЛЕТАЙТЕ!');
  });
}

// Финальный вылет в космос (fin.mp4) + надпись на орбите
function triggerSpaceEnding(finalText) {
  foodHudEl.style.display = 'none';
  stampEl.classList.remove('show', 'reject');

  playTransitionVideo('fin.mp4', () => {
    spaceTitleEl.textContent = finalText;
    spaceEndingEl.classList.add('show');
  }, null, true);
}

replayBtn.addEventListener('click', () => {
  spaceEndingEl.classList.remove('show');
  goToScene('door', true);
});

// Режим «ЕДА» (4 подачи, 8 светящихся точек на столе 5.JPG)
function startFoodMode(initialMood = 50) {
  foodRound = 1;
  foodMood = initialMood;
  usedFoodsInRun.clear();

  hotspotsEl.classList.add('hidden');
  curtainEl.classList.add('dark');

  setTimeout(() => {
    imgEl.src = DIR + '5.JPG';
    foodHudEl.style.display = 'flex';
    preloadVideos(FOODS.map(f => f.video));
    renderFoodTurn();
    setTimeout(() => curtainEl.classList.remove('dark'), 80);
  }, 350);
}

function renderFoodTurn() {
  roundLabelEl.textContent = `Подача ${foodRound} / 4`;
  moodLabelEl.textContent = `Настрой: ${foodMood}%`;
  progressFillEl.style.width = `${Math.max(5, Math.min(100, foodMood))}%`;

  hotspotsEl.innerHTML = '';

  FOODS.forEach(food => {
    const node = createHotspotElement({
      label: food.label,
      x: food.x,
      y: food.y,
      left: food.left,
      tried: allTriedFoods.has(food.id),
      usedNow: usedFoodsInRun.has(food.id),
      onClick: () => {
        usedFoodsInRun.add(food.id);
        allTriedFoods.add(food.id);
        localStorage.setItem('vozmukh_tried_foods', JSON.stringify([...allTriedFoods]));
        updateCollectionBadge();

        playTransitionVideo(food.video, () => {
          foodMood = Math.max(0, Math.min(100, foodMood + food.delta));
          if (foodMood <= 0) return goToScene('end_reject', false);
          if (foodRound >= 4) {
            return goToScene(foodMood >= 60 ? 'end_resolve' : 'end_reject', false);
          }
          foodRound++;
          renderFoodTurn();
        }, '5.JPG');
      }
    });
    hotspotsEl.appendChild(node);
  });

  hotspotsEl.classList.remove('hidden');
}

preloadVideos(['start.mp4']);
startGameBtn.addEventListener('click', () => {
  introOverlay.classList.add('hidden');
  if (musicEnabled) {
    bgMusic.volume = 0.03;
    bgMusic.play().catch(() => {});
  }
  playTransitionVideo('start.mp4', () => goToScene('door', false), '6.JPG');
});
