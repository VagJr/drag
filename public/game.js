// game.js

// =================== CAR DATABASE (CLIENT) ===================

const CAR_DATABASE_CLIENT = [
  {
    id: 'muscle_69_charger',
    name: "1969 Dodge Charger R/T",
    origin: 'Muscle',
    powerHp: 425,
    massKg: 1750,
    drivetrain: 'RWD',
    description: 'V8 440 Magnum, clássico dos muscle cars, foco em torque e saída forte.'
  },
  {
    id: 'jdm_supra_mk4',
    name: "Toyota Supra MK4 (2JZ)",
    origin: 'JDM',
    powerHp: 320,
    massKg: 1540,
    drivetrain: 'RWD',
    description: '2JZ-GTE twin-turbo, alta resistência a boost, perfeito para mapas agressivos.'
  },
  {
    id: 'jdm_r34_gtr',
    name: "Nissan Skyline GT-R R34",
    origin: 'JDM',
    powerHp: 280,
    massKg: 1560,
    drivetrain: 'AWD',
    description: 'RB26DETT com tração integral ATTESA, saída muito consistente em pistas de baixa aderência.'
  },
  {
    id: 'modern_hellcat',
    name: "Dodge Challenger SRT Hellcat",
    origin: 'Modern Muscle',
    powerHp: 707,
    massKg: 2030,
    drivetrain: 'RWD',
    description: 'V8 6.2 HEMI supercharged, brutal em potência, exige pneu e acerto de tração.'
  },
  {
    id: 'modern_gt500',
    name: "Ford Mustang Shelby GT500",
    origin: 'Modern Muscle',
    powerHp: 760,
    massKg: 1890,
    drivetrain: 'RWD',
    description: 'V8 supercharged, foco em alta velocidade final e estabilidade.'
  }
];

const TRACK_LENGTH_METERS = 402; // 1/4 de milha

const socket = io();

// =================== ESTADO LOCAL ===================

let myId = null;
let selectedCarId = CAR_DATABASE_CLIENT[0].id;
let currentSetup = null;

let inRace = false;
let currentRaceId = null;
let opponentId = null;
let lastRaceState = null;
let lastServerTime = null;

// animação
let wheelAngleYou = 0;
let wheelAngleOpp = 0;
let lastMeVelocity = 0; // para aceleração
let smoothCameraWorldX = 0; // câmera suave

// =================== DOM ===================

// lobby
const elPlayerName = document.getElementById('playerName');
const elQueueBtn = document.getElementById('btnQueue');
const elCancelQueueBtn = document.getElementById('btnCancelQueue');
const elQueueList = document.getElementById('queueList');

const elRacePhaseText = document.getElementById('racePhaseText');
const elCountdownText = document.getElementById('countdownText');
const elOpponentText = document.getElementById('opponentText');

// barras de progresso
const elLaneYou = document.getElementById('laneYou');
const elLaneOpp = document.getElementById('laneOpp');
const elLaneYouLabel = document.getElementById('laneYouLabel');
const elLaneOppLabel = document.getElementById('laneOppLabel');

// camadas de pista / cenário (caso existam)
const elTrackBg = document.getElementById('trackBg');
const elSkyLayer = document.querySelector('.sky-layer');
const elCityLayer = document.querySelector('.city-layer');
const elStandsLayer = document.querySelector('.stands-layer');
const elLane1Markings = document.querySelector('.lane-1 .lane-markings');
const elLane2Markings = document.querySelector('.lane-2 .lane-markings');
const elFinishStructure = document.querySelector('.track-finish-structure');

// carros
const elCarSpriteYou = document.getElementById('carSpriteYou');
const elCarSpriteOpp = document.getElementById('carSpriteOpp');

const elCarBodyYou = document.getElementById('carBodyYou');
const elCarBodyOpp = document.getElementById('carBodyOpp');
const elCarWheelYouFront = document.getElementById('carWheelYouFront');
const elCarWheelYouRear = document.getElementById('carWheelYouRear');
const elCarWheelOppFront = document.getElementById('carWheelOppFront');
const elCarWheelOppRear = document.getElementById('carWheelOppRear');

// HUD simples
const elHudSpeed = document.getElementById('hudSpeed');
const elHudGear = document.getElementById('hudGear');
const elHudRpm = document.getElementById('hudRpm');
const elHudDelta = document.getElementById('hudDelta');

