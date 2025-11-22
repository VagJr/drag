// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname + '/public'));

// =================== CAR DATABASE (SERVER) ===================

const CAR_DATABASE = {
  muscle_69_charger: {
    id: 'muscle_69_charger',
    name: "1969 Dodge Charger R/T",
    origin: 'Muscle',
    basePowerHp: 425,
    redlineRpm: 6200,
    massKg: 1750,
    dragCoeff: 0.53,
    frontalArea: 2.3,
    tireGripBase: 1.1,
    drivetrain: 'RWD'
  },
  jdm_supra_mk4: {
    id: 'jdm_supra_mk4',
    name: "Toyota Supra MK4 (2JZ)",
    origin: 'JDM',
    basePowerHp: 320,
    redlineRpm: 7200,
    massKg: 1540,
    dragCoeff: 0.33,
    frontalArea: 2.0,
    tireGripBase: 1.05,
    drivetrain: 'RWD'
  },
  jdm_r34_gtr: {
    id: 'jdm_r34_gtr',
    name: "Nissan Skyline GT-R R34",
    origin: 'JDM',
    basePowerHp: 280,
    redlineRpm: 8000,
    massKg: 1560,
    dragCoeff: 0.34,
    frontalArea: 2.0,
    tireGripBase: 1.15,
    drivetrain: 'AWD'
  },
  modern_hellcat: {
    id: 'modern_hellcat',
    name: "Dodge Challenger SRT Hellcat",
    origin: 'Modern Muscle',
    basePowerHp: 707,
    redlineRpm: 6200,
    massKg: 2030,
    dragCoeff: 0.37,
    frontalArea: 2.3,
    tireGripBase: 1.2,
    drivetrain: 'RWD'
  },
  modern_gt500: {
    id: 'modern_gt500',
    name: "Ford Mustang Shelby GT500",
    origin: 'Modern Muscle',
    basePowerHp: 760,
    redlineRpm: 7500,
    massKg: 1890,
    dragCoeff: 0.36,
    frontalArea: 2.2,
    tireGripBase: 1.18,
    drivetrain: 'RWD'
  }
};

const DEFAULT_CAR_ID = 'muscle_69_charger';

// =================== MODELOS BÁSICOS ===================

class PlayerSession {
  constructor(socket, playerInfo) {
    this.socket = socket;
    this.id = socket.id;
    this.name = playerInfo?.name || `Player-${this.id.slice(0, 5)}`;
    this.rating = 1000;

    this.carId = playerInfo?.carId || DEFAULT_CAR_ID;
    if (!CAR_DATABASE[this.carId]) this.carId = DEFAULT_CAR_ID;

    this.setup = playerInfo?.setup || getDefaultSetup();
  }
}

class RaceRoom {
  constructor(playerA, playerB) {
    this.id = `race_${playerA.id}_${playerB.id}`;
    this.players = [playerA, playerB];

    this.state = 'preStage'; // preStage, countdown, racing, finished
    this.createdAt = Date.now();
    this.lengthMeters = 402; // 1/4 de milha

    this.startTime = null;
    this.goTime = null;

    this.tickInterval = null;
    this.tickRate = 60; // 60 Hz

    this.carStates = {};
    this.playerConfigs = {}; // { playerId: { baseCar, setup } }

    this.initConfigs();
    this.initCarStates();
  }

  initConfigs() {
    for (const p of this.players) {
      const baseCar = CAR_DATABASE[p.carId] || CAR_DATABASE[DEFAULT_CAR_ID];
      this.playerConfigs[p.id] = {
        baseCar,
        setup: p.setup || getDefaultSetup()
      };
    }
  }

  initCarStates() {
    for (const p of this.players) {
      this.carStates[p.id] = {
        position: 0,
        velocity: 0,
        gear: 1,
        rpm: 1000,
        finished: false,
        finishTime: null,
        reactionTime: null,
        inputs: {
          throttle: 0,
          brake: 0,
          clutch: 1,
          nitro: false,
          gearUp: false,
          gearDown: false
        }
      };
    }
  }

