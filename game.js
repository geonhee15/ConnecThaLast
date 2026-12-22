// ==================== PROFILE / LEVEL SYSTEM ====================
const profile = {
  nickname: '플레이어',
  userId: '',
  level: 1,
  exp: 0,
  totalExp: 0,
  wins: 0,
  losses: 0
};

function generateUserId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

// 레벨별 필요 경험치: 1→2 = 100, 이후 레벨당 +5씩 증가
function expForLevel(level) {
  return 100 + (level - 1) * 5;
}

// 경험치 테이블 (봇 레벨별 승/패)
const EXP_TABLE = {
  1: { win: 8,   lose: 0  }, // 초보봇
  2: { win: 15,  lose: 5  }, // 중수봇
  3: { win: 23,  lose: 10 }, // 고수봇
  4: { win: 27,  lose: 12 }, // 좀고수봇
  5: { win: 35,  lose: 15 }, // 초고수봇
  6: { win: 60,  lose: 8  }, // 신봇
  7: { win: 12,  lose: 0  }  // 롱봇
};

function loadProfile() {
  try {
    const saved = localStorage.getItem('connecthalast_profile');
    if (saved) {
      const data = JSON.parse(saved);
      Object.assign(profile, data);
    }
  } catch (e) {}
  // userId가 없으면 랜덤 생성
  if (!profile.userId) {
    profile.userId = generateUserId();
    saveProfile();
  }
}

function saveProfile() {
  try {
    localStorage.setItem('connecthalast_profile', JSON.stringify(profile));
  } catch (e) {}
}

function addExp(amount) {
  if (amount <= 0) return;
  profile.exp += amount;
  profile.totalExp += amount;

  // 레벨업 체크
  while (profile.exp >= expForLevel(profile.level)) {
    profile.exp -= expForLevel(profile.level);
    profile.level++;
  }

  saveProfile();
  updateProfileUI();
}

function saveNickname() {
  const input = document.getElementById('profile-nickname-input');
  const name = input.value.trim();
  if (name.length > 0) {
    profile.nickname = name;
    saveProfile();
    updateProfileUI();
  }
}

function getRoleBadge(nickname) {
  if (nickname === '김건') return 'Owner.png';
  if (nickname === '억만장자') return 'Admin.png';
  return 'User.png';
}

function roleBadgeHTML(nickname, size) {
  const s = size || 16;
  return `<img src="${getRoleBadge(nickname)}" class="role-badge" style="height:${s}px">`;
}

function getLevelIcon(level) {
  if (level >= 100) return '100-.png';
  if (level >= 50) return '50-99.png';
  if (level >= 25) return '25-49.png';
  if (level >= 10) return '10-24.png';
  return '1-9.png';
}

function renderLevelBadge(containerId, level) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const noShadow = level >= 25 ? ' no-shadow' : '';
  const smallText = level >= 100 ? ' small-text' : '';
  el.innerHTML = `<img src="${getLevelIcon(level)}" class="level-icon-img"><span class="level-icon-num${noShadow}${smallText}">${level}</span>`;
}

function updateProfileUI() {
  const p = getActiveProfile();
  const needed = expForLevel(p.level);
  const pct = Math.min(100, (p.exp / needed) * 100);

  // DEV만 테스트 서버 버튼 표시 (일반 서버일 때만)
  const testBtn = document.getElementById('btn-test-server');
  const isDevOrAdmin = profile.userId === 'DEV' || profile.nickname === '억만장자';
  if (testBtn) testBtn.style.display = (isDevOrAdmin && serverMode === 'normal') ? '' : 'none';

  // 홈 화면 (활성 프로필 기준)
  const homeNick = document.getElementById('home-nickname');
  const homeUid = document.getElementById('home-userid');
  const homeExpBar = document.getElementById('home-exp-bar');
  const homeExpText = document.getElementById('home-exp-text');
  if (homeNick) homeNick.innerHTML = p.nickname + ' ' + roleBadgeHTML(p.nickname, 40);
  if (homeUid) homeUid.textContent = '#' + p.userId;
  if (homeExpBar) homeExpBar.style.width = pct + '%';
  if (homeExpText) homeExpText.textContent = `${p.exp} / ${needed}`;
  renderLevelBadge('home-level-badge', p.level);

  // 프로필 화면 (활성 프로필 기준)
  const profExpBar = document.getElementById('profile-exp-bar');
  const profExpText = document.getElementById('profile-exp-text');
  const profNickDisplay = document.getElementById('profile-nickname-display');
  const profUid = document.getElementById('profile-userid');
  const statWins = document.getElementById('stat-wins');
  const statLosses = document.getElementById('stat-losses');
  const statTotalExp = document.getElementById('stat-total-exp');

  renderLevelBadge('profile-level-badge', p.level);
  if (profExpBar) profExpBar.style.width = pct + '%';
  if (profExpText) profExpText.textContent = `${p.exp} / ${needed} EXP`;
  if (profNickDisplay) profNickDisplay.innerHTML = p.nickname + ' ' + roleBadgeHTML(p.nickname, 40);
  if (profUid) profUid.textContent = '#' + p.userId;
  if (statWins) statWins.textContent = p.wins;
  if (statLosses) statLosses.textContent = p.losses;
  if (statTotalExp) statTotalExp.textContent = p.totalExp;
  const statWinrate = document.getElementById('stat-winrate');
  if (statWinrate) {
    const total = p.wins + p.losses;
    statWinrate.textContent = total > 0 ? Math.round((p.wins / total) * 100) + '%' : '0%';
  }

  // 게임 화면 플레이어 이름
  const playerNames = document.querySelectorAll('.player-me .player-name');
  playerNames.forEach(el => el.innerHTML = p.nickname + ' ' + roleBadgeHTML(p.nickname, 40));
}

// 서버 모드: 'normal' or 'test'
let serverMode = 'normal';
let testProfile = null;

function enterTestServer() {
  serverMode = 'test';
  testProfile = {
    nickname: '테스트유저',
    userId: 'T-' + generateUserId(),
    level: 1,
    exp: 0,
    totalExp: 0,
    wins: 0,
    losses: 0
  };

  // UI 업데이트
  document.getElementById('home-server-badge').textContent = t('home.serverTest');
  document.getElementById('home-server-badge').className = 'server-badge test';
  document.getElementById('test-back-btn').style.display = '';
  document.getElementById('test-panel').style.display = 'block';
  document.getElementById('test-uid').value = testProfile.userId;
  document.getElementById('test-level').value = testProfile.level;
  document.getElementById('btn-test-server').style.display = 'none';

  updateProfileUI();
}

function exitTestServer() {
  serverMode = 'normal';
  testProfile = null;

  document.getElementById('home-server-badge').textContent = t('home.serverNormal');
  document.getElementById('home-server-badge').className = 'server-badge';
  document.getElementById('test-back-btn').style.display = 'none';
  document.getElementById('test-panel').style.display = 'none';

  updateProfileUI();
}

function applyTestLevel() {
  if (!testProfile) return;
  const input = document.getElementById('test-level');
  let lv = parseInt(input.value) || 1;
  if (lv < 1) lv = 1;
  testProfile.level = lv;
  testProfile.exp = 0;
  input.value = lv;
  updateProfileUI();
}

function getActiveProfile() {
  return serverMode === 'test' && testProfile ? testProfile : profile;
}

// 새로고침 방지: 게임 중 나가면 경험치 0
let gameFinishedProperly = false;

window.addEventListener('beforeunload', () => {
  if (state.gameActive && !gameFinishedProperly) {
    // 게임 중 새로고침 → 경험치 없음 (아무것도 안 함)
    // 이미 경험치가 endGame에서만 지급되므로 자연히 0
  }
});

// ==================== GAME STATE ====================
const state = {
  botLevel: 1,
  currentWord: '',
  nextChar: '',
  usedWords: new Set(),
  playerScore: 0,
  botScore: 0,
  isPlayerTurn: true,
  timerMax: 10,
  timerLeft: 10,
  turnCount: 0,
  timerId: null,
  isAnimating: false,
  gameActive: false,
  bonusExp: 0,
  killerFinish: false,
  // 라운드 시스템
  totalRounds: 1,
  currentRound: 1,
  playerRoundWins: 0,
  botRoundWins: 0,
  // 게임 언어 (ko / en)
  gameLang: 'ko'
};

let selectedBotRounds = 1;
let selectedBotLang = 'ko';

