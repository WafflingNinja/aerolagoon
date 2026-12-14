// The minigames, and the score limits the database also checks (internal.plausible_score in
// supabase/migrations/20261215000100_customization_and_games.sql). Keep both in step.
export const GAME_INFO = {
  glide: {
    name: 'Lagoon Glide',
    icon: 'dolphin',
    blurb: 'Steer a dolphin through the lagoon. Catch bubbles, dodge the jellyfish.',
    controls: 'Arrow keys or W and S to swim. On touch screens, drag up and down.',
  },
  pop: {
    name: 'Pop Rush',
    icon: 'drop',
    blurb: 'Thirty seconds of bubbles. Chain pops for a combo, steer clear of urchins.',
    controls: 'Click or tap bubbles. Golden ones are worth five times as much.',
  },
  shells: {
    name: 'Shell Match',
    icon: 'clownfish',
    blurb: 'Turn over shells two at a time and find every pair in as few moves as you can.',
    controls: 'Click or tap a shell, or move with Tab and press Enter.',
  },
  bloom: {
    name: 'Daily Bloom',
    icon: 'clover',
    daily: true,
    blurb: 'One lily pond puzzle a day, the same for everyone. Make every flower bloom.',
    controls: 'A lily flips itself and its four neighbours. Use as few moves as you can.',
  },
}
export const GAME_IDS = Object.keys(GAME_INFO)

// Highest possible score for a round of a given length, in milliseconds.
export function maxScore(game, ms) {
  switch (game) {
    case 'glide':
      return ms >= 1000 ? Math.floor(30 + (ms / 1000) * 60) : -1
    case 'pop':
      return ms >= 25000 ? 4000 : -1
    case 'shells':
      return ms >= 6000 ? 1000 : -1
    case 'bloom':
      return ms >= 2000 ? 1000 : -1
    default:
      return -1
  }
}
export const plausible = (game, score, ms) =>
  Number.isInteger(score) && score >= 0 && score <= maxScore(game, ms)