// dashboard
const elRpmBar = document.getElementById('rpmBar');
const elRpmValue = document.getElementById('rpmValue');
const elGearDisplay = document.getElementById('gearDisplay');
const elSpeedDisplay = document.getElementById('speedDisplay');
const elShiftLight = document.getElementById('shiftLight');
const elWarnTemp = document.getElementById('warnTemp');
const elWarnOil = document.getElementById('warnOil');
const elWarnNitro = document.getElementById('warnNitro');
const elDashDelta = document.getElementById('dashDelta');

const elResultsPanel = document.getElementById('resultsPanel');
const elResultsBody = document.getElementById('resultsBody');

// garagem / tuning
const elCarList = document.getElementById('carList');
const elCarDetails = document.getElementById('carDetails');

const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');
const elPresetSelect = document.getElementById('presetSelect');
const elBtnApplyPreset = document.getElementById('btnApplyPreset');
const elBtnSaveSetup = document.getElementById('btnSaveSetup');

// engine sliders
const elEngineAfrLow = document.getElementById('engineAfrLow');
const elEngineAfrHigh = document.getElementById('engineAfrHigh');
const elEngineIgnLow = document.getElementById('engineIgnLow');
const elEngineIgnHigh = document.getElementById('engineIgnHigh');
const elEngineBoostLow = document.getElementById('engineBoostLow');
const elEngineBoostHigh = document.getElementById('engineBoostHigh');
const elEngineNitroEnabled = document.getElementById('engineNitroEnabled');
const elEngineNitroShot = document.getElementById('engineNitroShot');
const elEngineNitroMinRpm = document.getElementById('engineNitroMinRpm');
const elEngineRevLimiter = document.getElementById('engineRevLimiter');
const elEngineFuelType = document.getElementById('engineFuelType');

// transmissão
const elTransFinalDrive = document.getElementById('transFinalDrive');
const elTransShiftTime = document.getElementById('transShiftTime');
const elTransLaunchRpm = document.getElementById('transLaunchRpm');
const gearInputs = [
  document.getElementById('gear1'),
  document.getElementById('gear2'),
  document.getElementById('gear3'),
  document.getElementById('gear4'),
  document.getElementById('gear5'),
  document.getElementById('gear6')
];

// pneus
const elTiresCompound = document.getElementById('tiresCompound');
const elTiresPressureFront = document.getElementById('tiresPressureFront');
const elTiresPressureRear = document.getElementById('tiresPressureRear');
const elTiresWidth = document.getElementById('tiresWidth');
const elTiresTempTarget = document.getElementById('tiresTempTarget');

// suspensão / chassi
const elSuspRideFront = document.getElementById('suspRideFront');
const elSuspRideRear = document.getElementById('suspRideRear');
const elSuspSpringFront = document.getElementById('suspSpringFront');
const elSuspSpringRear = document.getElementById('suspSpringRear');
const elSuspDampComp = document.getElementById('suspDampComp');
const elSuspDampReb = document.getElementById('suspDampReb');
const elChassisMass = document.getElementById('chassisMass');
const elChassisWeightFront = document.getElementById('chassisWeightFront');

// aero
const elAeroCd = document.getElementById('aeroCd');
const elAeroArea = document.getElementById('aeroArea');
const elAeroWing = document.getElementById('aeroWing');
const elAeroStability = document.getElementById('aeroStability');

// eletrônica
const elElecTc = document.getElementById('elecTc');
const elElecLcAgg = document.getElementById('elecLcAgg');

// CONTROLES DO JOGADOR
const localInputs = {
  throttle: 0,
  brake: 0,
  clutch: 1,
  nitro: false,
  gearUp: false,
  gearDown: false
};

// =================== INIT ===================

window.addEventListener('load', () => {
  renderGarage();
  setupTabs();
  setupSlidersDisplay();
  currentSetup = createSetupFromUI();
  resetRaceVisual();
});

// =================== GARAGEM ===================

