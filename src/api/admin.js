import { db, get } from './client'
import { rpc, slice } from './forum'
export const moderate = (action, target, detail = '', until = null) =>
  rpc('moderate', {
    action,
    target: String(target),
    detail: String(detail),
    ...(until ? { until } : {}),
  })
export const manage = (action, item, fields) => rpc('manage', { action, item, fields })
export async function dashboard(tab, page) {
  const [reports, bans] = await Promise.all(
    ['reports', 'bans'].map(async (table) => {
      let q = db.from(table).select('*', { head: true, count: 'exact' })
      if (table === 'reports') q = q.eq('state', 'pending')
      const { count, error } = await q
      if (error) throw error
      return count
    }),
  )
  const table = {
    reports: 'reports',
    bans: 'bans',
    activity: 'moderation_logs',
    deleted: 'recycle_bin',
    members: 'members',
  }[tab]
  const rows = table
    ? await slice(
        db
          .from(table)
          .select(
            tab === 'bans'
              ? '*,profiles!bans_user_id_fkey(username)'
              : tab === 'activity'
                ? '*,profiles(username)'
                : '*',
          )
          .order(tab === 'deleted' ? 'deleted_at' : 'created_at', { ascending: false }),
        page,
      )
    : []
  return { reports, bans, rows }
}
