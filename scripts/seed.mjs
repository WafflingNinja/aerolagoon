import { admin } from './test-project.mjs'
import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
const file = '.env.demo.local'
if (!existsSync(file))
  writeFileSync(file, `DEMO_PASSWORD=${randomBytes(30).toString('base64url')}A7!\n`, {
    flag: 'wx',
    mode: 0o600,
  })
const { DEMO_PASSWORD: password } = parseEnv(readFileSync(file, 'utf8'))
async function run(req) {
  const { error, data } = await req
  if (error) throw Error(`Seed failed: ${error.code || error.status}`)
  return data
}
const names = [
  'LagoonHost',
  'PixelFin',
  'SeaGlass',
  'MangoByte',
  'BlueOrbit',
  'VistaBloom',
  'CloudSkipper',
  'CoralWave',
]
const ids = []
for (const [i, username] of names.entries()) {
  const profile = await run(
    admin.from('profiles').select('id,demo').eq('username', username).maybeSingle(),
  )
  if (profile && !profile.demo) throw Error('Seed name belongs to a non-demo user. Stopping.')
  const id =
    profile?.id ||
    (
      await run(
        admin.auth.admin.createUser({
          email: `${username}@example.com`,
          password,
          email_confirm: true,
          user_metadata: { username },
        }),
      )
    ).user.id
  if (!profile)
    await run(
      admin
        .from('profiles')
        .update({
          demo: true,
          role: i === 0 ? 'admin' : i === 1 ? 'moderator' : 'member',
          avatar: ['globe', 'clownfish', 'drop', 'fish', 'buddy', 'clover', 'dolphin', 'heart'][i],
          bio: 'Demonstration member of AeroLagoon. I collect glossy desktop themes.',
        })
        .eq('id', id),
    )
  ids.push(id)
}
const topics = [
  [
    'Hello from the coast',
    'I got here through an old desktop customization forum. How did you find this place?',
  ],
  ['What was your first screen name?', 'Mine had three underscores and a dolphin.'],
  ['Welcome to AeroLagoon', 'Please credit the artists when you share a wallpaper.'],
  ['Community wallpaper weekend', 'This month’s theme is water reflections.'],
  ['Show us your desktop', 'Share the little details that make your setup yours.'],
  [
    'Your favourite interface sounds',
    'I still remember the soft click when a new conversation appeared.',
  ],
  [
    'Why did everything look so shiny?',
    'Was it the monitors, the new graphics cards or just optimism?',
  ],
  ['Aero in the wild', 'I spotted a bubble-covered water dispenser at the train station.'],
  ['The little things in Vista', 'I miss watching the progress bar light up as it filled.'],
  ['Favourite desktop gadgets', 'The clock was always the first thing I moved.'],
  ['Bring back personal homepages', 'What would you put in your sidebar?'],
  ['Remember guestbooks?', 'Leave a little greeting like it’s 2005.'],
  ['Glass panels on KDE', 'What opacity do you use for a readable taskbar?'],
  ['Building a matching icon set', 'I’m trying to keep my highlights at the same angle.'],
  ['Best translucent handheld', 'Which shell colour would you pick?'],
  ['Keeping a family PC alive', 'I found our old tower while moving. What would you save first?'],
  ['Drawing a soap bubble', 'A thin pink edge makes all the difference.'],
  ['Ambient sounds for a rainy day', 'I’m mixing a loop of waves and a distant city.'],
  ['What are you listening to?', 'I dug out a CD wallet full of handwritten playlists.'],
  ['The aquarium thread', 'Tell us about the fish on your desktop or in your tank.'],
]
const replies = [
  'That reminds me of our first shared computer.',
  'I still have a screenshot somewhere. I’ll look for it.',
  'A little blue and green makes me feel at home.',
  'I would love to see more of this here.',
  'I used to spend weekends trying out different themes.',
  'This just brought back a memory of my school computer lab.',
  'Adding this to my scrapbook!',
  'My favourite part is seeing how everyone makes it their own.',
]
const stamp = (n) => new Date(Date.now() - n * 60000).toISOString()
for (const [i, [title, body]] of topics.entries()) {
  const author = ids[i === 2 || i === 3 ? 0 : i % 8],
    age = (20 - i) * 42
  if (
    (await run(admin.from('threads').select('id').eq('author', author).eq('title', title))).length
  )
    continue
  const { id } = await run(
    admin
      .from('threads')
      .insert({
        board_id: Math.floor(i / 2) + 1,
        title,
        author,
        description: 'Demonstration discussion',
        created_at: stamp(age),
        last_post_at: stamp(age - 31),
      })
      .select('id')
      .single(),
  )
  const posts = await run(
    admin
      .from('posts')
      .insert(
        [0, 1, 2, 3].map((j) => ({
          thread_id: id,
          author: j ? ids[(i + j) % 8] : author,
          op: j === 0,
          body: j ? replies[(i + j) % 8] : body,
          created_at: stamp(age - j * 10),
        })),
      )
      .select('id'),
  )
  await run(
    admin
      .from('reactions')
      .insert(
        posts.map((p, j) => ({
          post_id: p.id,
          user_id: ids[(i + j + 2) % 8],
          kind: ['bubble', 'star', 'heart', 'clover'][j],
        })),
      ),
  )
}
if (!(await run(admin.from('shouts').select('id').in('author', ids).limit(1))).length)
  await run(
    admin
      .from('shouts')
      .insert(
        [
          'Hello, lagoon!',
          'Anyone working on a new theme?',
          'I’m trying a sunset palette.',
          'That sounds lovely 🌅',
          'New wallpaper thread is up!',
          'See you at the aquarium 🐠',
        ].map((body, i) => ({ author: ids[i + 1], body, created_at: stamp(42 - i * 6) })),
      ),
  )
for (const i of [1, 3]) {
  const pair = [ids[0], ids[i]].sort().join(':')
  if ((await run(admin.from('conversations').select().eq('pair', pair))).length) continue
  const { id } = await run(admin.from('conversations').insert({ pair }).select().single())
  await run(
    admin
      .from('conversation_members')
      .insert([0, i].map((n) => ({ conversation_id: id, user_id: ids[n] }))),
  )
  await run(
    admin
      .from('messages')
      .insert(
        [0, i].map((n, k) => ({
          conversation_id: id,
          sender: ids[n],
          body: k
            ? 'Yes! I’m bringing a cloud illustration.'
            : 'Are you joining the wallpaper weekend?',
          created_at: stamp(15 - k * 5),
        })),
      ),
  )
}
if (!(await run(admin.from('reports').select('id').eq('reporter', ids[2]))).length)
  await run(
    admin
      .from('reports')
      .insert({
        reporter: ids[2],
        kind: 'member',
        target: ids[3],
        reason: 'Demonstration report for moderator training.',
      }),
  )
console.log(
  'Test-only demonstration seed complete. Credentials stay in the ignored demo environment file.',
)
