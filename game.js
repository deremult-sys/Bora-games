const DIR = 'Chin/';

const imgEl = document.getElementById('scene-img');
const videoEl = document.getElementById('scene-video');
const curtainEl = document.getElementById('fade-curtain');
const panelEl = document.getElementById('bottom-panel');
const speakerEl = document.getElementById('speaker-name');
const textEl = document.getElementById('dialogue-text');
const gridEl = document.getElementById('choices-grid');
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

const FOODS = [
  { id: 'eat',  label: 'Чёрная икра',         video: 'eat.MP4',  delta: +35, reply: '«О-о-о! Вот это разговор по существу! Ещё бы чего...»' },
  { id: 'eat2', label: 'Кислый лимон',        video: 'eat2.MP4', delta: -30, reply: '«Тьфу! Вырви глаз! Вы мне ещё уксуса налейте!»' },
  { id: 'eat3', label: 'Сухой Доширак',       video: 'eat3.MP4', delta: -35, reply: '«Кхе-кхе! Вы что, издеваетесь?! Я вам не студент!»' },
  { id: 'eat4', label: 'Пустая пшёнка',       video: 'eat4.MP4', delta: -25, reply: '«Пшёнка на воде?! Унесите эту баланду немедленно!»' },
  { id: 'eat5', label: 'Столовская котлета',  video: 'eat5.MP4', delta: -25, reply: '«Хлеба больше, чем мяса! Сами такое ешьте!»' },
  { id: 'eat6', label: 'Огурчик с картошкой', video: 'eat6.MP4', delta: +25, reply: '«Хм... А вот огурчик домашний, с хрустом! Уважаю!»' },
  { id: 'eat7', label: 'Красная икра',        video: 'eat7.MP4', delta: +30, reply: '«М-м-м, не пожалели масла! Дело двигается!»' },
  { id: 'eat8', label: 'Запечённый осётр',    video: 'eat8.MP4', delta: +40, reply: '«Царская рыба! Вот это я понимаю — подход!»' }
];

