import { StyleSheet, View } from "react-native";

type DungeonRaidEmblemProps = {
  variant: "solo" | "party";
};

export function DungeonRaidEmblem({ variant }: DungeonRaidEmblemProps) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.tile, variant === "party" && styles.partyTile]}>
      <View style={styles.innerFrame}>
        <View style={[styles.floorPixel, styles.floorPixelTop]} />
        <View style={[styles.floorPixel, styles.floorPixelBottom]} />
        {variant === "solo" ? <PixelSword /> : <PixelGuildCrest />}
      </View>
      <View style={[styles.corner, styles.cornerTopLeft]} />
      <View style={[styles.corner, styles.cornerTopRight]} />
      <View style={[styles.corner, styles.cornerBottomLeft]} />
      <View style={[styles.corner, styles.cornerBottomRight]} />
    </View>
  );
}

function PixelSword() {
  return (
    <View style={styles.pixelCanvas}>
      <View style={[styles.ironDark, styles.swordTipShadow]} />
      <View style={[styles.ironLight, styles.swordTip]} />
      <View style={[styles.ironDark, styles.bladeShadowOne]} />
      <View style={[styles.ironLight, styles.bladeOne]} />
      <View style={[styles.ironDark, styles.bladeShadowTwo]} />
      <View style={[styles.ironLight, styles.bladeTwo]} />
      <View style={[styles.ironDark, styles.bladeShadowThree]} />
      <View style={[styles.ironLight, styles.bladeThree]} />
      <View style={[styles.bronze, styles.guardLeft]} />
      <View style={[styles.bronzeLight, styles.guardCenter]} />
      <View style={[styles.bronze, styles.guardRight]} />
      <View style={[styles.leather, styles.gripOne]} />
      <View style={[styles.leatherLight, styles.gripTwo]} />
      <View style={[styles.bronze, styles.pommel]} />
    </View>
  );
}

function PixelGuildCrest() {
  return (
    <View style={styles.pixelCanvas}>
      <View style={[styles.shieldBorder, styles.shieldTop]} />
      <View style={[styles.shieldBorder, styles.shieldLeft]} />
      <View style={[styles.shieldBorder, styles.shieldRight]} />
      <View style={[styles.shieldBorder, styles.shieldStep]} />
      <View style={[styles.shieldBorder, styles.shieldPoint]} />
      <View style={[styles.shieldFill, styles.shieldFace]} />
      <View style={[styles.shieldFillDark, styles.shieldFaceLower]} />
      <View style={[styles.guildStone, styles.guildBattlement]} />
      <View style={[styles.shieldFill, styles.battlementCutOne]} />
      <View style={[styles.shieldFill, styles.battlementCutTwo]} />
      <View style={[styles.guildStone, styles.guildTower]} />
      <View style={[styles.guildStoneLight, styles.guildWindow]} />
      <View style={[styles.guildDoor, styles.guildDoorShape]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: "#111820",
    borderColor: "#586675",
    borderRadius: 2,
    borderWidth: 3,
    height: 74,
    padding: 5,
    position: "relative",
    width: 74
  },
  partyTile: { borderColor: "#76664b" },
  innerFrame: {
    backgroundColor: "#202b36",
    borderColor: "#0a0f15",
    borderWidth: 2,
    flex: 1,
    overflow: "hidden",
    position: "relative"
  },
  floorPixel: { backgroundColor: "#293744", height: 9, position: "absolute", width: 18 },
  floorPixelTop: { right: 0, top: 0 },
  floorPixelBottom: { bottom: 0, left: 0 },
  corner: { backgroundColor: "#8995a1", height: 5, position: "absolute", width: 5 },
  cornerTopLeft: { left: 1, top: 1 },
  cornerTopRight: { right: 1, top: 1 },
  cornerBottomLeft: { bottom: 1, left: 1 },
  cornerBottomRight: { bottom: 1, right: 1 },
  pixelCanvas: { flex: 1, position: "relative" },
  ironLight: { backgroundColor: "#d8e0e3", height: 8, position: "absolute", width: 8 },
  ironDark: { backgroundColor: "#768896", height: 8, position: "absolute", width: 8 },
  bronze: { backgroundColor: "#8b6537", height: 8, position: "absolute", width: 8 },
  bronzeLight: { backgroundColor: "#bd9458", height: 8, position: "absolute", width: 8 },
  leather: { backgroundColor: "#4b2f26", height: 8, position: "absolute", width: 8 },
  leatherLight: { backgroundColor: "#704838", height: 8, position: "absolute", width: 8 },
  swordTipShadow: { left: 47, top: 5 },
  swordTip: { left: 43, top: 5 },
  bladeShadowOne: { left: 41, top: 11 },
  bladeOne: { left: 35, top: 11 },
  bladeShadowTwo: { left: 35, top: 17 },
  bladeTwo: { left: 29, top: 17 },
  bladeShadowThree: { left: 29, top: 23 },
  bladeThree: { left: 23, top: 23 },
  guardLeft: { left: 14, top: 25 },
  guardCenter: { left: 20, top: 31 },
  guardRight: { left: 26, top: 37 },
  gripOne: { left: 14, top: 37 },
  gripTwo: { left: 8, top: 43 },
  pommel: { left: 4, top: 50 },
  shieldBorder: { backgroundColor: "#927445", position: "absolute" },
  shieldFill: { backgroundColor: "#415769", position: "absolute" },
  shieldFillDark: { backgroundColor: "#304351", position: "absolute" },
  shieldTop: { height: 7, left: 10, top: 7, width: 40 },
  shieldLeft: { height: 32, left: 10, top: 13, width: 7 },
  shieldRight: { height: 32, left: 43, top: 13, width: 7 },
  shieldStep: { height: 7, left: 16, top: 44, width: 28 },
  shieldPoint: { height: 7, left: 23, top: 50, width: 14 },
  shieldFace: { height: 25, left: 17, top: 14, width: 26 },
  shieldFaceLower: { height: 6, left: 17, top: 39, width: 26 },
  guildStone: { backgroundColor: "#c3b089", position: "absolute" },
  guildStoneLight: { backgroundColor: "#e3d4ad", position: "absolute" },
  guildDoor: { backgroundColor: "#17232d", position: "absolute" },
  guildBattlement: { height: 8, left: 20, top: 17, width: 20 },
  battlementCutOne: { height: 4, left: 24, top: 17, width: 4 },
  battlementCutTwo: { height: 4, left: 32, top: 17, width: 4 },
  guildTower: { height: 20, left: 23, top: 23, width: 14 },
  guildWindow: { height: 5, left: 28, top: 26, width: 4 },
  guildDoorShape: { height: 8, left: 27, top: 35, width: 6 }
});