function selectBotRound(n, btn) {
  selectedBotRounds = n;
  document.querySelectorAll('#bot-round-btns .round-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function setBotGameLang(lang) {
  selectedBotLang = lang;
  document.getElementById('lang-ko').classList.toggle('active', lang === 'ko');
  document.getElementById('lang-en').classList.toggle('active', lang === 'en');
  // 한국어 모드들은 영어에선 무의미하므로 행 자체를 숨김
  const koRow = document.getElementById('ko-modes-row');
  if (koRow) koRow.style.display = (lang === 'en') ? 'none' : '';
}

// ==================== MODE SYSTEM ====================
const modes = {
  manner: false,   // 매너: 한방단어 금지
  noda: false,     // ~다 금지
  freedueum: true, // 자유두음: ㄴ/ㄹ/ㅇ 초성 자유 호환 (기본 ON)
  injeong: true    // 어인정: 비표준 단어 허용 (기본 ON)
};

const MODE_DESC_KEYS = {
  manner: 'mode.mannerDesc',
  noda: 'mode.nodaDesc',
  freedueum: 'mode.freedueumDesc',
  injeong: 'mode.injeongDesc'
};

function toggleMode(mode) {
  modes[mode] = !modes[mode];
  const btn = document.getElementById('mode-' + mode);
  btn.classList.toggle('active', modes[mode]);

  if (mode === 'freedueum') resetKillerRouteCache();

  const active = Object.entries(modes).filter(([k, v]) => v).map(([k]) => t(MODE_DESC_KEYS[k]));
  document.getElementById('mode-desc-text').textContent =
    active.length > 0 ? active.join(' / ') : t('select.modeDescDefault');
}

// 한방단어 체크: 마지막 글자로 시작하는 단어가 2개 미만이면 한방
// rules / usedWords 기본값은 봇 대전용. 멀티는 방 옵션과 방에서 쓴 단어를 넘긴다 (v3.5.2+)
function isKillerWord(word, rules = modes, usedWords = state.usedWords) {
  const lastChar = word[word.length - 1];
  const all = findWordsStartingWith(lastChar);
  // 영어: 사전이 워낙 커서 raw count로 빠르게 판정 (사용된 단어 영향 미미)
  if (state.gameLang === 'en') {
    return all.length < 2;
  }
  // 한국어: 옵션(어인정 · ~다 금지)에서 실제로 낼 수 있는 단어만 센다. 2개를 찾으면 바로 끝 (성능)
  let playable = 0;
  for (const e of all) {
    if (!usedWords.has(e.w) && isModeValidWord(e.w, rules) && ++playable >= 2) return false;
  }
  return true;
}

// 모드 기반 단어 유효성 체크
function isModeValidWord(word, rules = modes) {
  // 영어 모드: 사전 존재 여부만 체크
  if (state.gameLang === 'en') return isValidWord(word);
  // 기본: DB에 존재하는지
  if (!rules.injeong) {
    // 어인정 OFF: 표준 단어만
    if (!isStandardWord(word)) return false;
  } else {
    // 어인정 ON: 모든 단어
    if (!isValidWord(word)) return false;
  }
  // ~다 금지
  if (rules.noda && word.endsWith('다')) return false;
  return true;
}

// 어인정 · ~다 금지 · 매너 옵션에 걸리면 안내 문구, 괜찮으면 null (봇 대전 · 멀티 공용)
function modeRuleError(word, rules, usedWords) {
  if (state.gameLang === 'en') return null; // 한국어 전용 옵션
  if (!rules.injeong && !isStandardWord(word)) {
    return t(rules === modes ? 'msg.notStandard' : 'msg.notStandardRoom');
  }
  if (rules.noda && word.endsWith('다')) return t('msg.daBanned');
  if (rules.manner && isKillerWord(word, rules, usedWords)) return t('msg.killerBanned');
  return null;
}

const BOT_NAMES = ['', '초보봇', '중수봇', '고수봇', '좀고수봇', '초고수봇', '신봇', '롱봇'];
function botName(level) { return t('bot.' + level + '.name'); }
const BOT_AVATARS = ['', '🤖', '🤖', '🤖', '🤖', '🤖', '👹', '🐉'];

const BOT_CONFIG = {
  1: { maxDiff: 2, thinkMin: 3000, thinkMax: 5000, failChance: 0.15 },
  2: { maxDiff: 3, thinkMin: 2000, thinkMax: 3500, failChance: 0.08 },
  3: { maxDiff: 4, thinkMin: 1200, thinkMax: 2200, failChance: 0.03 },
  4: { maxDiff: 5, thinkMin: 800,  thinkMax: 1500, failChance: 0.01 },  // 좀고수봇
  5: { maxDiff: 5, thinkMin: 600,  thinkMax: 1200, failChance: 0.01 },
  6: { maxDiff: 5, thinkMin: 200,  thinkMax: 500,  failChance: 0,   playerFirst: true },
  7: { maxDiff: 5, thinkMin: 400,  thinkMax: 800,  failChance: 0.02 }
};

// ==================== WAV AUDIO ENGINE ====================
// HTMLAudioElement 기반 (file:// 프로토콜 호환)

const WAV_CHAR_BEATS = {
  2: [0.01, 0.853],
  3: [0.01, 0.639, 1.282],
  4: [0.01, 0.639, 0.853, 1.282],
  5: [0.01, 0.21, 0.639, 0.853, 1.282],
  6: [0.01, 0.21, 0.424, 0.639, 0.853, 1.282],
  7: [0.01, 0.21, 0.424, 0.639, 0.853, 1.068, 1.282]
};
const FINALE_BEATS = [1.711, 2.14, 2.569]; // 땅땅땅!

const WAV_FILES = {
  2: '2-Letters.wav',
  3: '3-letters.wav',
  4: '4-letters.wav',
  5: '5-letters.wav',
  6: '6-letters.wav',
  7: '7-letters.wav',
  kick: 'Intense.wav',
  lastpart: 'Only-Lastpart.wav'
};

// 프리로드된 Audio 객체 저장
const audioPool = {};

// 모든 WAV 파일 프리로드 (HTMLAudioElement)
let audioLoaded = false;
function preloadAudio() {
  if (audioLoaded) return Promise.resolve();

  const promises = [];
  for (const [key, filename] of Object.entries(WAV_FILES)) {
    if (audioPool[key]) continue; // 이미 로드됨
    promises.push(new Promise((resolve) => {
      const audio = new Audio(filename);
      audio.preload = 'auto';
      audio.addEventListener('canplaythrough', () => {
        audioPool[key] = audio;
        resolve();
      }, { once: true });
      audio.addEventListener('error', () => resolve(), { once: true });
      // 3초 타임아웃 - 절대 멈추지 않게
      setTimeout(resolve, 3000);
      audio.load();
    }));
  }

  return Promise.all(promises).then(() => {
    audioLoaded = true;
    console.log('Audio loaded:', Object.keys(audioPool));
  });
}

// 현재 재생 중인 메인 사운드 (겹침 방지)
let currentSound = null;

function playSound(key, rate = 1.0) {
  const original = audioPool[key];
  if (!original) return null;
  // 이전 사운드 정지
  if (currentSound) {
    try { currentSound.pause(); currentSound.currentTime = 0; } catch(e) {}
  }
  const clone = original.cloneNode();
  clone.volume = (typeof sfxUserVolume !== 'undefined') ? sfxUserVolume : 1.0;
  clone.playbackRate = rate;
  clone.play().catch(() => {});
  currentSound = clone;
  return clone;
}

// 턴 수에 따른 배속 계산 (10초=1.0x, 줄어들수록 빨라짐)
function getRhythmSpeed() {
  // timerMax: 10 → 1.0x, 8 → 1.05x, 6 → 1.1x, 4 → 1.2x, 2 → 1.4x
  return 1.0 + (10 - state.timerMax) * 0.05;
}

// 진행 중인 애니메이션 타이머 + 사운드 추적 (중복 재생 방지)
let animTimeoutIds = [];
let activeKickClones = [];

function _animTimeout(fn, delay) {
  const id = setTimeout(() => { fn(); }, delay);
  animTimeoutIds.push(id);
  return id;
}

function cancelOngoingAnimation() {
  for (const id of animTimeoutIds) clearTimeout(id);
  animTimeoutIds = [];
  for (const k of activeKickClones) {
    try { k.pause(); k.currentTime = 0; } catch(e) {}
  }
  activeKickClones = [];
  if (currentSound) {
    try { currentSound.pause(); currentSound.currentTime = 0; } catch(e) {}
    currentSound = null;
  }
}

// KICK.wav를 지정 시간(ms) 후에 재생 (메인 사운드를 멈추지 않음)
function playKickAt(delayMs) {
  _animTimeout(() => {
    const original = audioPool['kick'];
    if (!original) return;
    const clone = original.cloneNode();
    clone.volume = (typeof sfxUserVolume !== 'undefined') ? sfxUserVolume : 1.0;
    clone.play().catch(() => {});
    activeKickClones.push(clone);
  }, delayMs);
}

// ==================== RHYTHM SYSTEM ====================

function playWordAnimation(word, callback, targetElId) {
  // 진행 중인 애니메이션이 있으면 모두 취소 (사운드/타이머 겹침 방지)
  cancelOngoingAnimation();

  state.isAnimating = true;
  // BGM 음량 줄이기
  if (typeof bgmAudio !== 'undefined' && bgmAudio) bgmAudio.volume = 0;
  const elId = targetElId || 'current-word';
  const wordEl = document.getElementById(elId);
  const defEl = document.getElementById(elId + '-def');
  if (typeof showWordDefinition === 'function') showWordDefinition(defEl, word);
  const chars = word.split('');
  const n = chars.length;

  // 글자별 span 생성 (숨겨진 상태)
  wordEl.innerHTML = chars.map((c, i) =>
    `<span class="char" data-idx="${i}">${c}</span>`
  ).join('');

  const speed = getRhythmSpeed();
  const sc = 1 / speed; // 시간 스케일 (빠를수록 짧아짐)

  if (n >= 2 && n <= 7) {
    // ===== 2~7글자: 해당 WAV 파일 재생 + 파형 비트에 맞춰 글자 등장 =====
    playSound(String(n), speed);

    const charBeats = WAV_CHAR_BEATS[n];

    charBeats.forEach((beatTime, i) => {
      _animTimeout(() => {
        revealChar(wordEl, i);
      }, beatTime * 1000 * sc);
    });

    FINALE_BEATS.forEach((beatTime, i) => {
      _animTimeout(() => {
        pulseAllChars(wordEl, i);
      }, beatTime * 1000 * sc);
    });

    const totalTime = FINALE_BEATS[2] * 1000 * sc + 400;
    _animTimeout(() => {
      wordEl.classList.remove('finale-pulse');
      state.isAnimating = false;
      if (typeof bgmAudio !== 'undefined' && bgmAudio) bgmAudio.volume = typeof bgmUserVolume !== 'undefined' ? bgmUserVolume : 0.3;
      if (callback) callback();
    }, totalTime);

  } else if (n >= 8) {
    // ===== 8글자 이상: KICK 4박자 + Only-Lastpart 동시 재생 =====

    playSound('lastpart', speed);

    // N개 글자를 4박자(0~1.282초)에 분배 (배속 적용)
    const totalCharTime = 1282 * sc;
    const charTimings = [];
    for (let i = 0; i < n; i++) {
      charTimings.push(Math.round((i / (n - 1)) * totalCharTime));
    }

    charTimings.forEach((tMs, i) => {
      playKickAt(tMs);
      _animTimeout(() => {
        revealChar(wordEl, i);
      }, tMs);
    });

    FINALE_BEATS.forEach((beatTime, i) => {
      _animTimeout(() => {
        pulseAllChars(wordEl, i);
      }, beatTime * 1000 * sc);
    });

    const totalTime = FINALE_BEATS[2] * 1000 * sc + 400;
    _animTimeout(() => {
      wordEl.classList.remove('finale-pulse');
      state.isAnimating = false;
      if (typeof bgmAudio !== 'undefined' && bgmAudio) bgmAudio.volume = typeof bgmUserVolume !== 'undefined' ? bgmUserVolume : 0.3;
      if (callback) callback();
    }, totalTime);

  } else {
    // 1글자 (이론상 없지만 안전장치)
    revealChar(wordEl, 0);
    _animTimeout(() => {
      state.isAnimating = false;
      if (typeof bgmAudio !== 'undefined' && bgmAudio) bgmAudio.volume = typeof bgmUserVolume !== 'undefined' ? bgmUserVolume : 0.3;
      if (callback) callback();
    }, 300);
  }
}

function revealChar(wordEl, idx) {
  const charEl = wordEl.querySelector(`[data-idx="${idx}"]`);
  if (charEl) {
    charEl.classList.add('visible');
    charEl.classList.add('pulse');
    setTimeout(() => charEl.classList.remove('pulse'), 150);
  }
}

function pulseAllChars(wordEl, finaleIdx) {
  const allChars = wordEl.querySelectorAll('.char');
  allChars.forEach(el => {
    el.classList.add('pulse');
    setTimeout(() => el.classList.remove('pulse'), 100);
  });

  // 마지막 피날레 비트에서 전체 확대 효과
  if (finaleIdx === 2) {
    wordEl.classList.add('finale-pulse');
  }
}

// ==================== SCREEN MANAGEMENT ====================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if (id === 'screen-profile' || id === 'screen-home') {
    updateProfileUI();
  }
  if (id === 'screen-select') {
    updateBossCard();
  }
}

