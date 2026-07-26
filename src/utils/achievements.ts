type Achievement = {
  level: number;
  title: string;
};

const ACHIEVEMENTS: Achievement[] = [
  { level: 1, title: "Novice Scholar" },
  { level: 2, title: "Page of the Archive" },
  { level: 5, title: "Apprentice Raider" },
  { level: 7, title: "Tome Seeker" },
  { level: 10, title: "Dungeon Delver" },
  { level: 12, title: "Lorekeeper" },
  { level: 15, title: "Arcane Scholar" },
  { level: 20, title: "Champion of the Archive" },
  { level: 25, title: "Shadowmancer" },
  { level: 30, title: "Elder Raider" },
  { level: 40, title: "Grand Archivist" },
  { level: 50, title: "Legendary Scholar" }
];

export function getAchievementTitle(level: number): string {
  const reached = ACHIEVEMENTS.filter((a) => level >= a.level);
  return reached.length > 0 ? reached[reached.length - 1].title : ACHIEVEMENTS[0].title;
}

export function getNextAchievement(level: number): Achievement | null {
  return ACHIEVEMENTS.find((a) => a.level > level) ?? null;
}
