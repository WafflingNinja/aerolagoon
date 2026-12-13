import { it, expect } from 'vitest'
import { RESERVED, USERNAME } from '../src/lib/validate'
// Mirrors the reserved-name rule in internal.signup(), so people see the reason before submitting.
it('reserves official and bot-like usernames', () => {
  for (const name of [
    'AeroLagoon',
    'aerolagoon_fan',
    'LagoonTeam',
    'Lagoon_Team',
    'HelperBot',
    'lagoon_bot_2',
    'BOT9',
  ])
    expect(RESERVED.test(name), name).toBe(true)
  for (const name of ['Botanist', 'robotics_fan', 'Lagoonie', 'Aero_Fan', 'Bottle'])
    expect(RESERVED.test(name) || !USERNAME.test(name), name).toBe(false)
})