function renderGarage() {
  elCarList.innerHTML = '';
  CAR_DATABASE_CLIENT.forEach((car) => {
    const card = document.createElement('div');
    card.className = 'car-card';
    card.dataset.id = car.id;

    const name = document.createElement('div');
    name.className = 'car-name';
    name.textContent = car.name;

    const tag = document.createElement('div');
    tag.className = 'car-tag';
    tag.textContent = `${car.origin} • ${car.powerHp} hp • ${car.drivetrain}`;

    card.appendChild(name);
    card.appendChild(tag);

    card.addEventListener('click', () => {
      selectedCarId = car.id;
      updateCarSelectionUI();
      showCarDetails(car);
      setCarVisualLocal();
    });

    elCarList.appendChild(card);
  });

  selectedCarId = CAR_DATABASE_CLIENT[0].id;
  updateCarSelectionUI();
  showCarDetails(CAR_DATABASE_CLIENT[0]);
  setCarVisualLocal();
}

function updateCarSelectionUI() {
  const cards = elCarList.querySelectorAll('.car-card');
  cards.forEach((card) => {
    if (card.dataset.id === selectedCarId) {
      card.classList.add('selected');
    } else {
      card.classList.remove('selected');
    }
  });
}

function showCarDetails(car) {
  elCarDetails.innerHTML = `
    <h3>${car.name}</h3>
    <table class="car-details-table">
      <tr><td>Origem</td><td>${car.origin}</td></tr>
      <tr><td>Potência</td><td>${car.powerHp} hp (base)</td></tr>
      <tr><td>Peso</td><td>${car.massKg} kg</td></tr>
      <tr><td>Tração</td><td>${car.drivetrain}</td></tr>
    </table>
    <p style="margin-top:6px;">${car.description}</p>
  `;
}

function setCarVisualLocal() {
  setCarVisual(elCarBodyYou, selectedCarId);
}

// =================== TABS ===================

function setupTabs() {
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      tabButtons.forEach((b) => b.classList.remove('active'));
      tabPanels.forEach((p) => p.classList.add('hidden'));
      btn.classList.add('active');
      document.getElementById(target).classList.remove('hidden');
    });
  });
}

// =================== SLIDERS DISPLAY ===================

function setupSlidersDisplay() {
  const allRanges = document.querySelectorAll('input[type="range"]');
  allRanges.forEach((range) => {
    const valSpan = document.getElementById(`val_${range.id}`);
    if (valSpan) {
      valSpan.textContent = range.value;
      range.addEventListener('input', () => {
        valSpan.textContent = range.value;
      });
    }
  });
}

// =================== LOBBY / MATCHMAKING ===================

elQueueBtn.addEventListener('click', () => {
  currentSetup = createSetupFromUI();
  const name = elPlayerName.value.trim() || 'Piloto';
  socket.emit('queueRanked', {
    name,
    carId: selectedCarId,
    setup: currentSetup
  });
});

elCancelQueueBtn.addEventListener('click', () => {
  socket.emit('cancelQueue');
});

elBtnApplyPreset.addEventListener('click', () => {
  const preset = elPresetSelect.value;
  applyPresetToUI(preset);
  currentSetup = createSetupFromUI();
});

elBtnSaveSetup.addEventListener('click', () => {
  currentSetup = createSetupFromUI();
  flashMessage(elBtnSaveSetup, 'Setup salvo!', 800);
});

// =================== SOCKET.IO ===================

socket.on('connect', () => {
  myId = socket.id;
});

socket.on('queueUpdate', (players) => {
  elQueueList.innerHTML = '';
  players.forEach((p) => {
    const li = document.createElement('li');
    const carText = p.carName ? ` • ${p.carName}` : '';
    li.textContent = (p.name || p.id) + carText;
    elQueueList.appendChild(li);
  });
});

socket.on('raceFound', (payload) => {
  inRace = true;
  currentRaceId = payload.roomId;
  lastServerTime = null;
  lastRaceState = null;
  lastMeVelocity = 0;
  smoothCameraWorldX = 0;

  const players = payload.players;
  const me = players.find((p) => p.id === myId) || players[0];
  const opp = players.find((p) => p.id !== myId) || players[1];

  opponentId = opp.id;

  elRacePhaseText.textContent = 'Corrida encontrada!';
  elOpponentText.textContent = `Oponente: ${opp.name} • ${opp.carName}`;

  elLaneYouLabel.textContent = `Você • ${me.carName}`;
  elLaneOppLabel.textContent = `${opp.name} • ${opp.carName}`;

  setCarVisual(elCarBodyYou, me.carId);
  setCarVisual(elCarBodyOpp, opp.carId);

  resetRaceVisual();
});

