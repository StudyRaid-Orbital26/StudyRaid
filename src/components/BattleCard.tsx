import { Image, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import type { Boss } from "../types/raid";
import { BossHealthBar } from "./BossHealthBar";

const raidScenes: Record<Boss["spriteKey"], number> = {
  "assignment-wraith": require("../../assets/raid-scenes/assignment-wraith.png"),
  "deadline-goblin": require("../../assets/raid-scenes/deadline-goblin.png"),
  "exam-dragon": require("../../assets/raid-scenes/exam-dragon.png"),
  "focus-phantom": require("../../assets/raid-scenes/focus-phantom.png"),
  "slime-king": require("../../assets/raid-scenes/slime-king.png")
};
const partyTitanScene = require("../../assets/raid-scenes/party-titan.png");
const yellowLantern = require("../../assets/ui/yellow-lantern.png");

type CooperativeBossDisplay = {
  name: string;
  currentHp?: number;
  maxHp?: number;
};

type BattleCardProps = {
  boss: Boss;
  bossRemainingHp: number;
  cooperativeBoss?: CooperativeBossDisplay | null;
};

export function BattleCard({ boss, bossRemainingHp, cooperativeBoss = null }: BattleCardProps) {
  const isCooperative = cooperativeBoss !== null;
  const displayedMaxHp = cooperativeBoss?.maxHp ?? boss.maxHp;
  const displayedCurrentHp = cooperativeBoss?.currentHp ?? bossRemainingHp;

  return (
    <View style={styles.raidShell}>
      <View style={styles.titleSlab}>
        <View style={styles.titleAccent}>
          <Image resizeMode="contain" source={yellowLantern} style={styles.titleLantern} />
        </View>
        <View style={styles.titleCenter}>
          <Text style={styles.raidTitle}>{isCooperative ? "Cooperative Raid" : "Solo Raid"}</Text>
          <Text style={styles.bossName}>{cooperativeBoss?.name ?? boss.name}</Text>
        </View>
        <View style={styles.titleAccent}>
          <Image resizeMode="contain" source={yellowLantern} style={styles.titleLantern} />
        </View>
      </View>

      <View style={styles.hpSlab}>
        <View style={styles.skullBadge}>
          <Text style={styles.skullText}>{isCooperative ? "T" : boss.emoji}</Text>
        </View>
        <View style={styles.hpContent}>
          <BossHealthBar currentHp={displayedCurrentHp} maxHp={displayedMaxHp} />
        </View>
      </View>

      <View style={styles.sceneShell}>
        <View style={styles.sceneTopRail}>
          <FrameBlock size="small" />
          <FrameBlock size="medium" />
          <FrameBlock size="wide" />
          <FrameBlock size="medium" />
          <FrameBlock size="small" />
        </View>

        <View style={styles.sceneFrame}>
          <View style={styles.scene}>
            <Image resizeMode="cover" source={isCooperative ? partyTitanScene : raidScenes[boss.spriteKey]} style={styles.sceneArtwork} />
            <View style={styles.difficultyBadge}>
              <Text style={styles.difficultyText}>{isCooperative ? "Party Focus" : `Difficulty: ${boss.difficultyLabel}`}</Text>
            </View>
          </View>
        </View>

        <View style={styles.sceneTopRail}>
          <FrameBlock size="small" />
          <FrameBlock size="medium" />
          <FrameBlock size="wide" />
          <FrameBlock size="medium" />
          <FrameBlock size="small" />
        </View>
      </View>
    </View>
  );
}

function FrameBlock({ size }: { size: "small" | "medium" | "wide" }) {
  return (
    <View
      style={[
        styles.frameBlock,
        size === "small" && styles.frameBlockSmall,
        size === "medium" && styles.frameBlockMedium,
        size === "wide" && styles.frameBlockWide
      ]}
    />
  );
}

const stone = "#263241";
const stoneDark = "#111827";
const stoneMid = "#334155";
const stoneLight = "#64748b";
const brass = "#d99b32";

const styles = StyleSheet.create({
  raidShell: {
    backgroundColor: stoneDark,
    borderColor: stoneLight,
    borderRadius: 8,
    borderWidth: 1,
    elevation: 3,
    gap: 10,
    padding: 10,
    shadowColor: "#020617",
    shadowOffset: { height: 3, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8
  },
  titleSlab: {
    alignItems: "center",
    backgroundColor: stone,
    borderColor: stoneLight,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 78,
    padding: 8
  },
  titleAccent: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderColor: "#64748b",
    borderRadius: 8,
    borderWidth: 1,
    height: 82,
    justifyContent: "center",
    overflow: "hidden",
    width: 62
  },
  titleLantern: {
    height: 88,
    width: 58
  },
  titleCenter: {
    alignItems: "center",
    flex: 1
  },
  raidTitle: {
    color: "#f8f3df",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 0,
    lineHeight: 34,
    textAlign: "center"
  },
  bossName: {
    color: "#c7d2fe",
    fontSize: 13,
    fontWeight: "900",
    marginTop: 3,
    textAlign: "center",
    textTransform: "uppercase"
  },
  hpSlab: {
    alignItems: "center",
    backgroundColor: "#0f172a",
    borderColor: stoneLight,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 10
  },
  skullBadge: {
    alignItems: "center",
    backgroundColor: "#7f1d1d",
    borderColor: brass,
    borderRadius: 8,
    borderWidth: 2,
    height: 42,
    justifyContent: "center",
    width: 42
  },
  skullText: {
    color: "#fee2e2",
    fontSize: 18,
    fontWeight: "900"
  },
  hpContent: {
    flex: 1
  },
  sceneShell: {
    backgroundColor: "#0b1120",
    borderColor: stoneLight,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
    padding: 5
  },
  sceneTopRail: {
    flexDirection: "row",
    gap: 5,
    height: 12
  },
  frameBlock: {
    backgroundColor: stoneMid,
    borderColor: "#1f2937",
    borderRadius: 2,
    borderWidth: 1
  },
  frameBlockSmall: {
    width: 22
  },
  frameBlockMedium: {
    width: 52
  },
  frameBlockWide: {
    flex: 1
  },
  sceneFrame: {
    borderColor: "#0f172a",
    borderRadius: 8,
    borderWidth: 2,
    overflow: "hidden"
  },
  scene: {
    aspectRatio: 16 / 9,
    backgroundColor: colors.navy,
    justifyContent: "flex-start",
    overflow: "hidden",
    position: "relative",
    width: "100%"
  },
  sceneArtwork: {
    ...StyleSheet.absoluteFillObject,
    height: "100%",
    width: "100%"
  },
  difficultyBadge: {
    alignSelf: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.92)",
    borderColor: brass,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 10,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  difficultyText: {
    color: "#f8f3df",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase"
  }
});