// ==================== GAME FLOW ====================
async function startGame(level) {
  gameFinishedProperly = false;
  state.botLevel = level;
  state.playerScore = 0;
  state.botScore = 0;
  state.usedWords = new Set();
  state.turnCount = 0;
  state.timerMax = 10;
  state.gameActive = true;
  state.isAnimating = false;
  state.bonusExp = 0;
  state.killerFinish = false;
  state.totalRounds = selectedBotRounds;
  state.currentRound = 1;
  state.playerRoundWins = 0;
  state.botRoundWins = 0;
  state.gameLang = selectedBotLang || 'ko';

  // UI 초기화
  document.getElementById('bot-name').textContent = botName(level);
  document.getElementById('bot-avatar').textContent = BOT_AVATARS[level];
  document.getElementById('score-player').textContent = '0' + t('game.scoreSuffix');
  document.getElementById('score-bot').textContent = '0' + t('game.scoreSuffix');
  document.getElementById('used-words').innerHTML = '';
  document.getElementById('game-message').textContent = '';
  document.getElementById('word-input').value = '';
  document.getElementById('current-word').innerHTML = '';
  const _cwd = document.getElementById('current-word-def');
  if (_cwd) { _cwd.innerHTML = ''; _cwd.style.display = 'none'; }
  document.getElementById('next-char').innerHTML = '';

  showScreen('screen-game');
  updateBotRoundDisplay();

  // WAV 파일 프리로드
  await preloadAudio();

  // 시작 단어 표시
  setTimeout(() => {
    const startWord = getRandomStartWord(w => isModeValidWord(w));
    showStartWord(startWord);
  }, 300);
}

function showStartWord(word) {
  state.currentWord = word;
  state.usedWords.add(word);
  addUsedWordTag(word, 'start');

  // 제시어 표시
  const turnInd = document.getElementById('turn-indicator');
  turnInd.textContent = t('game.startWord');
  turnInd.className = 'turn-indicator';

  playWordAnimation(word, () => {
    const lastChar = word[word.length - 1];
    state.nextChar = lastChar;
    showNextCharHint(lastChar);

    // 선공 결정 (신봇은 항상 플레이어 선공)
    const config = BOT_CONFIG[state.botLevel];
    state.isPlayerTurn = config.playerFirst ? true : Math.random() > 0.5;
    state.turnCount = 1;
    state.timerMax = 10;

    if (state.isPlayerTurn) {
      startPlayerTurn();
    } else {
      startBotTurn();
    }
  });
}

function showNextCharHint(char) {
  // UI 언어는 설정값(userSettings.lang)으로 결정. 게임 언어와 별개.
  let hint = `${t('game.nextLetter')} <strong>${char}</strong>`;
  // 두음법칙은 한국어 게임에서만 적용
  if (state.gameLang !== 'en') {
    const alternatives = getAlternativeChars(char);
    if (alternatives.length > 1) {
      const altsStr = alternatives.slice(1).map(c => `<strong>${c}</strong>`).join(', ');
      hint += ' ' + t('game.nextLetterAlts', altsStr);
    }
  }
  document.getElementById('next-char').innerHTML = hint;
}

