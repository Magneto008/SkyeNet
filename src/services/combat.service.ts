import type { CreatureData } from "../data/creatures.js";
import type { TotalStats } from "./equipment.service.js";
import { randomInt } from "./loot.service.js";

export interface BattleRound {
  round: number;
  playerDamage: number;
  enemyDamage: number;
  isCrit: boolean;
  blocked: boolean;
  playerHpAfter: number;
  enemyHpAfter: number;
}

export interface BattleResult {
  won: boolean;
  savedByShield: boolean;
  rounds: BattleRound[];
  finalPlayerHp: number;
  totalDamageDealt: number;
  totalDamageTaken: number;
  moraReward: number;
  moraLost: number;
  xpReward: number;
}

const MAX_ROUNDS = 12;

/**
 * Pure, deterministic-friendly turn-by-turn combat simulator.
 * Respects defense, crits, shield block, companion bonuses, and life_shield.
 */
export function simulateBattle(
  playerHp: number,
  playerWallet: number,
  stats: TotalStats,
  creature: CreatureData,
  lifeShieldActive: boolean,
  rng: () => number = Math.random,
): BattleResult {
  let currentPlayerHp = Math.max(1, playerHp);
  let currentEnemyHp = creature.maxHealth;
  let totalDamageDealt = 0;
  let totalDamageTaken = 0;
  const rounds: BattleRound[] = [];

  for (let round = 1; round <= MAX_ROUNDS; round++) {
    // Player strikes
    const isCrit = rng() * 100 < stats.critChance;
    const variance = 0.85 + rng() * 0.3;
    let playerDamage = Math.max(
      2,
      Math.round((stats.attack - creature.defense * 0.5) * variance),
    );
    if (isCrit) playerDamage = Math.round(playerDamage * 1.6);

    currentEnemyHp = Math.max(0, currentEnemyHp - playerDamage);
    totalDamageDealt += playerDamage;

    if (currentEnemyHp <= 0) {
      rounds.push({
        round,
        playerDamage,
        enemyDamage: 0,
        isCrit,
        blocked: false,
        playerHpAfter: currentPlayerHp,
        enemyHpAfter: 0,
      });
      break;
    }

    // Creature strikes back
    const blocked = rng() * 100 < stats.blockChance;
    const enemyVariance = 0.85 + rng() * 0.3;
    let enemyDamage = Math.max(
      1,
      Math.round((creature.attack - stats.defense * 0.6) * enemyVariance),
    );
    if (blocked) enemyDamage = Math.max(1, Math.floor(enemyDamage * 0.45));

    currentPlayerHp = Math.max(0, currentPlayerHp - enemyDamage);
    totalDamageTaken += enemyDamage;

    rounds.push({
      round,
      playerDamage,
      enemyDamage,
      isCrit,
      blocked,
      playerHpAfter: currentPlayerHp,
      enemyHpAfter: currentEnemyHp,
    });

    if (currentPlayerHp <= 0) break;
  }

  const won = currentEnemyHp <= 0 && currentPlayerHp > 0;

  if (won) {
    const baseMora = randomInt(creature.moraMin, creature.moraMax);
    const moraReward = Math.round(baseMora * (1 + stats.moraPercent / 100));
    return {
      won: true,
      savedByShield: false,
      rounds,
      finalPlayerHp: currentPlayerHp,
      totalDamageDealt,
      totalDamageTaken,
      moraReward,
      moraLost: 0,
      xpReward: creature.xpReward,
    };
  }

  if (lifeShieldActive) {
    return {
      won: false,
      savedByShield: true,
      rounds,
      finalPlayerHp: Math.max(1, currentPlayerHp),
      totalDamageDealt,
      totalDamageTaken,
      moraReward: 0,
      moraLost: 0,
      xpReward: Math.round(creature.xpReward * 0.25),
    };
  }

  const moraLost = Math.min(
    playerWallet,
    Math.max(25, Math.round(playerWallet * 0.1)),
  );

  return {
    won: false,
    savedByShield: false,
    rounds,
    finalPlayerHp: currentPlayerHp,
    totalDamageDealt,
    totalDamageTaken,
    moraReward: 0,
    moraLost,
    xpReward: Math.round(creature.xpReward * 0.15),
  };
}