const SCENES = {
  door: {
    img: '6.JPG',
    speaker: 'Приёмная',
    text: 'Дверь Главного Резолютора Возьмуха Максима Максимыча. Как заходим?',
    preload: ['4.MP4', '1.MP4', '2.MP4', '3.MP4'],
    choices: [
      { label: 'Телефон (диктофон)', video: '4.MP4', next: 'after_phone', fade: false },
      { label: 'Постучать в дверь',  video: '1.MP4', next: 'after_knock', fade: false },
      { label: 'Открыть рукой',      video: '2.MP4', next: 'after_open',  fade: false },
      { label: 'Выбить с ноги!',     video: '3.MP4', next: 'after_kick',  fade: false }
    ]
  },

  after_phone: {
    img: '2.JPG',
    speaker: 'Возьмух Максим Максимыч',
    text: '«А, это вы звонили... Диктофон-то выключите. Ну, с чем пожаловали?»',
    preload: ['book.MP4', 'eat.MP4', 'eat6.MP4'],
    choices: [
      { label: 'Перейти к угощениям (Еда)', action: () => startFoodMode(60) },
      { label: 'Подать бумагу без еды',     video: 'book.MP4', next: 'end_reject', fade: false }
    ]
  },

  after_knock: {
    img: '4.JPG',
    speaker: 'Возьмух Максим Максимыч',
    text: '«Чего барабаните?! Приём строго по регламенту! Что у вас?!»',
    preload: ['low.MP4', 'book.MP4'],
    choices: [
      { label: 'Настаивать по закону', video: 'low.MP4',  next: 'end_reject', fade: false },
      { label: 'Оформить по бумагам',  video: 'book.MP4', next: 'end_reject', fade: false }
    ]
  },

  after_open: {
    img: '1.JPG',
    speaker: 'Возьмух Максим Максимыч',
    text: '«Хм, без стука... Сразу видно — человек серьёзный. Ну, если вы мне...»',
    preload: ['yes.MP4', 'book.MP4'],
    choices: [
      { label: 'Подыграть («Ну, если вы мне...»)', video: 'yes.MP4',  next: 'end_resolve', fade: false },
      { label: 'Подать бумагу на общих основаниях', video: 'book.MP4', next: 'end_reject',  fade: false }
    ]
  },

  after_kick: {
    img: '3.JPG',
    speaker: 'Возьмух Максим Максимыч',
    text: '«А-а-а! Дверь с петель! Охрана!.. То есть, тише-тише, я весь во внимании!»',
    preload: ['yes.MP4', 'fight.MP4', 'eat.MP4'],
    choices: [
      { label: 'Успокоить едой',           action: () => startFoodMode(55) },
      { label: '«Ну, если вы мне...»',     video: 'yes.MP4',   next: 'end_resolve', fade: false },
      { label: 'Драка! (Дать в морду)',     video: 'fight.MP4', next: 'end_resolve', fade: false }
    ]
  },

  end_resolve: {
    img: '2.JPG',
    stamp: { text: 'РЕШИЛ [ V ]', type: 'resolve' },
    speaker: 'Возьмух Максим Максимыч',
    text: '«Вот теперь другое дело! Резолюция подписана, печать стоит. Заходите ещё!»',
    singleCol: true,
    choices: [
      { label: 'Сыграть ещё раз (к двери)', action: () => goToScene('door', true) }
    ]
  },

  end_reject: {
    img: '4.JPG',
    stamp: { text: 'ОТКАЗАЛ [ — ]', type: 'reject' },
    speaker: 'Возьмух Максим Максимыч',
    text: '«Отказать! Соберите ещё сорок восемь справок и приходите в следующем году! Вон!»',
    singleCol: true,
    choices: [
      { label: 'Попробовать снова (к двери)', action: () => goToScene('door', true) }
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

function playTransitionVideo(videoSrc, onComplete, nextImg = null) {
  panelEl.classList.add('hidden');
  if (musicEnabled) bgMusic.volume = 0.03;

  videoEl.src = DIR + videoSrc;
  videoEl.currentTime = 0;

  const finishVideo = () => {
    skipBtn.style.display = 'none';
    videoEl.classList.remove('active');
    if (musicEnabled) bgMusic.volume = 0.22;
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
  stampEl.classList.remove('show', 'reject');

  const applyScene = () => {
    imgEl.src = DIR + scene.img;
    speakerEl.textContent = scene.speaker;
    textEl.textContent = scene.text;

    gridEl.className = scene.singleCol ? 'single-col' : '';
    gridEl.innerHTML = '';

    scene.choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = choice.label;
      btn.onclick = () => {
        if (choice.action) choice.action();
        else if (choice.video) {
          const nextSceneObj = SCENES[choice.next];
          playTransitionVideo(
            choice.video,
            () => goToScene(choice.next, choice.fade),
            nextSceneObj ? nextSceneObj.img : null
          );
        }
      };
      gridEl.appendChild(btn);
    });

    if (scene.stamp) {
      stampEl.textContent = scene.stamp.text;
      if (scene.stamp.type === 'reject') stampEl.classList.add('reject');
      setTimeout(() => stampEl.classList.add('show'), 150);
    }

    if (scene.preload) preloadVideos(scene.preload);
    panelEl.classList.remove('hidden');
  };

  if (useCurtain) {
    panelEl.classList.add('hidden');
    curtainEl.classList.add('dark');
    setTimeout(() => {
      applyScene();
      setTimeout(() => curtainEl.classList.remove('dark'), 80);
    }, 350);
  } else {
    applyScene();
  }
}

function startFoodMode(initialMood = 50) {
  foodRound = 1;
  foodMood = initialMood;
  usedFoodsInRun.clear();

  panelEl.classList.add('hidden');
  curtainEl.classList.add('dark');

  setTimeout(() => {
    imgEl.src = DIR + '5.JPG';
    foodHudEl.style.display = 'flex';
    preloadVideos(FOODS.map(f => f.video));
    renderFoodTurn('«Ну, чем потчевать будете? У вас 4 подачи, чтобы меня умаслить!»');
    setTimeout(() => curtainEl.classList.remove('dark'), 80);
  }, 350);
}

function renderFoodTurn(customText) {
  roundLabelEl.textContent = `Подача ${foodRound} / 4`;
  moodLabelEl.textContent = `Настрой: ${foodMood}%`;
  progressFillEl.style.width = `${Math.max(5, Math.min(100, foodMood))}%`;

  speakerEl.textContent = 'Возьмух Максим Максимыч';
  textEl.textContent = customText;

  gridEl.className = '';
  gridEl.innerHTML = '';

  FOODS.forEach(food => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn food-btn';
    if (allTriedFoods.has(food.id)) btn.classList.add('tried');

    const alreadyUsed = usedFoodsInRun.has(food.id);
    btn.textContent = alreadyUsed ? `✓ ${food.label}` : food.label;
    if (alreadyUsed) btn.style.opacity = '0.5';

    btn.onclick = () => {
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
        renderFoodTurn(food.reply);
      }, '5.JPG');
    };

    gridEl.appendChild(btn);
  });

  panelEl.classList.remove('hidden');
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
