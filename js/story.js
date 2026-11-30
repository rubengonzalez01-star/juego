/**
 * CYBER RANGE 2099 - MODO HISTORIA INFINITO (CAMPAÑA PROCEDURAL)
 * Misiones ilimitadas, rehenes civiles dinámicos, escalado de dificultad por tiempo y recompensas.
 */

class StoryModeManager {
  constructor(game, soldierManager) {
    this.game = game;
    this.soldierManager = soldierManager;
    this.active = false;
    this.currentMissionIndex = 0;

    // Misiones base preconfiguradas
    this.baseMissions = [
      {
        id: 1,
        title: "MISIÓN 1: CABEZAS DE CIRCUITO",
        subtitle: "Infiltración en el Sector Alpha",
        briefing: "Una guarnición de robots androides rebeldes ha tomado el Sector Alpha del complejo. Abate a las patrullas y rescata al Ingeniero Jefe en la estación técnica.",
        requiredKills: 6,
        requiredRescues: 1,
        civilianPositions: [
          { x: 14, y: 0.5, z: -35 }
        ],
        rewardCredits: 1500
      },
      {
        id: 2,
        title: "MISIÓN 2: SECTOR CRIOGÉNICO",
        subtitle: "Rescate de Científicos Cautivos",
        briefing: "Tres científicos del laboratorio están encerrados en cápsulas criogénicas por mecas pesados. Desactiva los campos de éxtasis con [E] y rescátalos.",
        requiredKills: 8,
        requiredRescues: 3,
        civilianPositions: [
          { x: -18, y: 0.5, z: -32 },
          { x: 0,   y: 0.5, z: -55 },
          { x: 22,  y: 0.5, z: -48 }
        ],
        rewardCredits: 2500
      },
      {
        id: 3,
        title: "MISIÓN 3: EL TITÁN DE ARES",
        subtitle: "Evacuación Final y Juicio Cibernético",
        briefing: "El Mecha Comandante ARES-9 ha descendido sobre el patio central. Rescata a los últimos 2 civiles VIP y destruye al pelotón blindado.",
        requiredKills: 12,
        requiredRescues: 2,
        civilianPositions: [
          { x: -15, y: 0.5, z: -60 },
          { x: 15,  y: 0.5, z: -60 }
        ],
        rewardCredits: 4000
      }
    ];

    this.killsCount = 0;
    this.rescuesCount = 0;
    this.missionTimer = 0;
    this.timeDifficultyTier = 0;
  }

  // Generación infinita de misiones procedurales
  getCurrentMission() {
    if (this.currentMissionIndex < this.baseMissions.length) {
      return this.baseMissions[this.currentMissionIndex];
    }

    // Misión generada proceduralmente para campaña infinita
    const lvl = this.currentMissionIndex + 1;
    const sectorCodes = ["OMEGA", "DELTA", "GOLIAT", "CYBER-NODO", "REACTOR NEUTRÓN", "HORIZONTE"];
    const code = sectorCodes[(lvl - 4) % sectorCodes.length];

    const numCivilians = Math.min(5, 2 + Math.floor((lvl - 3) * 0.5));
    const civilianPositions = [];

    const potentialSpots = [
      { x: -22, y: 0.5, z: -30 },
      { x: 22,  y: 0.5, z: -30 },
      { x: -15, y: 0.5, z: -55 },
      { x: 15,  y: 0.5, z: -55 },
      { x: 0,   y: 0.5, z: -70 },
      { x: -28, y: 0.5, z: -75 },
      { x: 28,  y: 0.5, z: -75 }
    ];

    for (let i = 0; i < numCivilians; i++) {
      civilianPositions.push(potentialSpots[i % potentialSpots.length]);
    }

    return {
      id: lvl,
      title: `MISIÓN ${lvl}: SECTOR ${code}`,
      subtitle: `Asalto Infinito de Contención de Robots Nivel ${lvl}`,
      briefing: `Alerta roja en el Sector ${code}. Células robóticas de combate han apresado a ${numCivilians} rehenes civiles. Elimina a las tropas enemigas y salva a los civiles antes de que agoten tu blindaje.`,
      requiredKills: 10 + (lvl - 3) * 3,
      requiredRescues: numCivilians,
      civilianPositions: civilianPositions,
      rewardCredits: 3000 + lvl * 500
    };
  }

