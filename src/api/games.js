import { db, get } from './client'
import { rpc } from './forum'
// A round is started on the server so the database can time it. Returns null for guests.
export const startRound = (game) => rpc('start_game', { p_game: game })
export const submitRound = (session, score) =>
  rpc('submit_score', { p_session: session, p_score: score })
// Top ten best scores for a game, or today's for the daily puzzle.
export const leaderboard = (game, daily = false) =>
  get(
    db
      .from(daily ? 'game_daily' : 'game_leaderboard')
      .select('user_id,username,avatar,role,score,day')
      .eq('game', game)
      .order('score', { ascending: false })
      .order('created_at')
      .limit(10),
  )
// One member's best score in each game, for profiles: one request, not one per game.
export async function memberBests(userId) {
  const rows = await get(db.from('game_leaderboard').select('game,score').eq('user_id', userId))
  return Object.fromEntries(rows.map((r) => [r.game, r.score]))
}
export const profileStyle = (userId) =>
  get(db.from('profile_styles').select().eq('user_id', userId).maybeSingle())
export const saveProfileStyle = ({ banner, accent, mood, sections, showcase }) =>
  rpc('edit_profile_style', {
    p_banner: banner,
    p_accent: accent,
    p_mood: mood,
    p_sections: sections,
    p_showcase: showcase || null,
  })
