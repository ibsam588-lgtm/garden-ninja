/// Information shown before the engine starts a zero-based level.
class PathLevel {
  const PathLevel._(
    this.chapterName,
    this.seconds,
    this.kind,
    this.name,
    this.task,
  );

  final String chapterName;
  final int seconds;
  final int kind;
  final String name;
  final String task;
}

/// Matches assets/wild_path/game.js. The catalog parity test checks every entry.
PathLevel pathLevel(int index) {
  final (kind, name, task) = _missions[index];
  final (chapter, seconds) = _chapters[index ~/ 10];
  return PathLevel._(chapter, seconds, kind, name, task);
}

const _chapters = [
  ('First Light', 60),
  ('Afterglow', 58),
  ('The Crossing', 55),
  ('Hidden Paths', 52),
  ('Sky Gardens', 49),
  ('Eclipse', 47),
  ('Sun Temple', 46),
  ('Moonlit Maze', 45),
  ('Starfall', 44),
  ('The Crown', 43),
];

const _missions = [
  // First Light
  (0, 'Bamboo Dash', 'Jump the weeds'),
  (1, 'Leaf Volley', 'Aim a leaf blade'),
  (2, 'Bamboo Spring', 'Turn water pipes'),
  (3, 'Night Watch', 'Sneak past the eye'),
  (4, 'Thornjaw', 'Parry the thorns'),
  (5, 'Golden Current', 'Ride a giant koi'),
  (6, 'Lotus Echo', 'Recall the blooms'),
  (7, 'Seed Slide', 'Draw a vine ramp'),
  (8, 'Sakura Siege', 'Defend the tree'),
  (9, 'Sun Dragon', 'Fly and fire'),
  // Afterglow
  (5, 'Lantern Trail', 'Trace the shoal'),
  (6, 'Backflow', 'Play in reverse'),
  (8, 'Thorn Armor', 'Cut the knots'),
  (1, 'Mirror Moss', 'Bank your shot'),
  (4, 'Lock & Thorn', 'Break golden locks'),
  (0, 'Thorn Towers', 'Double jump'),
  (3, 'False Alarm', 'Read short glances'),
  (2, 'Twin Petals', 'Split the flow'),
  (7, 'Briar Bend', 'Bend round thorns'),
  (9, 'Thorn Coil', 'Evade thorn pillars'),
  // The Crossing
  (3, 'Leaf Cloak', 'Hide in foliage'),
  (7, 'Double Harvest', 'Grow two plants'),
  (1, 'Lotus Guard', 'Spare the flowers'),
  (5, 'Whorl Crossing', 'Dodge the vortex'),
  (4, 'New Growth', 'Cut regrown vines'),
  (9, 'Frost Breath', 'Dodge icicles'),
  (6, 'Drifting Blooms', 'Track moving pads'),
  (2, 'Parallel Springs', 'Join two streams'),
  (0, 'Canopy Run', 'Duck under vines'),
  (8, 'Golden Chain', 'Slice in pairs'),
  // Hidden Paths
  (6, 'Thorn Lure', 'Ignore the decoy'),
  (1, 'Split Shell', 'Break the shells'),
  (0, 'Broken Boughs', 'Leap over gaps'),
  (8, 'Wild Seeds', 'Spare sunflowers'),
  (4, 'Double Volley', 'Repel twin shots'),
  (9, 'Skybreaker', 'Escape the dive'),
  (5, 'Pearl Dive', 'Find hidden fry'),
  (2, 'Twin Gears', 'Rotate gear pairs'),
  (3, 'Twin Watchers', 'Evade two eyes'),
  (7, 'Moving Beds', 'Aim at moving pots'),
  // Sky Gardens
  (7, 'Sun Rings', 'Thread the hoop'),
  (2, 'Hanging Gardens', 'Feed three blooms'),
  (3, 'Moon Mist', 'Cross the mist'),
  (0, 'Spring Flight', 'Ride spring flowers'),
  (4, 'Healing Rain', 'Spare blue drops'),
  (8, 'Frost Circle', 'Draw a frost loop'),
  (1, 'Twin Roots', 'Link two targets'),
  (5, 'Lotus Ferry', 'Ferry two at a time'),
  (6, 'Mirror Pond', 'Mirror the signals'),
  (9, 'Twin Suns', 'Chase the jewel'),
  // Eclipse
  (8, 'Last Blossom', 'Adapt each wave'),
  (5, 'Tide Chase', 'Guide the shoal'),
  (0, 'Gale Chase', 'Beat the wind'),
  (2, 'Waterwheel', 'Fill all four pots'),
  (6, 'Midnight Wheel', 'Reverse the wheel'),
  (1, 'Queen’s Thorns', 'Hunt the queen'),
  (7, 'Golden Orchard', 'Plant three seeds'),
  (3, 'Silent Steps', 'Escape unseen'),
  (4, 'Wild Heart', 'Strike three seams'),
  (9, 'Last Eclipse', 'Survive the storm'),
  // Sun Temple
  (1, 'Two Bounces', 'Bank twice'),
  (5, 'Twin Docks', 'Alternate docks'),
  (3, 'Lantern Patrol', 'Dodge moving lights'),
  (8, 'Petal Order', 'Cut in number order'),
  (4, 'Iron Thorns', 'Wait for gold thorns'),
  (7, 'Twin Hoops', 'Thread two hoops'),
  (0, 'Spore Rush', 'Dodge rising spores'),
  (6, 'Double Beat', 'Repeat double flashes'),
  (2, 'Backspin', 'Turn red gears left'),
  (9, 'Solar Flares', 'Evade twin beams'),
  // Moonlit Maze
  (7, 'Thorn Maze', 'Weave past thorns'),
  (0, 'Jade Gates', 'Jump through rings'),
  (2, 'Gear Garden', 'Match paired gears'),
  (3, 'Sleeping Gates', 'Hide to open gates'),
  (5, 'Night Fishing', 'Chase the pearl'),
  (9, 'Moon Rift', 'Find the moon gate'),
  (6, 'Sunset Mirror', 'Mirror in reverse'),
  (8, 'Root Circuit', 'Link three weeds'),
  (1, 'Warden Order', 'Follow the numbers'),
  (4, 'Icebound Vines', 'Crack frozen knots'),
  // Starfall
  (6, 'Opposite Orbit', 'Tap across the pond'),
  (3, 'Cloud Sprint', 'Ride drifting cover'),
  (8, 'Bark Breaker', 'Break double shells'),
  (0, 'Cloud Steps', 'Leap floating steps'),
  (1, 'Prism Guard', 'Bank past flowers'),
  (4, 'Spiral Heart', 'Track the heart'),
  (2, 'Dry Stones', 'Avoid leaking water'),
  (5, 'Crosscurrent', 'Ride the current'),
  (7, 'Wandering Rings', 'Catch moving hoops'),
  (9, 'Star Orchard', 'Catch power petals'),
  // The Crown
  (2, 'Canal Crown', 'Power both gardens'),
  (0, 'Thorn Relay', 'Clear the gauntlet'),
  (7, 'Sunfall Orchard', 'Link all three rings'),
  (5, 'Koi Festival', 'Escort two schools'),
  (6, 'Echo Master', 'Read each new rule'),
  (8, 'Bloom Tempest', 'Defend a vortex'),
  (3, 'Ghost Passage', 'Outrun the patrol'),
  (1, 'Briar Crown', 'Break twin guards'),
  (4, 'Feral Crown', 'Master every parry'),
  (9, 'Dragon Crown', 'Beat all three forms'),
];