  startMission(missionIndex = 0) {
    this.active = true;
    this.currentMissionIndex = missionIndex;
    const m = this.getCurrentMission();

    this.killsCount = 0;
    this.rescuesCount = 0;
    this.missionTimer = 0;
    this.timeDifficultyTier = 0;

    this.soldierManager.start(this.currentMissionIndex + 1);
    this.soldierManager.soldiersRequiredForNextLevel = m.requiredKills;

    // Spawneo de civiles de esta misión
    m.civilianPositions.forEach((pos, idx) => {
      this.soldierManager.spawnCivilian(new THREE.Vector3(pos.x, pos.y, pos.z), idx + 1);
    });

    this.updateStoryHUD();
  }

  stop() {
    this.active = false;
  }

  // Escalado de dificultad continuo por tiempo (cada 25s)
  update(delta) {
    if (!this.active) return;
    this.missionTimer += delta;

    // Cada 25 segundos la dificultad aumenta automáticamente
    const newTier = Math.floor(this.missionTimer / 25);
    if (newTier > this.timeDifficultyTier) {
      this.timeDifficultyTier = newTier;
      this.escalateMissionDifficulty();
    }
  }

  escalateMissionDifficulty() {
    // Soldados apuntan más rápido y disparan con mayor agresividad
    this.soldierManager.aimTimeBase = Math.max(0.65, this.soldierManager.aimTimeBase - 0.15);
    this.soldierManager.maxConcurrentEnemies = Math.min(10, this.soldierManager.maxConcurrentEnemies + 1);

    if (this.game) {
      this.game.showHitPopup(`¡ALERTA! DIFICULTAD SUBIENDO (TIER ${this.timeDifficultyTier + 1})`);
    }
    if (window.gameAudio) window.gameAudio.playRobotGlitchVoice();

    // Spawneo inmediato de un robot de refuerzo
    this.soldierManager.spawnSoldier();
  }

  onSoldierKilled() {
    if (!this.active) return;
    this.killsCount++;
    this.updateStoryHUD();
    this.checkMissionComplete();
  }

  onCivilianRescued() {
    if (!this.active) return;
    this.rescuesCount++;
    if (this.game.profileManager) {
      this.game.profileManager.addRescuedCivilian();
    }
    this.updateStoryHUD();
    this.checkMissionComplete();
  }

  checkMissionComplete() {
    const m = this.getCurrentMission();
    if (this.killsCount >= m.requiredKills && this.rescuesCount >= m.requiredRescues) {
      this.triggerMissionVictory();
    }
  }

  triggerMissionVictory() {
    this.active = false;
    if (document.exitPointerLock) document.exitPointerLock();

    if (window.gameAudio) window.gameAudio.playMissionSuccess();

    if (this.game.profileManager) {
      this.game.profileManager.addCompletedMission();
    }

    const m = this.getCurrentMission();

    this.game.victoryStreak++;
    const victoryMultiplier = 1.0 + (this.game.victoryStreak - 1) * 0.5;
    const baseReward = 200 + ((this.currentMissionIndex + 1) * 75);
    const totalEarnedCoins = Math.round(baseReward * victoryMultiplier);

    if (this.game.shopManager) {
      this.game.shopManager.addCoins(totalEarnedCoins);
    }

    const modal = document.getElementById("mission-complete-modal");
    if (modal) {
      document.getElementById("mc-mission-title").innerText = m.title;
      document.getElementById("mc-kills").innerText = `${this.killsCount} / ${m.requiredKills}`;
      document.getElementById("mc-rescues").innerText = `${this.rescuesCount} / ${m.requiredRescues}`;
      document.getElementById("mc-credits").innerText = `+${totalEarnedCoins} 🪙 (Base ${baseReward} x ${victoryMultiplier.toFixed(1)} Mult. Racha 🔥)`;

      modal.classList.remove("hidden");
    }
  }

  advanceNextMission() {
    document.getElementById("mission-complete-modal").classList.add("hidden");
    this.currentMissionIndex++;
    this.startMission(this.currentMissionIndex);

    // Aplicar el bioma correspondiente a la nueva misión
    if (this.game) {
      this.game.applyEnvironmentTheme(this.currentMissionIndex + 1);
      if (this.game.pointerLockEnabled) {
        this.game.canvas.requestPointerLock();
      }
    }
  }

  updateStoryHUD() {
    const m = this.getCurrentMission();
    const tracker = document.getElementById("story-tracker-panel");
    if (!tracker) return;

    tracker.classList.remove("hidden");
    document.getElementById("story-mission-name").innerText = m.title;
    document.getElementById("story-obj-kills").innerText = `Robots abatidos: ${this.killsCount} / ${m.requiredKills}`;
    document.getElementById("story-obj-rescues").innerText = `Civiles rescatados: ${this.rescuesCount} / ${m.requiredRescues}`;
  }
}

window.StoryModeManager = StoryModeManager;