  start() {
    this.state = 'countdown';
    this.startTime = Date.now();
    this.goTime = this.startTime + 3000; // 3s de contagem

    this.broadcastPhase();

    this.tickInterval = setInterval(() => this.tick(), 1000 / this.tickRate);
  }

  stop() {
    if (this.tickInterval) clearInterval(this.tickInterval);
    this.tickInterval = null;
    this.state = 'finished';
  }

  broadcastPhase() {
    const payload = {
      roomId: this.id,
      state: this.state,
      countdownMs: this.state === 'countdown' ? this.goTime - Date.now() : null
    };
    for (const p of this.players) {
      p.socket.emit('racePhase', payload);
    }
  }

  updatePlayerInput(playerId, input) {
    const car = this.carStates[playerId];
    if (!car || this.state !== 'racing') return;

    car.inputs = {
      throttle: clamp(input.throttle, 0, 1),
      brake: clamp(input.brake, 0, 1),
      clutch: clamp(input.clutch, 0, 1),
      nitro: !!input.nitro,
      gearUp: !!input.gearUp,
      gearDown: !!input.gearDown
    };
  }

  tick() {
    const now = Date.now();

    if (this.state === 'countdown') {
      if (now >= this.goTime) {
        this.state = 'racing';
        this.broadcastPhase();
      }
      this.broadcastState();
      return;
    }

    if (this.state !== 'racing') {
      this.broadcastState();
      return;
    }

    const dt = 1 / this.tickRate;
    let allFinished = true;

    for (const p of this.players) {
      const carState = this.carStates[p.id];
      const config = this.playerConfigs[p.id];
      if (!carState || carState.finished || !config) continue;

      // Reação: primeiro movimento após GO
      if (!carState.reactionTime) {
        if (carState.inputs.throttle > 0.1 && carState.inputs.clutch < 0.9) {
          carState.reactionTime = (now - this.goTime) / 1000;
        }
      }

      // Troca de marcha
      if (carState.inputs.gearUp) {
        carState.gear = Math.min(
          carState.gear + 1,
          config.setup.transmission.gearRatios.length
        );
        carState.inputs.gearUp = false;
      }
      if (carState.inputs.gearDown) {
        carState.gear = Math.max(carState.gear - 1, 1);
        carState.inputs.gearDown = false;
      }

      const physics = computeCarPhysics(config, carState, dt);
      carState.velocity = physics.velocity;
      carState.position = physics.position;
      carState.rpm = physics.rpm;

      if (carState.position >= this.lengthMeters) {
        carState.position = this.lengthMeters;
        carState.finished = true;
        carState.finishTime = (now - this.goTime) / 1000;
      }

      if (!carState.finished) allFinished = false;
    }

    this.broadcastState();

    if (allFinished) {
      this.finishRace();
    }
  }

  broadcastState() {
    const now = Date.now();
    const statePayload = {
      roomId: this.id,
      state: this.state,
      serverTime: now,
      cars: {}
    };

    for (const p of this.players) {
      const car = this.carStates[p.id];
      const config = this.playerConfigs[p.id];
      statePayload.cars[p.id] = {
        name: p.name,
        carName: config.baseCar.name,
        position: car.position,
        velocity: car.velocity,
        gear: car.gear,
        rpm: car.rpm,
        finished: car.finished,
        finishTime: car.finishTime,
        reactionTime: car.reactionTime
      };
    }

    for (const p of this.players) {
      p.socket.emit('raceState', statePayload);
    }
  }

  finishRace() {
    this.stop();
    this.state = 'finished';

    const result = this.getResults();
    for (const p of this.players) {
      p.socket.emit('raceFinished', result);
    }
  }