socket.on('racePhase', (payload) => {
  if (!inRace || payload.roomId !== currentRaceId) return;

  if (payload.state === 'countdown') {
    elRacePhaseText.textContent = 'Preparar! Contagem regressiva...';
  } else if (payload.state === 'racing') {
    elRacePhaseText.textContent = 'VAI!!!';
  } else if (payload.state === 'preStage') {
    elRacePhaseText.textContent = 'Pre-Stage...';
  } else if (payload.state === 'finished') {
    elRacePhaseText.textContent = 'Corrida finalizada';
  }

  if (payload.countdownMs != null) {
    const sec = Math.max(0, payload.countdownMs / 1000);
    elCountdownText.textContent = `Largada em ${sec.toFixed(2)}s`;
  } else {
    elCountdownText.textContent = '';
  }
});

socket.on('raceState', (payload) => {
  let dt = 1 / 60;
  if (lastServerTime != null && payload.serverTime != null) {
    const diff = (payload.serverTime - lastServerTime) / 1000;
    if (diff > 0 && diff < 0.5) dt = diff;
  }
  lastServerTime = payload.serverTime;

  lastRaceState = payload;
  updateRaceVisual(payload, dt);
});

socket.on('raceFinished', (result) => {
  showResults(result);
  inRace = false;
  currentRaceId = null;
  opponentId = null;
});

// =================== INPUT TECLADO ===================

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;

  switch (e.key) {
    case 'w':
    case 'ArrowUp':
      localInputs.throttle = 1;
      break;
    case 's':
    case 'ArrowDown':
      localInputs.brake = 1;
      break;
    case 'Shift':
      localInputs.clutch = 0;
      break;
    case 'd':
    case 'D':
      localInputs.gearUp = true;
      break;
    case 'a':
    case 'A':
      localInputs.gearDown = true;
      break;
    case ' ':
      localInputs.nitro = true;
      break;
  }
});

window.addEventListener('keyup', (e) => {
  switch (e.key) {
    case 'w':
    case 'ArrowUp':
      localInputs.throttle = 0;
      break;
    case 's':
    case 'ArrowDown':
      localInputs.brake = 0;
      break;
    case 'Shift':
      localInputs.clutch = 1;
      break;
    case ' ':
      localInputs.nitro = false;
      break;
  }
});

// envia input para o server
setInterval(() => {
  if (!inRace || !currentRaceId) return;
  socket.emit('raceInput', { ...localInputs });
  localInputs.gearUp = false;
  localInputs.gearDown = false;
}, 1000 / 30);

// =================== VISUAL / HUD / CÂMERA ===================