// ==================== TIMER ====================
function startTimer() {
  stopTimer();
  state.timerLeft = state.timerMax;
  updateTimerDisplay();

  const interval = 50;
  state.timerId = setInterval(() => {
    state.timerLeft -= interval / 1000;
    if (state.timerLeft <= 0) {
      state.timerLeft = 0;
      stopTimer();
      handleTimeout();
    }
    updateTimerDisplay();
  }, interval);
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function updateTimerDisplay() {
  const pct = Math.max(0, (state.timerLeft / state.timerMax) * 100);
  const bar = document.getElementById('timer-bar');
  const text = document.getElementById('timer-text');

  bar.style.width = pct + '%';
  text.textContent = state.timerLeft.toFixed(2) + 's';

  bar.classList.remove('warning', 'danger');
  text.classList.remove('warning', 'danger');

  if (state.timerLeft <= 2) {
    bar.classList.add('danger');
    text.classList.add('danger');
  } else if (state.timerLeft <= 4) {
    bar.classList.add('warning');
    text.classList.add('warning');
  }
}

function handleTimeout() {
  if (state.isPlayerTurn) {
    lastFailHint = buildFailHint([...state.usedWords].pop(), state.nextChar, state.usedWords, modes);
    endGame(false, t('game.timeout'));
  } else {
    lastFailHint = null;
    // 봇이 못 이으면 한방단어로 끝낸 것
    state.killerFinish = true;
    endGame(true, t('game.botTimeout'));
  }
}

// ==================== PLAYER TURN ====================
function startPlayerTurn() {
  state.isPlayerTurn = true;
  const turnInd = document.getElementById('turn-indicator');
  turnInd.textContent = t('game.myTurn');
  turnInd.className = 'turn-indicator my-turn';

  const input = document.getElementById('word-input');
  const btn = document.getElementById('submit-btn');
  input.disabled = false;
  btn.disabled = false;
  input.focus();
  document.getElementById('game-message').textContent = '';

  startTimer();
}

let submitLock = false;
function submitWord() {
  if (!state.gameActive || !state.isPlayerTurn || state.isAnimating || submitLock) return;
  submitLock = true;
  setTimeout(() => { submitLock = false; }, 500);

  const input = document.getElementById('word-input');
  let word = input.value.trim();
  input.value = '';

  if (!word) return;

  // 영어 모드: 소문자로 정규화
  if (state.gameLang === 'en') word = word.toLowerCase();

  const msg = validateWord(word);
  if (msg) {
    document.getElementById('game-message').textContent = msg;
    input.focus();
    return;
  }

  stopTimer();
  disableInput();

  const score = calculateScore(word);
  state.playerScore += score;
  updateBotRoundDisplay();

  // 긴단어 보너스 경험치: 5글자+1, 6글자+2, 7글자+3...
  if (word.length >= 5) {
    state.bonusExp += (word.length - 4);
  }

  state.usedWords.add(word);
  addUsedWordTag(word, 'player');

  playWordAnimation(word, () => {
    const lastChar = word[word.length - 1];
    state.nextChar = lastChar;
    showNextCharHint(lastChar);
    nextTurn();
    startBotTurn();
  });
}

function validateWord(word) {
  const isEnGame = state.gameLang === 'en';
  if (word.length < 2) return t('msg.minLength');
  if (isEnGame && !/^[a-z]+$/.test(word)) return t('msg.englishOnly');
  if (!isValidChain(state.nextChar, word)) {
    if (isEnGame) {
      return t('msg.startsWith', state.nextChar);
    }
    const alts = getAlternativeChars(state.nextChar);
    return t('msg.startsWith', alts.join(', '));
  }
  if (state.usedWords.has(word)) return t('msg.alreadyUsed');
  if (!isValidWord(word)) return t('msg.notInDict');
  return modeRuleError(word, modes, state.usedWords);
}

function disableInput() {
  // 입력 필드는 항상 타이핑 가능 (상대 턴에 미리 준비 가능)
  // 제출 버튼만 비활성화
  document.getElementById('submit-btn').disabled = true;
}

// ==================== BOT TURN ====================
function startBotTurn() {
  state.isPlayerTurn = false;
  const turnInd = document.getElementById('turn-indicator');
  turnInd.textContent = botName(state.botLevel) + t('game.turnSuffix');
  turnInd.className = 'turn-indicator bot-turn';

  // 입력 필드는 타이핑 가능 유지, 제출만 불가
  document.getElementById('word-input').disabled = false;
  disableInput();
  document.getElementById('game-message').textContent = '';

  startTimer();

  const config = BOT_CONFIG[state.botLevel];
  const botWord = chooseBotWord();

  if (!botWord || Math.random() < config.failChance) {
    return; // 타이머가 자동 처리
  }

  const thinkTime = config.thinkMin + Math.random() * (config.thinkMax - config.thinkMin);

  setTimeout(() => {
    if (!state.gameActive) return;
    stopTimer();

    const score = calculateScore(botWord);
    state.botScore += score;
    updateBotRoundDisplay();

    state.usedWords.add(botWord);
    addUsedWordTag(botWord, 'bot');

    playWordAnimation(botWord, () => {
      const lastChar = botWord[botWord.length - 1];
      state.nextChar = lastChar;
      showNextCharHint(lastChar);
      nextTurn();
      startPlayerTurn();
    });
  }, Math.min(thinkTime, (state.timerMax - 0.5) * 1000));
}

function chooseBotWord() {
  const config = BOT_CONFIG[state.botLevel];
  let candidates = findWordsStartingWith(state.nextChar)
    .filter(entry => !state.usedWords.has(entry.w) && isModeValidWord(entry.w));

  // 첫 턴에는 모든 봇 한방단어 금지 (봇이 아직 2턴 이내)
  if (state.turnCount <= 2) {
    const safe = candidates.filter(e => !isKillerWord(e.w));
    if (safe.length > 0) candidates = safe;
  }

  // 매너 모드: 봇도 한방단어 금지
  if (modes.manner) {
    const safe = candidates.filter(e => !isKillerWord(e.w));
    if (safe.length > 0) candidates = safe;
  }

  let filtered = candidates.filter(e => e.d <= config.maxDiff);
  if (filtered.length === 0) filtered = candidates;
  if (filtered.length === 0) return null;

  // === 롱봇 (레벨 7): 항상 가장 긴 단어 사용 ===
  if (state.botLevel === 7) {
    filtered.sort((a, b) => b.w.length - a.w.length);
    return filtered[0].w;
  }

  // 글자별 후속 가능 수 캐시 (정렬 비교 시 재계산 방지 — 영어/큰 사전에서 필수)
  const _nextCountCache = new Map();
  function _nextCount(w) {
    const c = w[w.length - 1];
    if (_nextCountCache.has(c)) return _nextCountCache.get(c);
    const v = findWordsStartingWith(c).filter(e => !state.usedWords.has(e.w)).length;
    _nextCountCache.set(c, v);
    return v;
  }

  // === 신봇 (레벨 6): 긴단어 60% + 한방단어 40% ===
  if (state.botLevel === 6) {
    const roll = Math.random();

    if (roll < 0.4) {
      // 40%: 한방단어 (상대가 이을 단어가 가장 적은 것)
      filtered.sort((a, b) => _nextCount(a.w) - _nextCount(b.w));
      return filtered[0].w;
    } else {
      // 60%: 긴 단어 우선 (점수 극대화)
      filtered.sort((a, b) => b.w.length - a.w.length);
      // 상위 10개 중 랜덤
      return filtered[Math.floor(Math.random() * Math.min(10, filtered.length))].w;
    }
  }

  // === 초고수봇 (레벨 5): 한방단어 전략 ===
  if (state.botLevel === 5) {
    filtered.sort((a, b) => _nextCount(a.w) - _nextCount(b.w));
    return filtered[Math.floor(Math.random() * Math.min(3, filtered.length))].w;
  }

  // === 좀고수봇 (레벨 4): 단어 잘 찾지만 한방단어 회피 ===
  if (state.botLevel === 4) {
    // 한방단어 제외
    const safe = filtered.filter(e => !isKillerWord(e.w));
    const pool = safe.length > 0 ? safe : filtered;
    // 안전한 단어 중 랜덤 선택 (편향 방지)
    return pool[Math.floor(Math.random() * pool.length)].w;
  }

  // === 초보~고수: 랜덤 ===
  return filtered[Math.floor(Math.random() * filtered.length)].w;
}

// ==================== ROUND DISPLAY ====================
function updateBotRoundDisplay() {
  const el = document.getElementById('bot-round-display');
  if (el) {
    if (state.totalRounds > 1) {
      el.style.display = '';
      el.textContent = t('game.roundDisplay', state.currentRound, state.totalRounds);
    } else {
      el.style.display = 'none';
    }
  }
  // 점수: 라운드 승수 표기 제거 (v3.1.1+ 누적 점수만 의미가 있음)
  animateScoreUpdate('score-player', state.playerScore);
  animateScoreUpdate('score-bot', state.botScore);
}

// ==================== SCORING ====================
// 새 점수 체계 (v3.1.0+):
// - 기본 +20점 (끝말 이으면)
// - 단어 길이 보너스: 2글자 초과분 1글자당 +5
// - 희귀도/난이도 보너스: 한국어=비표준(어인정-only) +15, 영어=6글자+ +10, 8글자+ +25
function calculateScore(word) {
  const base = 20;
  const lengthBonus = Math.max(0, word.length - 2) * 5;
  let rarityBonus = 0;
  if (state.gameLang === 'en') {
    if (word.length >= 8) rarityBonus = 25;
    else if (word.length >= 6) rarityBonus = 10;
  } else {
    if (typeof STD_WORDS !== 'undefined' && !STD_WORDS.has(word)) {
      rarityBonus = 15;
    }
  }
  return base + lengthBonus + rarityBonus;
}

// 실패 시 감점
const FAIL_PENALTY = 25;
// v3.2.1+: 1대1 멀티에서 상대 실패 시 보너스
const DUEL_WIN_BONUS = 25;

// ==================== 점수 애니메이션 (롤링 카운터) ====================
const _scoreAnimHandles = new Map();
function animateScoreUpdate(elId, newScore, suffix) {
  const el = document.getElementById(elId);
  if (!el) return;
  const sfx = (suffix != null) ? suffix : t('game.scoreSuffix');
  // 진행중 애니메이션 취소
  const prev = _scoreAnimHandles.get(elId);
  if (prev) cancelAnimationFrame(prev);
  // 현재 표시값 파싱 (숫자만 추출, 음수도 지원)
  const cur = parseInt(String(el.textContent).replace(/[^\-\d]/g, ''), 10) || 0;
  if (cur === newScore) {
    el.textContent = newScore + sfx;
    return;
  }
  const delta = newScore - cur;
  el.classList.remove('score-up', 'score-down');
  el.classList.add(delta > 0 ? 'score-up' : 'score-down');
  const dur = 600;
  const start = performance.now();
  function step(now) {
    const t = Math.min(1, (now - start) / dur);
    const ease = 1 - Math.pow(1 - t, 3); // easeOutCubic
    const val = Math.round(cur + delta * ease);
    el.textContent = val + sfx;
    if (t < 1) {
      _scoreAnimHandles.set(elId, requestAnimationFrame(step));
    } else {
      _scoreAnimHandles.delete(elId);
      setTimeout(() => el.classList.remove('score-up', 'score-down'), 250);
    }
  }
  _scoreAnimHandles.set(elId, requestAnimationFrame(step));
}

// ==================== TURN MANAGEMENT ====================
function nextTurn() {
  state.turnCount++;
  state.timerMax = Math.max(2, 10 - (state.turnCount - 1) * 0.25);
}

// ==================== USED WORDS UI ====================
function addUsedWordTag(word, type) {
  const container = document.getElementById('used-words');
  const tag = document.createElement('span');
  tag.className = `used-word-tag ${type}-word`;
  tag.textContent = word;
  container.appendChild(tag);
  container.scrollTop = container.scrollHeight;
}

// ==================== GAMEOVER ACTIONS ====================
// 마지막 게임이 멀티였는지 추적
let lastGameWasMulti = false;

function gameoverRetry() {
  if (lastGameWasMulti && typeof multiRematch === 'function') {
    multiRematch();
  } else {
    showScreen('screen-select');
  }
}

function gameoverHome() {
  lastGameWasMulti = false;
  showScreen('screen-home');
}

// ==================== GAME END ====================
function leaveBotGame() {
  if (!state.gameActive) return;
  if (!confirm(t('game.confirmLeave'))) return;
  // 패배 처리: 마지막 라운드로 강제 + 점수 0 (포기 = 자동 패)
  state.currentRound = state.totalRounds;
  state.playerScore = 0;
  lastFailHint = null; // 직접 나간 경우엔 도움말 없음
  endGame(false, '게임에서 나갔습니다.');
}

function endGame(playerWins, reason) {
  // v3.1.1+: playerWins는 "이번 라운드 단어를 못 이은 쪽"의 반대 의미로 들어옴.
  //   → playerWins=true  : 봇이 실패 → 봇 점수 감점
  //   → playerWins=false : 플레이어가 실패 → 플레이어 점수 감점
  // 승패는 최종 누적 점수로만 결정.
  stopTimer();
  disableInput();

  // 실패자에게 페널티 (음수 방지)
  if (playerWins) {
    state.botScore = Math.max(0, state.botScore - FAIL_PENALTY);
  } else {
    state.playerScore = Math.max(0, state.playerScore - FAIL_PENALTY);
  }
  updateBotRoundDisplay();

  // 다중 라운드: 아직 라운드 남았으면 페널티 적용 후 다음 라운드 진행
  if (state.totalRounds > 1 && state.currentRound < state.totalRounds) {
    const roundEl = document.getElementById('bot-round-display');
    if (roundEl) {
      const tag = playerWins ? t('game.botFailed') : t('game.youFailed');
      roundEl.textContent = t('game.roundOver', state.currentRound, tag);
    }
    showRoundFailHint('game-message', lastFailHint);

    setTimeout(() => {
      // 다음 라운드 시작
      state.currentRound++;
      state.usedWords = new Set();
      state.turnCount = 0;
      state.timerMax = 10;
      state.killerFinish = false;
      state.isAnimating = false;
      document.getElementById('used-words').innerHTML = '';
      document.getElementById('game-message').textContent = '';
      document.getElementById('word-input').value = '';
      document.getElementById('current-word').innerHTML = '';
      const _cwd2 = document.getElementById('current-word-def');
      if (_cwd2) { _cwd2.innerHTML = ''; _cwd2.style.display = 'none'; }
      document.getElementById('next-char').innerHTML = '';

      const startWord = getRandomStartWord(w => isModeValidWord(w));
      showStartWord(startWord);
      updateBotRoundDisplay();
    }, 2000);
    return;
  }

  // 최종 게임 종료 — 누적 점수 비교
  state.gameActive = false;
  gameFinishedProperly = true;
  lastGameWasMulti = false;

  const finalWin = state.playerScore > state.botScore;

  // 경험치 계산 (v3.1.1+: 라운드 승수 보너스 제거, 점수만 반영)
  const expEntry = EXP_TABLE[state.botLevel] || { win: 0, lose: 0 };
  let earnedExp = 0;
  if (state.turnCount >= 2 || state.totalRounds > 1) {
    earnedExp = finalWin ? expEntry.win : expEntry.lose;
    earnedExp += state.bonusExp;
    if (finalWin && state.killerFinish) earnedExp += 10;
    // 점수 비례 보너스: 총점의 5%를 경험치로 (페널티 적용 후 점수 기준)
    earnedExp += Math.floor(state.playerScore * 0.05);
    if (finalWin) {
      earnedExp = Math.floor(earnedExp * 1.5);
    }
  }

  const p = getActiveProfile();
  if (finalWin) p.wins++;
  else p.losses++;

  if (serverMode === 'test') {
    if (earnedExp > 0) {
      p.exp += earnedExp;
      p.totalExp += earnedExp;
      while (p.exp >= expForLevel(p.level)) {
        p.exp -= expForLevel(p.level);
        p.level++;
      }
    }
  } else {
    addExp(earnedExp);
  }

  setTimeout(() => {
    const title = document.getElementById('gameover-title');
    title.textContent = finalWin ? t('game.win') : t('game.lose');
    title.className = 'gameover-title ' + (finalWin ? 'win' : 'lose');

    animateScoreUpdate('final-player-score', state.playerScore);
    animateScoreUpdate('final-bot-score', state.botScore);
    document.getElementById('final-bot-name').textContent = botName(state.botLevel);

    let reasonText = reason;
    if (state.totalRounds > 1) {
      reasonText = t('game.multiFinalScore', state.totalRounds, state.playerScore, state.botScore) + ' ' + reasonText;
    }
    document.getElementById('gameover-reason').textContent =
      reasonText + (earnedExp > 0 ? ` (+${earnedExp} EXP)` : ' (+0 EXP)');
    renderGameoverHint(lastFailHint);

    showScreen('screen-gameover');
  }, 800);
}

// ==================== 패배 도움말 (v3.4.0+) ====================
// 내가 단어를 못 이었을 때 "이렇게 이어갈 수 있었을 텐데!" 하고 보여줄 단어를 고른다.
// { word: 못 이은 단어, words: [추천 0~2개] } — words 가 비면 이을 단어가 없었다는 뜻(한방)
let lastFailHint = null;

const HINT_COUNT = 2;
const HINT_POOL_MAX = 30;
const HINT_EN_SUFFIXES = ['s', 'ed', 'ing', 'er', 'ers', 'ly', 'ful', 'less', 'y', 'ness', 'able'];

// 단어 빈도 데이터가 없어서 "파생어가 많을수록 익숙한 단어"로 추정한다.
//   한국어: 그 단어로 시작하는 더 긴 단어 수 (상자 → 상자곽, 상자떼기 ...)
//   영어  : -s/-ed/-ing 등을 붙였을 때 사전에 있는 개수
function _hintFamiliarity(words, isEn) {
  if (isEn) {
    return (w) => {
      if (w.length < 3 || w.length > 7) return -1;
      const base = w.endsWith('e') ? w.slice(0, -1) : w;
      return HINT_EN_SUFFIXES.filter(s => isValidWord(w + s) || isValidWord(base + s)).length;
    };
  }
  const derived = new Map();
  for (const w of words) {
    for (let n = 2; n < w.length && n <= 4; n++) {
      const prefix = w.slice(0, n);
      derived.set(prefix, (derived.get(prefix) || 0) + 1);
    }
  }
  return (w) => (w.length <= 4 && isStandardWord(w) && !/(하다|되다)$/.test(w)) ? (derived.get(w) || 0) : -1;
}

// rules: { injeong, noda, manner } — 그 판에서 실제로 낼 수 있었던 단어만 추천
function buildFailHint(word, nextChar, usedWords, rules) {
  if (!word || !nextChar) return null;
  const isEn = state.gameLang === 'en';
  const starts = findWordsStartingWith(nextChar).map(e => e.w);
  const familiarity = _hintFamiliarity(starts, isEn);

  const ranked = [...new Set(starts)]
    .filter(w => w.length >= 2 && !usedWords.has(w)
      && (isEn || ((rules.injeong || isStandardWord(w)) && !(rules.noda && w.endsWith('다')))))
    .map(w => ({ w, score: familiarity(w), r: Math.random() }))
    .sort((a, b) => b.score - a.score || a.w.length - b.w.length || a.r - b.r);

  // 익숙한 단어 위주로 후보를 모은다 (매너 모드의 한방 검사는 느려서 필요한 만큼만)
  const minScore = ranked.length ? Math.max(1, ranked[0].score * 0.08) : 0;
  const pool = [];
  for (const { w, score } of ranked) {
    if (pool.length >= HINT_POOL_MAX || (pool.length >= HINT_COUNT && score < minScore)) break;
    if (!isEn && rules.manner && isKillerWord(w, rules, usedWords)) continue;
    pool.push(w);
  }

  const words = [];
  while (words.length < HINT_COUNT && pool.length) {
    words.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return { word, words };
}

function _hintText(hint) {
  return t(hint.words.length ? 'hint.couldHave' : 'hint.noWord', hint.word);
}

// 게임 종료 화면의 도움말 상자 (hint 가 null 이면 숨김)
function renderGameoverHint(hint) {
  const box = document.getElementById('gameover-hint');
  if (!box) return;
  box.replaceChildren();
  box.style.display = hint ? '' : 'none';
  if (!hint) return;

  const title = document.createElement('div');
  title.className = 'gameover-hint-title';
  title.textContent = _hintText(hint);
  box.append(title);
  if (!hint.words.length) return;

  const list = document.createElement('div');
  list.className = 'gameover-hint-words';
  for (const w of hint.words) {
    const chip = document.createElement('span');
    chip.className = 'gameover-hint-word';
    const first = document.createElement('b');
    first.textContent = w[0];
    chip.append(first, w.slice(1));
    list.append(chip);
  }
  box.append(list);
}

// 라운드가 남아 있을 때: 게임 화면 메시지 줄에 잠깐 표시
function showRoundFailHint(elId, hint) {
  const el = document.getElementById(elId);
  if (!el || !hint) return;
  const span = document.createElement('span');
  span.className = 'round-hint';
  span.textContent = _hintText(hint) + (hint.words.length ? ' ' + hint.words.join(' · ') : '');
  el.replaceChildren(span);
  setTimeout(() => span.remove(), 4000);
}

// ==================== BOSS BATTLE ====================
function updateBossCard() {
  const p = getActiveProfile();
  const card = document.getElementById('boss-card');
  const lock = document.getElementById('boss-lock');
  const desc = document.getElementById('boss-desc');
  if (!card) return;

  if (p.level >= 10) {
    card.classList.remove('locked');
    lock.style.display = 'none';
    desc.textContent = '최강의 보스에 도전하라';
  } else {
    card.classList.add('locked');
    lock.style.display = '';
    desc.textContent = `Lv.10 이상부터 입장 가능 (현재 Lv.${p.level})`;
  }
}

// tryBossBattle is in boss.js

// ==================== VIEW USER PROFILE ====================
async function viewUserProfile(nickname) {
  if (!db) return;
  try {
    const snap = await db.ref('users/' + nickname).get();
    if (!snap.exists()) return;
    const u = snap.val();

    const total = (u.wins || 0) + (u.losses || 0);
    const winrate = total > 0 ? Math.round((u.wins / total) * 100) : 0;

    const popup = document.getElementById('user-profile-popup');
    popup.innerHTML = `
      <div class="user-popup-card">
        <button class="boss-tutorial-close" onclick="closeUserProfile()">&times;</button>
        <div class="user-popup-avatar">&#128100;</div>
        <div class="user-popup-name">${u.nickname} ${roleBadgeHTML(u.nickname, 30)}</div>
        <div class="user-popup-uid">#${u.userId || '???'}</div>
        <div class="user-popup-level">${getLevelIcon(u.level || 1) ? `<img src="${getLevelIcon(u.level || 1)}" style="height:50px;vertical-align:middle">` : ''} <span style="font-size:1.2rem;font-weight:900;color:#667eea">Lv.${u.level || 1}</span></div>
        <div class="user-popup-stats">
          <div class="user-popup-stat"><div class="stat-value">${u.wins || 0}</div><div class="stat-label">${t('profile.wins')}</div></div>
          <div class="user-popup-stat"><div class="stat-value">${u.losses || 0}</div><div class="stat-label">${t('profile.losses')}</div></div>
          <div class="user-popup-stat"><div class="stat-value">${winrate}%</div><div class="stat-label">${t('profile.winrate')}</div></div>
          <div class="user-popup-stat"><div class="stat-value">${(u.totalExp || 0).toLocaleString()}</div><div class="stat-label">${t('profile.totalExp')}</div></div>
        </div>
      </div>
    `;
    popup.style.display = 'flex';
  } catch(e) {}
}

function closeUserProfile() {
  document.getElementById('user-profile-popup').style.display = 'none';
}

// ==================== NOTICE / SIDEBAR ====================
let sidebarOpen = false;
let readNotices = new Set();

function toggleSidebar(tab) {
  sidebarOpen = !sidebarOpen;
  document.getElementById('sidebar').classList.toggle('open', sidebarOpen);
  document.getElementById('sidebar-overlay').classList.toggle('open', sidebarOpen);

  if (sidebarOpen) {
    switchSidebarTab(tab || 'notice');
    const isStaff = currentUser && (currentUser.nickname === '김건' || currentUser.nickname === '억만장자');
    document.getElementById('notice-write').style.display = isStaff ? '' : 'none';
  }
}

function loadReadNotices() {
  try {
    const saved = localStorage.getItem('connecthalast_read_notices');
    if (saved) readNotices = new Set(JSON.parse(saved));
  } catch(e) {}
}

function saveReadNotices() {
  localStorage.setItem('connecthalast_read_notices', JSON.stringify([...readNotices]));
}

async function postNotice() {
  const titleInput = document.getElementById('notice-title-input');
  const bodyInput = document.getElementById('notice-input');
  const title = titleInput.value.trim();
  const body = bodyInput.value.trim();
  if (!title || !body || !db || !currentUser) return;
  if (currentUser.nickname !== '김건' && currentUser.nickname !== '억만장자') return;

  await db.ref('notices').push({
    title: title,
    body: body,
    author: currentUser.nickname,
    createdAt: firebase.database.ServerValue.TIMESTAMP
  });
  titleInput.value = '';
  bodyInput.value = '';
}

function loadNotices() {
  if (!db) return;
  db.ref('notices').orderByChild('createdAt').once('value', (snap) => {
    const list = document.getElementById('notice-list');
    if (!snap.exists()) {
      list.innerHTML = '<div style="text-align:center;padding:20px;color:#ccc;font-size:0.85rem">공지사항이 없습니다</div>';
      updateNotifBadge(0);
      return;
    }

    const items = [];
    snap.forEach(child => {
      items.push({ id: child.key, ...child.val() });
    });
    items.reverse();

    let unread = 0;
    let html = '';
    items.forEach(item => {
      const isRead = readNotices.has(item.id);
      if (!isRead) unread++;
      const date = item.createdAt ? new Date(item.createdAt).toLocaleDateString('ko-KR') : '';

      const isStaff = currentUser && (currentUser.nickname === '김건' || currentUser.nickname === '억만장자');
      html += `<div class="notice-item">
        <div class="notice-header" onclick="toggleNotice('${item.id}')">
          <span class="notice-title">${escapeHTML(item.title)}${!isRead ? '<span class="notice-new">NEW</span>' : ''}</span>
          <span class="notice-date">${date}</span>
          ${isStaff ? `<button class="notice-delete-btn" onclick="event.stopPropagation();deleteNotice('${item.id}')">&times;</button>` : ''}
          <span class="notice-arrow" id="arrow-${item.id}">&#9660;</span>
        </div>
        <div class="notice-body" id="body-${item.id}">
          ${escapeHTML(item.body)}
          <div class="notice-author">- ${item.author} ${roleBadgeHTML(item.author, 16)}</div>
        </div>
      </div>`;
    });

    list.innerHTML = html;
    updateNotifBadge(unread);
  });
}

function toggleNotice(id) {
  const body = document.getElementById('body-' + id);
  const arrow = document.getElementById('arrow-' + id);
  const isOpen = body.classList.contains('open');

  body.classList.toggle('open', !isOpen);
  arrow.classList.toggle('open', !isOpen);

  // 읽음 처리
  if (!readNotices.has(id)) {
    readNotices.add(id);
    saveReadNotices();
    // NEW 배지 제거
    const header = body.previousElementSibling;
    const newBadge = header.querySelector('.notice-new');
    if (newBadge) newBadge.remove();
    // 카운트 업데이트
    const badge = document.getElementById('notif-badge');
    let count = parseInt(badge.textContent) - 1;
    updateNotifBadge(Math.max(0, count));
  }
}

function updateNotifBadge(count) {
  const badge = document.getElementById('notif-badge');
  if (count > 0) {
    badge.textContent = count;
    badge.style.display = '';
  } else {
    badge.style.display = 'none';
  }
}

// 주기적으로 안 읽은 공지 체크
function checkUnreadNotices() {
  if (!db) return;
  db.ref('notices').once('value', (snap) => {
    if (!snap.exists()) { updateNotifBadge(0); return; }
    let unread = 0;
    snap.forEach(child => {
      if (!readNotices.has(child.key)) unread++;
    });
    updateNotifBadge(unread);
  });
}

// ==================== BUG REPORT ====================
let bugListener = null;

function openBugReport() {
  showScreen('screen-bug');
  document.getElementById('bug-input').value = '';
  document.getElementById('bug-message').textContent = '';
  loadBugReports();
}

async function submitBugReport() {
  const input = document.getElementById('bug-input');
  const text = input.value.trim();
  const msgEl = document.getElementById('bug-message');

  if (!text) {
    msgEl.textContent = '내용을 입력하세요.';
    msgEl.className = 'auth-message error';
    return;
  }
  if (!db || !currentUser) {
    msgEl.textContent = '로그인이 필요합니다.';
    msgEl.className = 'auth-message error';
    return;
  }

  try {
    await db.ref('bugs').push({
      author: currentUser.nickname,
      content: text,
      createdAt: firebase.database.ServerValue.TIMESTAMP,
      resolved: false,
      resolvedBy: null
    });
    input.value = '';
    msgEl.textContent = '등록 완료!';
    msgEl.className = 'auth-message success';
    setTimeout(() => { msgEl.textContent = ''; }, 2000);
  } catch (e) {
    msgEl.textContent = '등록 실패: ' + e.message;
    msgEl.className = 'auth-message error';
  }
}

function loadBugReports() {
  if (!db) return;
  if (bugListener) db.ref('bugs').off('value', bugListener);

  bugListener = db.ref('bugs').orderByChild('createdAt').on('value', (snap) => {
    const list = document.getElementById('bug-list');
    if (!snap.exists()) {
      list.innerHTML = '<div class="ranking-loading">등록된 문의가 없습니다.</div>';
      return;
    }

    const items = [];
    snap.forEach(child => {
      items.push({ id: child.key, ...child.val() });
    });
    items.reverse(); // 최신순

    const p = getActiveProfile();
    const isStaff = p.nickname === '김건' || p.nickname === '억만장자';

    let html = '';
    items.forEach(item => {
      const date = item.createdAt ? new Date(item.createdAt).toLocaleString('ko-KR') : '';
      const resolved = item.resolved;
      const statusClass = resolved ? 'done' : 'open';
      const statusText = resolved ? '해결됨' : '미해결';

      html += `<div class="bug-card${resolved ? ' resolved' : ''}">
        <div class="bug-card-header">
          <span class="bug-author">${item.author} ${roleBadgeHTML(item.author, 20)}</span>
          <span class="bug-time">${date}</span>
        </div>
        <div class="bug-content">${escapeHTML(item.content)}</div>
        <div class="bug-footer">
          <span class="bug-status ${statusClass}">${statusText}</span>
          ${isStaff && !resolved ? `<div class="bug-resolve-area"><input class="bug-resolve-input" id="resolve-msg-${item.id}" placeholder="해결 메시지 (선택)"><button class="bug-resolve-btn" onclick="resolveBug('${item.id}')">해결</button></div>` : ''}
        </div>
        ${item.resolvedBy ? `<div class="bug-resolver">${item.resolvedBy}: ${item.resolveMsg ? escapeHTML(item.resolveMsg) : '해결 처리'}</div>` : ''}
      </div>`;
    });

    list.innerHTML = html;
  });
}

async function resolveBug(bugId) {
  if (!db || !currentUser) return;
  const msgInput = document.getElementById('resolve-msg-' + bugId);
  const msg = msgInput ? msgInput.value.trim() : '';
  await db.ref('bugs/' + bugId).update({
    resolved: true,
    resolvedBy: currentUser.nickname,
    resolveMsg: msg || '해결 완료'
  });
}

function deleteNotice(noticeId) {
  if (!db || !currentUser) return;
  if (currentUser.nickname !== '김건' && currentUser.nickname !== '억만장자') return;
  if (!confirm('이 공지를 삭제하시겠습니까?')) return;
  db.ref('notices/' + noticeId).remove();
}

function escapeHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatLastLogin(ts) {
  const now = Date.now();
  const diff = now - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '방금';
  if (mins < 60) return mins + '분 전';
  const hours = Math.floor(mins / 60);
  if (hours < 24) return hours + '시간 전';
  const days = Math.floor(hours / 24);
  if (days < 30) return days + '일 전';
  return new Date(ts).toLocaleDateString('ko-KR');
}

// ==================== RANKING ====================
async function openRanking() {
  showScreen('screen-ranking');
  const list = document.getElementById('ranking-list');
  list.innerHTML = '<div class="ranking-loading">불러오는 중...</div>';

  if (!db) {
    list.innerHTML = '<div class="ranking-loading">서버에 연결할 수 없습니다.</div>';
    return;
  }

  try {
    const snap = await db.ref('users').get();
    if (!snap.exists()) {
      list.innerHTML = '<div class="ranking-loading">등록된 유저가 없습니다.</div>';
      return;
    }

    const users = [];
    snap.forEach(child => {
      const u = child.val();
      users.push({
        nickname: u.nickname || child.key,
        level: u.level || 1,
        exp: u.exp || 0,
        totalExp: u.totalExp || 0,
        userId: u.userId || '',
        lastLogin: u.lastLogin || 0
      });
    });

    // 레벨 내림차순 → 같으면 경험치 내림차순
    users.sort((a, b) => b.level - a.level || b.totalExp - a.totalExp);

    const p = getActiveProfile();
    let html = `<div class="ranking-header"><span>순위</span><span>닉네임</span><span>레벨</span><span>경험치</span><span>최근 접속</span></div>`;

    users.forEach((u, i) => {
      const rank = i + 1;
      const isMe = u.userId === p.userId;
      const rankClass = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : '';
      html += `<div class="ranking-row${isMe ? ' me' : ''}" onclick="viewUserProfile('${u.nickname}')" style="cursor:pointer">
        <span class="rank-num ${rankClass}">${rank}</span>
        <span class="rank-name">${u.nickname} ${roleBadgeHTML(u.nickname, 40)}</span>
        <span class="rank-level"><img src="${getLevelIcon(u.level)}" style="height:20px;vertical-align:middle"> Lv.${u.level}</span>
        <span class="rank-exp">${u.totalExp.toLocaleString()}</span>
        <span class="rank-lastlogin">${u.lastLogin ? formatLastLogin(u.lastLogin) : '-'}</span>
      </div>`;
    });

    list.innerHTML = html;
  } catch (e) {
    list.innerHTML = '<div class="ranking-loading">랭킹을 불러올 수 없습니다.</div>';
  }
}

// ==================== DICTIONARY ====================
let dictCache = null;   // 한국어: 정렬된 전체 단어 캐시
let dictCacheEn = null; // v3.3.0+: 영어 정렬 캐시 (ENG_ALL_WORDS)
let dictLang = 'ko';    // v3.3.0+: 사전 언어 ('ko' | 'en')
const DICT_PAGE_SIZE = 200;
// 글자수 필터에서 "N+" 로 묶이는 시작 값 (한국어 7+, 영어 12+)
const DICT_LENGTH_PLUS = { ko: 7, en: 12 };
let dictDisplayed = 0;
let dictFiltered = [];
let killerCharSet = null;

function buildKillerCharSet() {
  if (killerCharSet) return killerCharSet;
  const chars = new Set();
  for (const w of ALL_WORDS) {
    chars.add(w[w.length - 1]);
    chars.add(w[0]);
  }
  killerCharSet = new Set();
  for (const c of chars) {
    if (_movesFrom(c).length === 0) killerCharSet.add(c);
  }
  return killerCharSet;
}

// 한방 글자 · 승패 계산은 이을 수 있는 단어 집합에 달려 있으므로, 옵션이 바뀌면 전부 다시 계산한다
function resetKillerRouteCache() {
  killerCharSet = null;
  charWinState = null;
  charWinDepth = null;
  charMovesCache = null;
}

function isDeadEndWord(word) {
  return buildKillerCharSet().has(word[word.length - 1]);
}

// ===== 한방 루트 (게임 이론) =====
// charWinState[c]: 'W' = 그 글자에서 시작하는 차례인 사람이 이김, 'L' = 짐, undefined = 무승부(사이클)
let charWinState = null;
// charWinDepth[c]: 승패가 확정되기까지의 단계 수 (0 = 이을 단어가 없는 글자)
let charWinDepth = null;
let charMovesCache = null;

function _movesFrom(c) {
  if (!charMovesCache) charMovesCache = new Map();
  if (charMovesCache.has(c)) return charMovesCache.get(c);
  // DB 항목은 {w, d} → 단어 문자열만. 사전 옵션(어인정 · ~다 금지)에서 쓸 수 있는 단어로 한정
  const m = findKoWordsStartingWith(c).map(e => e.w).filter(isDictModeWord);
  charMovesCache.set(c, m);
  return m;
}

function computeCharWinStates() {
  if (charWinState) return charWinState;
  charWinState = new Map();
  charWinDepth = new Map();

  const allChars = new Set();
  for (const w of ALL_WORDS) {
    allChars.add(w[0]);
    allChars.add(w[w.length - 1]);
  }
  for (const c of Array.from(allChars)) {
    for (const a of getAlternativeChars(c)) allChars.add(a);
  }

  // movesCount[c] = 아직 'L'로 판명나지 않은 상대 위치로 가는 수의 개수
  const movesCount = new Map();
  // reverseGraph[Y] = c에서 Y로 끝나는 단어가 있는 c들의 리스트 (중복 허용; 각 단어마다 하나씩)
  const reverseGraph = new Map();

  for (const c of allChars) {
    const moves = _movesFrom(c);
    movesCount.set(c, moves.length);
    for (const w of moves) {
      const endChar = w[w.length - 1];
      if (!reverseGraph.has(endChar)) reverseGraph.set(endChar, []);
      reverseGraph.get(endChar).push(c);
    }
  }

  const queue = [];
  for (const c of allChars) {
    if ((movesCount.get(c) || 0) === 0) {
      charWinState.set(c, 'L');
      charWinDepth.set(c, 0);
      queue.push(c);
    }
  }

  while (queue.length) {
    const c = queue.shift();
    const state = charWinState.get(c);
    const nextDepth = charWinDepth.get(c) + 1;
    const preds = reverseGraph.get(c) || [];
    for (const p of preds) {
      if (charWinState.has(p)) continue;
      if (state === 'L') {
        charWinState.set(p, 'W');
        charWinDepth.set(p, nextDepth);
        queue.push(p);
      } else {
        const cnt = movesCount.get(p) - 1;
        movesCount.set(p, cnt);
        if (cnt === 0) {
          charWinState.set(p, 'L');
          charWinDepth.set(p, nextDepth);
          queue.push(p);
        }
      }
    }
  }

  return charWinState;
}

// startChar로 시작하는 한방 루트 트리 빌드 (유저 차례부터)
// 반환: { word, killer, branches: [{ oppWord, userResponse: <subtree> }, ...] } 의 배열
function buildKillerRouteTree(startChar, opts = {}) {
  const states = computeCharWinStates();
  const MAX_USER_FIRST_MOVES = opts.maxFirst || 8;
  const MAX_OPP_BRANCHES = opts.maxOpp || 12;
  const MAX_DEPTH_ROUNDS = opts.maxRounds || 5; // 라운드(유저-상대 한 쌍) 최대 깊이

  function userPlay(char, round) {
    // 유저 차례. 이기는 수: 끝 글자가 'L' 상태인 단어
    const moves = _movesFrom(char);
    const wins = moves.filter(w => states.get(w[w.length - 1]) === 'L');
    if (wins.length === 0) return null; // 이길 수 없음

    // 가장 빨리 끝나는 수 우선 (한방 단어 = 0단계), 같으면 상대가 낼 수 있는 단어가 적은 순.
    // 단계가 매번 줄어드는 수를 골라야 같은 글자를 맴돌지 않고 반드시 끝난다.
    wins.sort((a, b) => {
      const ae = a[a.length - 1], be = b[b.length - 1];
      return charWinDepth.get(ae) - charWinDepth.get(be) || _movesFrom(ae).length - _movesFrom(be).length;
    });

    const limit = (round === 0) ? MAX_USER_FIRST_MOVES : 1;
    const picked = wins.slice(0, limit);
    return picked.map(w => buildUserNode(w, round));
  }

  function buildUserNode(word, round) {
    const endChar = word[word.length - 1];
    const oppMoves = _movesFrom(endChar);
    if (oppMoves.length === 0) {
      return { word, killer: true, branches: [] };
    }
    if (round + 1 >= MAX_DEPTH_ROUNDS) {
      return { word, killer: false, deep: true, branches: [] };
    }
    const branches = oppMoves.slice(0, MAX_OPP_BRANCHES).map(ow => {
      const userResp = userPlay(ow[ow.length - 1], round + 1);
      const respNode = userResp && userResp.length > 0 ? userResp[0] : null;
      return { oppWord: ow, userResponse: respNode };
    });
    return {
      word,
      killer: false,
      branches,
      moreOpp: oppMoves.length - MAX_OPP_BRANCHES > 0 ? (oppMoves.length - MAX_OPP_BRANCHES) : 0
    };
  }

  return userPlay(startChar, 0);
}

function renderKillerRouteHTML(startChar) {
  const startState = computeCharWinStates().get(startChar);
  const moves = _movesFrom(startChar);
  if (moves.length === 0) {
    return `<div class="route-empty">${t('route.noWords', startChar)}</div>`;
  }
  if (startState !== 'W') {
    return `<div class="route-empty">${t('route.noWin', startChar)}</div>`;
  }
  const tree = buildKillerRouteTree(startChar);
  if (!tree || tree.length === 0) {
    return `<div class="route-empty">${t('route.notFound')}</div>`;
  }
  let html = `<div class="route-tree">`;
  for (const node of tree) html += renderRouteNode(node, 'user');
  html += `</div>`;
  return html;
}

function renderRouteNode(node, role) {
  if (!node) {
    return `<div class="route-node opp-loss">${t('route.oppLoss')}</div>`;
  }
  const cls = role === 'user' ? 'user' : 'opp';
  const killerCls = node.killer ? ' killer' : '';
  const deepCls = node.deep ? ' deep' : '';
  let html = `<div class="route-node ${cls}${killerCls}${deepCls}"><span class="route-word" onclick="openDictDefModal('${node.word.replace(/'/g, "\\'")}')">${node.word}${node.killer ? ' ⚔' : ''}${node.deep ? ' …' : ''}</span>`;
  if (node.branches && node.branches.length > 0) {
    html += `<div class="route-children">`;
    for (const b of node.branches) {
      html += `<div class="route-branch"><div class="route-node opp"><span class="route-word" onclick="openDictDefModal('${b.oppWord.replace(/'/g, "\\'")}')">${b.oppWord}</span></div>`;
      if (b.userResponse) {
        html += renderRouteNode(b.userResponse, 'user');
      } else {
        html += `<div class="route-node user error">${t('route.noResponse')}</div>`;
      }
      html += `</div>`;
    }
    if (node.moreOpp && node.moreOpp > 0) {
      html += `<div class="route-more">${t('route.moreOpp', node.moreOpp)}</div>`;
    }
    html += `</div>`;
  }
  html += `</div>`;
  return html;
}

// ===== 사전 옵션 필터 (v3.5.0+) =====
// 봇 대전 옵션(modes)과는 별개로, 사전 화면에서만 쓰는 값. 한국어 전용.
const DICT_MODES_DEFAULT = { manner: false, noda: false, injeong: true };
const dictModes = { ...DICT_MODES_DEFAULT };

function isDictModeWord(w) {
  if (!dictModes.injeong && !STD_WORDS.has(w)) return false;
  if (dictModes.noda && w.endsWith('다')) return false;
  return true;
}

// 매너 모드에서 못 쓰는 단어 — 게임의 isKillerWord 와 같은 기준 (이을 단어가 2개 미만)
function isDictMannerBanned(w) {
  return _movesFrom(w[w.length - 1]).length < 2;
}

function setDictModes(next) {
  Object.assign(dictModes, next);
  resetKillerRouteCache();
  for (const mode of Object.keys(DICT_MODES_DEFAULT)) {
    const btn = document.getElementById('dict-mode-' + mode);
    if (!btn) continue;
    btn.classList.toggle('active', dictModes[mode]);
    btn.setAttribute('aria-pressed', String(dictModes[mode]));
    btn.title = t(MODE_DESC_KEYS[mode]);
  }
}

function toggleDictMode(mode) {
  setDictModes({ [mode]: !dictModes[mode] });
  // 매너는 한방 단어를 숨기는 옵션이라 "한방 단어만 보기"와 함께 켤 수 없음 → 나중에 켠 쪽만 남김
  if (dictModes.manner) document.getElementById('dict-killer-only').checked = false;
  filterDictionary();
}

function onDictKillerOnlyChange() {
  if (document.getElementById('dict-killer-only').checked && dictModes.manner) setDictModes({ manner: false });
  filterDictionary();
}

// 현재 사전 언어의 정렬된 단어 배열 (첫 호출 시 생성)
function getDictCache() {
  if (dictLang === 'en') {
    if (!dictCacheEn) {
      dictCacheEn = (typeof ENG_ALL_WORDS !== 'undefined') ? Array.from(ENG_ALL_WORDS).sort() : [];
    }
    return dictCacheEn;
  }
  if (!dictCache) dictCache = Array.from(ALL_WORDS).sort();
  return dictCache;
}

function resetDictFilters() {
  document.getElementById('dict-search').value = '';
  document.getElementById('dict-start-char').value = '';
  document.getElementById('dict-end-char').value = '';
  const killerEl = document.getElementById('dict-killer-only');
  if (killerEl) killerEl.checked = false;
  setDictModes(DICT_MODES_DEFAULT);
}

// v3.3.0+: 언어별 UI — 토글 상태, 플레이스홀더, 글자수 옵션, 한방루트 행, 총 단어 수
function applyDictLangUI() {
  const isEn = dictLang === 'en';
  document.getElementById('dict-lang-ko')?.classList.toggle('active', !isEn);
  document.getElementById('dict-lang-en')?.classList.toggle('active', isEn);
  document.getElementById('dict-start-char').placeholder = isEn ? 'a' : '예: 가';
  document.getElementById('dict-end-char').placeholder = isEn ? 'e' : '예: 다';
  // 영어는 a~z 모든 글자로 시작하는 단어가 있어 한방 단어가 존재하지 않음 → 행 숨김
  const killerRow = document.getElementById('dict-killer-row');
  if (killerRow) killerRow.style.display = isEn ? 'none' : '';
  // 매너 · ~다 금지 · 어인정도 한국어 전용
  const modeRow = document.getElementById('dict-mode-row');
  if (modeRow) modeRow.style.display = isEn ? 'none' : '';
  // 글자수 옵션: 2 ~ (plus-1), 마지막은 "plus+"
  const sel = document.getElementById('dict-length');
  const plus = DICT_LENGTH_PLUS[dictLang];
  let html = `<option value="0" data-i18n="dict.lengthAll">${t('dict.lengthAll')}</option>`;
  for (let n = 2; n < plus; n++) html += `<option value="${n}">${n}</option>`;
  html += `<option value="${plus}">${plus}+</option>`;
  sel.innerHTML = html;
  sel.value = '0';
  document.getElementById('dict-total').textContent = t('dict.totalCount', getDictCache().length.toLocaleString());
}

function setDictLang(lang) {
  if (lang !== 'ko' && lang !== 'en') return;
  if (dictLang === lang) return;
  dictLang = lang;
  resetDictFilters();
  applyDictLangUI();
  filterDictionary();
}

function openDictionary() {
  resetDictFilters();
  applyDictLangUI();
  showScreen('screen-dict');
  filterDictionary();
}

function filterDictionary() {
  const isEn = dictLang === 'en';
  const norm = (s) => isEn ? s.toLowerCase() : s; // 영어는 대소문자 무시
  const search = norm(document.getElementById('dict-search').value.trim());
  const startChar = norm(document.getElementById('dict-start-char').value.trim());
  const endChar = norm(document.getElementById('dict-end-char').value.trim());
  const lengthVal = parseInt(document.getElementById('dict-length').value) || 0;
  const plus = DICT_LENGTH_PLUS[dictLang];
  const lengthOk = (w) => lengthVal === 0 || (lengthVal >= plus ? w.length >= plus : w.length === lengthVal);
  // 한방 단어는 한국어 전용
  const killerOnly = !isEn && !!document.getElementById('dict-killer-only')?.checked;

  // 한방 모드: 시작 글자/검색어로 시작하는 모든 한방 단어 (마지막 글자가 후속 단어 없는 글자)
  // startChar가 단일 글자가 아닌 경우(예: 검색창에 "가나" 입력) search로 시작 매칭
  const startMatcher = killerOnly
    ? (w) => {
        if (startChar && getAlternativeChars(startChar).indexOf(w[0]) === -1) return false;
        if (search && !w.startsWith(search)) return false;
        return true;
      }
    : null;

  dictFiltered = getDictCache().filter(w => {
    if (!isEn && !isDictModeWord(w)) return false;
    if (killerOnly) {
      if (!startMatcher(w)) return false;
      if (!isDeadEndWord(w)) return false;
      if (endChar && w[w.length - 1] !== endChar) return false;
      return lengthOk(w);
    }
    if (search && !w.includes(search)) return false;
    if (startChar && w[0] !== startChar) return false;
    if (endChar && w[w.length - 1] !== endChar) return false;
    if (!isEn && dictModes.manner && isDictMannerBanned(w)) return false;
    return lengthOk(w);
  });

  document.getElementById('dict-result-count').textContent =
    t('dict.resultCount', dictFiltered.length.toLocaleString(), killerOnly ? t('dict.killerSuffix') : '');

  dictDisplayed = 0;
  const listEl = document.getElementById('dict-list');
  listEl.innerHTML = '';

  // 한방 모드 & 시작 글자 주어졌는데 직접 한방 단어가 없으면 → 한방 루트 트리 표시
  if (killerOnly && startChar && dictFiltered.length === 0) {
    listEl.innerHTML = renderKillerRouteHTML(startChar);
    return;
  }

  loadMoreDict();
}

async function openDictDefModal(word) {
  const modal = document.getElementById('dict-def-modal');
  const wordEl = document.getElementById('dict-def-word');
  const bodyEl = document.getElementById('dict-def-body');
  if (!modal || !wordEl || !bodyEl) return;
  wordEl.textContent = word;
  bodyEl.innerHTML = `<div class="dict-def-loading">${t('common.loading')}</div>`;
  modal.style.display = 'flex';
  try {
    const entries = (typeof fetchDef === 'function') ? await fetchDef(word) : [];
    if (!entries || entries.length === 0) {
      bodyEl.innerHTML = `<div class="dict-def-none">${t('msg.notInDict')}</div>`;
    } else {
      bodyEl.innerHTML = renderDefHTML(word, entries);
      // v3.3.0+: 영어 뜻은 Wiktionary 기반 Free Dictionary API → 출처 표기
      if (typeof isEnglishWord === 'function' && isEnglishWord(word)) {
        bodyEl.innerHTML += `<div class="dict-def-source">${t('dict.sourceEn')}</div>`;
      }
    }
  } catch {
    bodyEl.innerHTML = `<div class="dict-def-none">${t('common.loading')}</div>`;
  }
}

function closeDictDefModal() {
  const modal = document.getElementById('dict-def-modal');
  if (modal) modal.style.display = 'none';
}

function loadMoreDict() {
  const list = document.getElementById('dict-list');
  const end = Math.min(dictDisplayed + DICT_PAGE_SIZE, dictFiltered.length);

  const isEn = dictLang === 'en';
  let html = '';
  for (let i = dictDisplayed; i < end; i++) {
    const w = dictFiltered[i];
    // 영어는 표준/어인정 구분·한방 단어 없음 → 전부 std 스타일
    const cls = (isEn || STD_WORDS.has(w)) ? 'std' : 'inj';
    const killerCls = (!isEn && isDeadEndWord(w)) ? ' killer' : '';
    html += `<span class="dict-word ${cls}${killerCls}" onclick="openDictDefModal('${w.replace(/'/g, "\\'")}')">${w}</span>`;
  }
  list.insertAdjacentHTML('beforeend', html);
  dictDisplayed = end;
}

// 스크롤 시 추가 로드
document.addEventListener('DOMContentLoaded', () => {
  const listEl = document.getElementById('dict-list');
  if (listEl) {
    listEl.addEventListener('scroll', () => {
      if (listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 50) {
        if (dictDisplayed < dictFiltered.length) {
          loadMoreDict();
        }
      }
    });
  }
});

// ==================== INPUT HANDLING ====================
// v3.2.2+: Enter 키 공용 헬퍼 (한글 IME 호환)
// 한글을 조합하는 도중 Enter를 누르면 브라우저가 keyCode 229 / isComposing=true 인
// keydown만 보내고, 조합이 끝난 뒤 "진짜" Enter 를 다시 보내지 않는 경우가 많다.
// 예전 코드는 이 이벤트를 그냥 무시해서 Enter 를 두 번 눌러야 입력이 됐다.
// → 조합 중 Enter 는 "대기"로 표시해 두고 compositionend 직후 바로 제출한다.
function isEnterKey(e) {
  return e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.keyCode === 13;
}

function bindEnterSubmit(input, onSubmit) {
  if (!input) return;
  let pending = false;
  let lastFire = 0;

  function fire() {
    // 브라우저에 따라 조합 종료 후 Enter 가 한 번 더 올 수 있으므로 150ms 내 중복 호출 무시
    const now = Date.now();
    if (now - lastFire < 150) return;
    lastFire = now;
    onSubmit();
  }

  input.addEventListener('keydown', (e) => {
    if (!isEnterKey(e)) return;
    e.preventDefault();
    if (e.isComposing || e.keyCode === 229) { pending = true; return; }
    pending = false;
    fire();
  });
  input.addEventListener('compositionend', () => {
    if (!pending) return;
    pending = false;
    // compositionend 시점에 input.value 는 이미 확정된 글자까지 반영되어 있음
    setTimeout(fire, 0);
  });
  input.addEventListener('blur', () => { pending = false; });
}

document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
  updateProfileUI();

  // 봇 대전 단어 입력: Enter 한 번으로 바로 제출
  bindEnterSubmit(document.getElementById('word-input'), () => submitWord());
});