  getResults() {
    const standings = this.players
      .map((p) => {
        const car = this.carStates[p.id];
        const config = this.playerConfigs[p.id];
        return {
          playerId: p.id,
          name: p.name,
          carName: config.baseCar.name,
          reactionTime: car.reactionTime ?? 999,
          finishTime: car.finishTime ?? 999
        };
      })
      .sort((a, b) => a.finishTime - b.finishTime);

    return {
      roomId: this.id,
      standings
    };
  }
}

// =================== FÍSICA ===================

function computeCarPhysics(config, car, dt) {
  const { baseCar, setup } = config;

  const engine = setup.engine;
  const transmission = setup.transmission;
  const tires = setup.tires;
  const aero = setup.aero;
  const chassis = setup.chassis;

  const redline = engine.revLimiter || baseCar.redlineRpm || 7000;
  const mass = chassis.massKg || baseCar.massKg || 1500;

  const gearIndex = Math.max(0, Math.min(car.gear - 1, transmission.gearRatios.length - 1));
  const gearRatio = transmission.gearRatios[gearIndex] || 3;
  const finalDrive = transmission.finalDrive || 3.5;

  const wheelRadius = 0.33;
  const v = car.velocity;

  // rpm aproximado pela velocidade e relação
  let rpm = (v / wheelRadius) * (gearRatio * finalDrive) * 9.5493;
  rpm = Math.max(1000, Math.min(rpm, redline));

  // potência base
  const basePower = engine.basePower || baseCar.basePowerHp || 400;
  const midRpm = redline * 0.7;
  const powerFactor = Math.exp(-Math.pow((rpm - midRpm) / (redline * 0.25), 2));
  let power = basePower * powerFactor;

  // efeito de boost e AFR muito simplificado
  const boostAvg = (engine.boostLow + engine.boostHigh) / 2;
  power *= 1 + (boostAvg - 0.8) * 0.4;

  // nitro
  if (car.inputs.nitro && engine.nitro?.enabled && rpm >= (engine.nitro.minRpm || 4000)) {
    power *= 1 + (engine.nitro.shotSize || 0.3);
  }

  // throttle
  power *= car.inputs.throttle;

  // tração
  const drivetrainFactor = baseCar.drivetrain === 'AWD' ? 1.15 : 1.0;
  const baseTraction =
    (tires.traction || 1.0) * (baseCar.tireGripBase || 1.0) * drivetrainFactor;
  const tractionControl = setup.electronics?.tractionControl || 0;
  const traction = baseTraction * (1 + tractionControl * 0.1);

  const powerWatts = power * 745.7;
  let forceDrive = v > 1 ? powerWatts / v : powerWatts / 1;

  const maxForce = traction * mass * 9.81;
  if (forceDrive > maxForce) forceDrive = maxForce;

  const dragCoeff = aero.dragCoeff || baseCar.dragCoeff || 0.35;
  const frontalArea = aero.frontalArea || baseCar.frontalArea || 2.1;
  const airDensity = 1.2;
  const dragForce = 0.5 * airDensity * dragCoeff * frontalArea * v * v;

  const brakeForce = car.inputs.brake * mass * 15;

  const clutchFactor = 1 - car.inputs.clutch;
  const netForce = (forceDrive * clutchFactor) - dragForce - brakeForce;

  const accel = netForce / mass;
  let newV = v + accel * dt;
  newV = Math.max(newV, 0);

  let newPos = car.position + newV * dt;

  return {
    velocity: newV,
    position: newPos,
    rpm
  };
}

// =================== MATCHMAKING ===================

const queueRanked = [];
const players = new Map();
const races = new Map();