function resetRaceVisual() {
  elLaneYou.style.width = '0%';
  elLaneOpp.style.width = '0%';

  elCarSpriteYou.style.transform = `translate(0px, 0px)`;
  elCarSpriteOpp.style.transform = `translate(0px, 0px)`;
  elCarSpriteYou.style.filter = '';
  elCarSpriteOpp.style.filter = '';

  elCarWheelYouFront.style.transform = '';
  elCarWheelYouRear.style.transform = '';
  elCarWheelOppFront.style.transform = '';
  elCarWheelOppRear.style.transform = '';

  wheelAngleYou = 0;
  wheelAngleOpp = 0;
  lastMeVelocity = 0;
  smoothCameraWorldX = 0;

  if (elLane1Markings) elLane1Markings.style.backgroundPosition = '0 0';
  if (elLane2Markings) elLane2Markings.style.backgroundPosition = '0 0';
  if (elCityLayer) elCityLayer.style.backgroundPosition = '0 0';
  if (elStandsLayer) elStandsLayer.style.backgroundPosition = '0 0';

  elHudSpeed.textContent = '0 km/h';
  elHudGear.textContent = '1';
  elHudRpm.textContent = '1000';
  elHudDelta.textContent = '+0.000s';

  if (elRpmBar) elRpmBar.style.height = '0%';
  if (elRpmValue) elRpmValue.textContent = '0';
  if (elGearDisplay) elGearDisplay.textContent = 'N';
  if (elSpeedDisplay) elSpeedDisplay.textContent = '0';
  if (elShiftLight) elShiftLight.style.opacity = 0;
  if (elWarnTemp) elWarnTemp.style.opacity = 0.2;
  if (elWarnOil) elWarnOil.style.opacity = 0.2;
  if (elWarnNitro) elWarnNitro.style.opacity = 0.2;
  if (elDashDelta) elDashDelta.textContent = '+0.000s';

  elResultsBody.innerHTML = '';
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// Câmera simples, carro estável, pista correndo
function updateRaceVisual(payload, dt) {
  if (!payload || !payload.cars || !myId) return;

  const carMe = payload.cars[myId];
  const carOpp = opponentId ? payload.cars[opponentId] : null;
  const length = TRACK_LENGTH_METERS;

  const trackWidthPx = elTrackBg ? elTrackBg.clientWidth : 600;
  const visibleWorldSpan = 200;             // quantos metros "cabem" na tela
  const worldToScreen = trackWidthPx / visibleWorldSpan;

  // posição fixa do seu carro na tela (lateral, tipo CSR)
  const carScreenX = trackWidthPx * 0.25;

  if (carMe) {
    const speedKmh = carMe.velocity * 3.6;
    const v = carMe.velocity;
    const accel = (v - lastMeVelocity) / Math.max(dt, 0.016);
    lastMeVelocity = v;

    // HUD
    elHudSpeed.textContent = `${speedKmh.toFixed(1)} km/h`;
    elHudGear.textContent = carMe.gear || 'N';
    elHudRpm.textContent = Math.round(carMe.rpm).toString();

    // Progresso global
    const pct = (carMe.position / length) * 100;
    elLaneYou.style.width = `${Math.min(100, pct)}%`;

    // ====== CÂMERA SUAVE ======
    const targetCamWorldX = carMe.position;
    const lerpFactor = 0.15; // câmera segue suave
    smoothCameraWorldX =
      smoothCameraWorldX === 0
        ? targetCamWorldX
        : smoothCameraWorldX + (targetCamWorldX - smoothCameraWorldX) * lerpFactor;

    // ====== POSIÇÃO DOS CARROS (SEM VIBRAÇÃO) ======
    const baseY = 0; // sem tremedeira
    elCarSpriteYou.style.transform = `translate(${carScreenX}px, ${baseY}px)`;

    if (carOpp) {
      const oppDeltaWorld = carOpp.position - smoothCameraWorldX;
      const oppScreenX = carScreenX + oppDeltaWorld * worldToScreen;
      elCarSpriteOpp.style.transform = `translate(${oppScreenX}px, ${baseY}px)`;

      const pctOpp = (carOpp.position / length) * 100;
      elLaneOpp.style.width = `${Math.min(100, pctOpp)}%`;
    }

    // ====== PISTA CORRENDO (VELOCIDADE FIEL) ======
    // velocidade em m/s
    const vms = v; // server já está em m/s
    // quantos pixels por metro para as faixas:
    // 100 km/h ~ 27.8 m/s -> 27.8 * 3 = ~83 px/s
    const stripesPxPerMeter = 26.0;
    const standsPxPerMeter = 2;
    const cityPxPerMeter = 1;

    // deslocamento acumulado pela distância da câmera
    const camX = smoothCameraWorldX;

    if (elLane1Markings) {
      elLane1Markings.style.backgroundPosition = `${-camX * stripesPxPerMeter}px 0`;
    }
    if (elLane2Markings) {
      elLane2Markings.style.backgroundPosition = `${-camX * stripesPxPerMeter}px 0`;
    }
    if (elStandsLayer) {
      elStandsLayer.style.backgroundPosition = `${-camX * standsPxPerMeter}px 0`;
    }
    if (elCityLayer) {
      elCityLayer.style.backgroundPosition = `${-camX * cityPxPerMeter}px 0`;
    }

    // ====== ARCO DE CHEGADA ======
    if (elFinishStructure) {
      const finishWorldX = length;
      const finishDeltaWorld = finishWorldX - smoothCameraWorldX;
      const finishScreenX = carScreenX + finishDeltaWorld * worldToScreen;
      elFinishStructure.style.left = `${finishScreenX - 40}px`;
      elFinishStructure.style.right = 'auto';
    }

    // ====== FEEDBACK DO CARRO (bem suave) ======
    // um pequeno pitch baseado em aceleração (sem exagero)
    const pitchDeg = clamp(accel * -2, -4, 4);
    elCarBodyYou.style.transform = `skewX(${pitchDeg}deg)`;

    // rodas girando
    wheelAngleYou = (wheelAngleYou + speedKmh * 0.7) % 360;
    elCarWheelYouFront.style.transform = `rotate(${wheelAngleYou}deg)`;
    elCarWheelYouRear.style.transform = `rotate(${wheelAngleYou}deg)`;

    // blur sutil nas rodas (para não ficar feio)
    const wheelBlur = clamp(speedKmh / 80, 0, 2); // 0 a 2px
    elCarWheelYouFront.style.filter = `blur(${wheelBlur}px)`;
    elCarWheelYouRear.style.filter = `blur(${wheelBlur}px)`;

    // corpo quase sem blur, só um glow leve
    const glow = clamp(speedKmh / 120, 0, 1);
    elCarSpriteYou.style.filter =
      `drop-shadow(0 0 ${4 + glow * 6}px rgba(0,240,255,0.7))`;

    // oponente
    if (carOpp) {
      const speedKmhOpp = carOpp.velocity * 3.6;
      const pitchOpp = clamp((carOpp.velocity - v) * -1.5, -4, 4);
      elCarBodyOpp.style.transform = `skewX(${pitchOpp}deg)`;

      wheelAngleOpp = (wheelAngleOpp + speedKmhOpp * 0.7) % 360;
      elCarWheelOppFront.style.transform = `rotate(${wheelAngleOpp}deg)`;
      elCarWheelOppRear.style.transform = `rotate(${wheelAngleOpp}deg)`;

      const wheelBlurOpp = clamp(speedKmhOpp / 80, 0, 2);
      elCarWheelOppFront.style.filter = `blur(${wheelBlurOpp}px)`;
      elCarWheelOppRear.style.filter = `blur(${wheelBlurOpp}px)`;

      const glowOpp = clamp(speedKmhOpp / 120, 0, 1);
      elCarSpriteOpp.style.filter =
        `drop-shadow(0 0 ${4 + glowOpp * 6}px rgba(255,51,102,0.7))`;
    }

    // ======= DASHBOARD =======
    if (elSpeedDisplay) elSpeedDisplay.textContent = speedKmh.toFixed(0);
    if (elGearDisplay) elGearDisplay.textContent = carMe.gear || 'N';
    if (elRpmValue) elRpmValue.textContent = Math.round(carMe.rpm);

    if (elRpmBar) {
      let rpmPercent = carMe.rpm / 9000;
      rpmPercent = clamp(rpmPercent, 0, 1);
      elRpmBar.style.height = (rpmPercent * 100) + '%';

      if (elShiftLight) {
        elShiftLight.style.opacity = rpmPercent > 0.92 ? 1 : 0;
      }
    }

    // nitro warning: se o player estiver segurando espaço
    if (elWarnNitro) {
      elWarnNitro.style.opacity = localInputs.nitro ? 1 : 0.2;
    }

    // temperatura / óleo placeholders (por enquanto ok)
    if (elWarnTemp) elWarnTemp.style.opacity = 0.2;
    if (elWarnOil) elWarnOil.style.opacity = 0.2;
  }

  // ====== Delta de tempo aproximado ======
  if (carMe && carOpp) {
    const posDelta = carMe.position - carOpp.position;
    const approxSpeed = (carMe.velocity + carOpp.velocity) / 2;
    let timeDelta = 0;
    if (approxSpeed > 1) {
      timeDelta = posDelta / approxSpeed;
    }
    const sign = timeDelta <= 0 ? '+' : '-';
    const deltaText = `${sign}${Math.abs(timeDelta).toFixed(3)}s`;
    elHudDelta.textContent = deltaText;
    if (elDashDelta) elDashDelta.textContent = deltaText;
  }
}

// =================== RESULTADOS ===================

function showResults(result) {
  elResultsPanel.style.display = 'block';
  elResultsBody.innerHTML = '';

  result.standings.forEach((s, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${s.name}</td>
      <td>${s.carName}</td>
      <td>${s.reactionTime?.toFixed(3) || '---'}</td>
      <td>${s.finishTime?.toFixed(3) || '---'}</td>
    `;
    elResultsBody.appendChild(tr);
  });

  elRacePhaseText.textContent = 'Corrida finalizada. Veja os resultados.';
  elCountdownText.textContent = '';
}

// =================== PRESETS & SETUP ===================

function applyPresetToUI(preset) {
  if (preset === 'balanced') {
    elEngineBoostLow.value = 0.8;
    elEngineBoostHigh.value = 1.2;
    elEngineIgnLow.value = 10;
    elEngineIgnHigh.value = 25;
    elTransFinalDrive.value = 3.9;
  }
  if (preset === 'grip') {
    elEngineBoostLow.value = 0.7;
    elEngineBoostHigh.value = 1.0;
    elTransFinalDrive.value = 4.3;
    elTiresPressureRear.value = 16;
  }
  if (preset === 'topend') {
    elEngineBoostLow.value = 1.2;
    elEngineBoostHigh.value = 1.6;
    elTransFinalDrive.value = 3.4;
    elAeroCd.value = 0.34;
  }
  setupSlidersDisplay();
}

function createSetupFromUI() {
  return {
    preset: elPresetSelect.value,
    engine: {
      basePower: 600,
      afrLow: parseFloat(elEngineAfrLow.value),
      afrHigh: parseFloat(elEngineAfrHigh.value),
      ignitionLow: parseFloat(elEngineIgnLow.value),
      ignitionHigh: parseFloat(elEngineIgnHigh.value),
      boostLow: parseFloat(elEngineBoostLow.value),
      boostHigh: parseFloat(elEngineBoostHigh.value),
      nitro: {
        enabled: elEngineNitroEnabled.checked,
        shotSize: parseFloat(elEngineNitroShot.value),
        minRpm: parseFloat(elEngineNitroMinRpm.value),
        allowedGears: [2, 3, 4]
      },
      revLimiter: parseFloat(elEngineRevLimiter.value),
      fuelType: elEngineFuelType.value
    },
    transmission: {
      finalDrive: parseFloat(elTransFinalDrive.value),
      gearRatios: gearInputs.map((g) => parseFloat(g.value)),
      shiftTime: parseFloat(elTransShiftTime.value),
      launchRpm: parseFloat(elTransLaunchRpm.value)
    },
    tires: {
      compound: elTiresCompound.value,
      pressureFront: parseFloat(elTiresPressureFront.value),
      pressureRear: parseFloat(elTiresPressureRear.value),
      width: parseFloat(elTiresWidth.value),
      traction: computeTractionFromTires(),
      tempTarget: parseFloat(elTiresTempTarget.value)
    },
    suspension: {
      rideHeightFront: parseFloat(elSuspRideFront.value),
      rideHeightRear: parseFloat(elSuspRideRear.value),
      springFront: parseFloat(elSuspSpringFront.value),
      springRear: parseFloat(elSuspSpringRear.value),
      dampingCompression: parseFloat(elSuspDampComp.value),
      dampingRebound: parseFloat(elSuspDampReb.value),
      antiSquat: 0.7
    },
    aero: {
      dragCoeff: parseFloat(elAeroCd.value),
      frontalArea: parseFloat(elAeroArea.value),
      rearWingAngle: parseFloat(elAeroWing.value),
      stability: parseFloat(elAeroStability.value)
    },
    chassis: {
      massKg: parseFloat(elChassisMass.value),
      weightFront: parseFloat(elChassisWeightFront.value)
    },
    electronics: {
      tractionControl: parseFloat(elElecTc.value),
      launchControlMapAggressiveness: parseFloat(elElecLcAgg.value)
    }
  };
}

function computeTractionFromTires() {
  const compound = elTiresCompound.value;
  let base = 1.0;
  if (compound === 'street') base = 0.8;
  if (compound === 'semi') base = 1.0;
  if (compound === 'radial') base = 1.1;
  if (compound === 'drag') base = 1.2;

  const width = parseInt(elTiresWidth.value) || 305;
  const pressureRear = parseFloat(elTiresPressureRear.value) || 18;

  const widthFactor = ((width - 255) / 50) * 0.05;
  const pressureFactor = (22 - pressureRear) * 0.02;

  return base + widthFactor + pressureFactor;
}

// =================== VISUAL POR CARRO ===================

function setCarVisual(bodyEl, carId) {
  bodyEl.className = 'car-body car-main';
  bodyEl.classList.add(`car-${carId}`);
  // aqui você liga sprites via CSS, ex:
  // .car-main.car-muscle_69_charger { background-image:url('cars/muscle_69_charger.png'); background-size:cover; }
}

// =================== UTIL ===================

function flashMessage(button, msg, duration = 1000) {
  const originalText = button.textContent;
  button.textContent = msg;
  button.disabled = true;
  button.style.opacity = '0.7';
  setTimeout(() => {
    button.textContent = originalText;
    button.disabled = false;
    button.style.opacity = '1';
  }, duration);
}