io.on('connection', (socket) => {
  console.log('Novo jogador conectado:', socket.id);

  socket.on('queueRanked', (playerInfo) => {
    if (!players.has(socket.id)) {
      players.set(socket.id, new PlayerSession(socket, playerInfo));
    } else {
      const ps = players.get(socket.id);
      ps.name = playerInfo?.name || ps.name;
      ps.carId = playerInfo?.carId || ps.carId || DEFAULT_CAR_ID;
      if (!CAR_DATABASE[ps.carId]) ps.carId = DEFAULT_CAR_ID;
      ps.setup = playerInfo?.setup || ps.setup;
    }
    addToQueue(players.get(socket.id));
  });

  socket.on('cancelQueue', () => {
    removeFromQueue(socket.id);
  });

  socket.on('raceInput', (input) => {
    const race = findRaceByPlayer(socket.id);
    if (!race) return;
    race.updatePlayerInput(socket.id, input);
  });

  socket.on('disconnect', () => {
    console.log('Jogador desconectado:', socket.id);
    removeFromQueue(socket.id);

    const race = findRaceByPlayer(socket.id);
    if (race) {
      race.finishRace();
      races.delete(race.id);
    }

    players.delete(socket.id);
  });
});

function addToQueue(playerSession) {
  if (queueRanked.find((p) => p.id === playerSession.id)) return;
  queueRanked.push(playerSession);
  broadcastQueue();
  tryMatch();
}

function removeFromQueue(playerId) {
  const idx = queueRanked.findIndex((p) => p.id === playerId);
  if (idx >= 0) {
    queueRanked.splice(idx, 1);
    broadcastQueue();
  }
}

function broadcastQueue() {
  const info = queueRanked.map((p) => ({
    id: p.id,
    name: p.name,
    carName: CAR_DATABASE[p.carId]?.name || 'Carro'
  }));
  io.emit('queueUpdate', info);
}

function tryMatch() {
  while (queueRanked.length >= 2) {
    const p1 = queueRanked.shift();
    const p2 = queueRanked.shift();
    if (!p1 || !p2) return;

    const race = new RaceRoom(p1, p2);
    races.set(race.id, race);

    const payload = {
      roomId: race.id,
      players: race.players.map((p) => ({
        id: p.id,
        name: p.name,
        carId: p.carId,
        carName: CAR_DATABASE[p.carId]?.name || 'Carro'
      }))
    };

    for (const p of race.players) {
      p.socket.emit('raceFound', payload);
    }

    race.start();
  }
}

function findRaceByPlayer(playerId) {
  for (const [, race] of races) {
    if (race.players.find((p) => p.id === playerId)) return race;
  }
  return null;
}

// =================== UTIL ===================

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getDefaultSetup() {
  return {
    preset: 'balanced',
    engine: {
      basePower: 600,
      afrLow: 12.0,
      afrHigh: 12.5,
      ignitionLow: 10,
      ignitionHigh: 25,
      boostLow: 0.8,
      boostHigh: 1.2,
      revLimiter: 7500,
      fuelType: 'racing',
      nitro: {
        enabled: true,
        shotSize: 0.3,
        minRpm: 4000,
        allowedGears: [2, 3, 4]
      }
    },
    transmission: {
      finalDrive: 3.9,
      gearRatios: [3.1, 2.2, 1.6, 1.25, 1.0, 0.85],
      shiftTime: 0.15,
      launchRpm: 4500
    },
    tires: {
      compound: 'drag',
      pressureFront: 26,
      pressureRear: 18,
      width: 305,
      traction: 1.2,
      tempTarget: 90
    },
    suspension: {
      rideHeightFront: 8,
      rideHeightRear: 10,
      springFront: 6,
      springRear: 4,
      dampingCompression: 5,
      dampingRebound: 5,
      antiSquat: 0.7
    },
    aero: {
      dragCoeff: 0.38,
      frontalArea: 2.1,
      rearWingAngle: 5,
      stability: 0.8
    },
    chassis: {
      massKg: 1250,
      weightFront: 0.52
    },
    electronics: {
      tractionControl: 0.3,
      launchControlMapAggressiveness: 0.5
    }
  };
}

server.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
