import React from 'react'
import { Panel } from '../components/ui'
import { operator, LEGAL_DATE, MIN_AGE } from '../legal/operator'
import { PAGES, LINKS } from '../legal/pages'
import { to } from '../router'
import { DONATE, BITCOIN } from '../lib/donate'
export { PAGES, LINKS }
function Contact() {
  return operator.email ? (
    <a href={'mailto:' + operator.email}>{operator.email}</a>
  ) : (
    <>
      a private message to an administrator through <a href={to('compose')}>Lagoon Messenger</a>
    </>
  )
}
function Who() {
  return <b>{operator.name}</b>
}
function Privacy() {
  return (
    <>
      <p>
        This policy explains what personal data AeroLagoon collects, why, who receives it and what
        choices you have. The site is run by <Who /> (“we”, “us”), who decides how your data is
        used. Contact: <Contact />.
      </p>
      <h3>1. What we collect</h3>
      <table>
        <tbody>
          <tr>
            <th>Data</th>
            <th>Why we need it</th>
          </tr>
          <tr>
            <td>
              Email address, username and a password (stored only as a salted hash by our
              authentication provider; we cannot read it)
            </td>
            <td>To create your account, confirm your email, log you in and reset your password.</td>
          </tr>
          <tr>
            <td>Profile details you choose: avatar, biography, signature, status</td>
            <td>To show your profile to other members.</td>
          </tr>
          <tr>
            <td>
              Content you write: threads, posts, reactions, shouts, bookmarks, followed threads,
              reports
            </td>
            <td>To run the forum and moderate it.</td>
          </tr>
          <tr>
            <td>Private messages and notifications</td>
            <td>To deliver messages between members and alert you to activity.</td>
          </tr>
          <tr>
            <td>Presence: when you were last active and the status you picked</td>
            <td>To show who is online. Choose “Appear Offline” to hide it.</td>
          </tr>
          <tr>
            <td>Preferences: theme and sound</td>
            <td>To remember your settings.</td>
          </tr>
          <tr>
            <td>Acceptance record: the version of these terms you accepted and the time</td>
            <td>To show that you agreed when you registered.</td>
          </tr>
          <tr>
            <td>
              Technical data such as IP address, browser type and request times, created by our
              hosting and backend providers when you use the site
            </td>
            <td>To deliver the site, keep it secure and stop abuse.</td>
          </tr>
        </tbody>
      </table>
      <p>
        We do not use advertising or analytics tools, and we do not buy or build profiles of you.
        The only third-party content is the optional Lagoon Radio player, described below.
      </p>
      <h3>2. What other people can see</h3>
      <p>
        Your username, avatar, rank, status, join date, biography, signature, post counts and
        everything you post in the forums and shoutbox are visible to anyone who visits the site,
        including people who are not logged in. Do not post anything you want to keep private.
        Private messages are visible only to the members in the conversation. Your email address is
        never shown to other members. Staff can see reports and moderation records. Administrators
        with direct database access could technically read private messages; we only do so to
        investigate a report or to meet a legal duty.
      </p>
      <h3>3. Why we may use your data (legal bases)</h3>
      <ul>
        <li>
          <b>Contract:</b> to provide the account and forum features you asked for.
        </li>
        <li>
          <b>Legitimate interests:</b> to keep the community and the service secure, prevent spam
          and abuse and enforce our rules.
        </li>
        <li>
          <b>Legal obligation:</b> to answer lawful requests and keep records the law requires.
        </li>
      </ul>
      <p>We do not ask for consent for anything optional, so there is no consent to withdraw.</p>
      <h3>4. Who receives your data</h3>
      <ul>
        <li>
          <b>Supabase</b> hosts our database, authentication, realtime messages and login function,
          and sends confirmation and password reset emails for us.
        </li>
        <li>
          <b>GitHub Pages</b> serves the web pages. GitHub receives your IP address and browser
          details when you load the site.
        </li>
        <li>
          <b>Other websites:</b> images and links from other sites in posts are shown as links. Your
          browser contacts that site, and shows it your IP address, only if you open the link.
        </li>
        <li>
          <b>Cloudflare Turnstile</b>, when switched on, checks that a person and not a script is
          using the sign-up, log-in and password reset forms. Cloudflare receives your IP address
          and browser details when one of those forms loads.
        </li>
        {DONATE && (
          <li>
            <b>{DONATE.host}</b> handles donations, which are optional. Nothing is loaded from it
            unless you open the donation link. If you donate, you give your payment details to that
            platform under its own privacy policy, not to us. We may receive the name, email
            address, amount and message the platform passes on, and use them only to keep records of
            donations and to thank you.
          </li>
        )}
        {BITCOIN && (
          <li>
            <b>The Bitcoin network</b> carries Bitcoin donations, which go straight to our wallet
            with no company in between. Every Bitcoin payment is public and permanent: anyone can
            see the amount, the time and the sending address, and anyone who links that address to
            you can see your other payments from it. We learn who you are only if you tell us.
          </li>
        )}
        <li>
          <b>YouTube (Google):</b> Lagoon Radio plays music through YouTube&apos;s privacy-enhanced
          player. Nothing is loaded from YouTube until you press play. After that, Google receives
          your IP address and browser details and may store cookies or similar data under{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">
            Google&apos;s privacy policy
          </a>
          .
        </li>
        <li>
          <b>Authorities and professional advisers</b> where the law requires or to protect our
          rights.
        </li>
      </ul>
      <p>
        We do not sell your personal data and we do not share it for advertising. Our providers may
        process data outside your country, including in the United States. Where the law requires
        it, they rely on safeguards such as standard contractual clauses.
      </p>
      <h3>5. How long we keep it</h3>
      <ul>
        <li>Account data and your content stay while your account exists.</li>
        <li>
          When your account is deleted, your personal details are removed. Posts may remain without
          your name where deleting them would break a conversation, unless you ask us to remove
          them.
        </li>
        <li>
          Moderation reports and ban records are kept as long as needed to protect the community.
        </li>
        <li>
          Login attempts by username (the username and your IP address) are kept for one day to stop
          password guessing, then deleted.
        </li>
        <li>Provider logs and backups are kept for the periods those providers set.</li>
      </ul>
      <h3>6. Your rights</h3>
      <p>
        Depending on where you live (for example under the GDPR, UK GDPR or California law), you may
        ask us to give you a copy of your data, correct it, delete it, restrict or stop using it, or
        move it to another service. You can edit your profile at any time from your member page. For
        anything else, contact <Contact />. We will answer within one month. You may also complain
        to your local data protection authority. We will not treat you worse for using these rights.
      </p>
      <h3>7. Children</h3>
      <p>
        AeroLagoon is for people aged {MIN_AGE} or older. We do not knowingly collect data from
        younger children. If you believe a child has registered, tell us and we will delete the
        account.
      </p>
      <h3>8. Security</h3>
      <p>
        Connections use HTTPS. Passwords are hashed. Access to data is limited by database rules, so
        members can only change their own content. No system is perfectly secure. If a breach puts
        you at risk we will tell you and the authorities as the law requires.
      </p>
      <h3>9. Changes</h3>
      <p>
        We will update this page when our practices change and show the date at the top. For
        significant changes we will tell members in the forum.
      </p>
    </>
  )
}
function Terms() {
  return (
    <>
      <p>
        These terms are an agreement between you and <Who />, who runs AeroLagoon (“we”, “us”). By
        creating an account or using the site you accept them, together with the{' '}
        <a href={to('privacy')}>Privacy Policy</a> and the <a href={to('rules')}>Community Rules</a>
        . If you do not agree, do not use the site.
      </p>
      <h3>1. Who may use the site</h3>
      <p>
        You must be at least {MIN_AGE} years old and able to form a binding agreement. You may not
        use the site if you were banned from it or if the law forbids you from using it.
      </p>
      <h3>2. Your account</h3>
      <p>
        Give accurate information and keep your password secret. You are responsible for what
        happens under your account. Tell us at once if you think someone else has used it. Do not
        impersonate others, share an account or register to avoid a ban.
      </p>
      <h3>3. Your content</h3>
      <p>
        You own what you post. You give us a worldwide, non-exclusive, royalty-free licence to host,
        store, display and distribute it on AeroLagoon and to make the technical copies needed to
        run the service, for as long as it stays on the site. You promise that you have the right to
        post it and that it does not break the law or anyone&apos;s rights. We do not review content
        before it appears and we are not responsible for what members post. Opinions in the forum
        belong to their authors.
      </p>
      <h3>4. Rules and moderation</h3>
      <p>
        You must follow the <a href={to('rules')}>Community Rules</a>. Staff may edit, move, lock or
        remove content, warn members, and suspend or ban accounts at their discretion, with or
        without notice, particularly for rule breaches, legal risk or harm to others. If you think a
        decision is wrong, contact <Contact />.
      </p>
      <h3>5. Things you may not do</h3>
      <ul>
        <li>Break the law or encourage others to.</li>
        <li>
          Attack, probe or overload the site, or try to read or change data that is not yours.
        </li>
        <li>
          Use bots, scrapers or automated means to create accounts or post, or collect data about
          members.
        </li>
        <li>Post malware, phishing, or spam.</li>
      </ul>
      <h3>6. Copyright</h3>
      <p>
        We respond to valid notices of copyright infringement and may remove content and close the
        accounts of repeat infringers. See <a href={to('copyright')}>Copyright notices</a>.
      </p>
      <h3>7. Third-party links and content</h3>
      <p>
        Posts may link to or embed other sites. We do not control or endorse them and are not
        responsible for them.
      </p>
      {(DONATE || BITCOIN) && (
        <p>
          Donations are voluntary gifts to the person who runs the site. They buy no goods, perks,
          rank or special treatment, and do not change these terms.
          {DONATE && (
            <>
              {' '}
              Donations through {DONATE.host} follow its terms, and refunds, if any, follow its
              rules.
            </>
          )}
          {BITCOIN && (
            <>
              {' '}
              Bitcoin payments cannot be reversed, so we cannot refund one sent by mistake or to a
              wrong address. Check the address in your wallet before you send.
            </>
          )}
        </p>
      )}
      <h3>8. The service as is</h3>
      <p>
        AeroLagoon is a community project provided “as is” and “as available”. We do not promise it
        will be uninterrupted, error-free or that content will never be lost. We may change or end
        any feature, or the whole site, at any time. Nothing on the site is professional, legal,
        medical or financial advice.
      </p>
      <h3>9. Limits on our liability</h3>
      <p>
        To the fullest extent the law allows, we are not liable for indirect or consequential
        losses, loss of data or profit, or for content posted by members, and our total liability
        for any claim relating to the site is limited to the minimum the law allows. Nothing in
        these terms limits liability that cannot lawfully be limited, including liability for death
        or personal injury caused by negligence, fraud, or your rights as a consumer under mandatory
        local law.
      </p>
      <h3>10. Your responsibility to us</h3>
      <p>
        You are responsible for your content and your use of the site. If your breach of these terms
        or the law causes a third party to bring a claim against us, you agree to cover our
        reasonable losses from it, to the extent the law allows.
      </p>
      <h3>11. Ending your account</h3>
      <p>
        You may stop using the site at any time and may ask us to delete your account (see the{' '}
        <a href={to('privacy')}>Privacy Policy</a>). We may end your access as described above.
        Sections that by their nature should continue after that, such as sections 3, 8, 9 and 10,
        will continue.
      </p>
      <h3>12. Changes to these terms</h3>
      <p>
        We may update these terms. The date at the top shows the latest version. If you keep using
        the site after a change, you accept the new terms. If you do not, stop using the site and
        ask us to delete your account.
      </p>
      <h3>13. Law and disputes</h3>
      <p>
        These terms are governed by the laws of the country where the operator is established,
        except that mandatory consumer protection laws of your home country still apply to you.
        Courts there can hear disputes, subject to any rights you have to bring a claim where you
        live. If any part of these terms is unenforceable, the rest still applies.
      </p>
      <h3>14. Contact</h3>
      <p>
        Questions about these terms: <Contact />.
      </p>
    </>
  )
}
function Rules() {
  return (
    <>
      <p>
        AeroLagoon is a friendly place. These rules apply to every post, shout, profile and private
        message.
      </p>
      <ol>
        <li>
          <b>Be respectful.</b> No harassment, threats, bullying, hate speech or discrimination
          based on race, ethnicity, nationality, religion, gender, sexuality, disability or age.
        </li>
        <li>
          <b>Nothing illegal.</b> No content that is illegal where you or we are. Sexual content
          involving minors is banned outright and will be reported to the authorities.
        </li>
        <li>
          <b>No explicit or graphic content.</b> No pornography, gore or content that glorifies
          violence or self-harm.
        </li>
        <li>
          <b>Protect privacy.</b> Do not share anyone&apos;s private information (addresses, phone
          numbers, private messages, photos) without their permission.
        </li>
        <li>
          <b>No spam or scams.</b> No advertising floods, link farming, phishing, malware or pyramid
          schemes.
        </li>
        <li>
          <b>Be yourself.</b> Do not impersonate other people, staff or organizations.
        </li>
        <li>
          <b>Respect copyright.</b> Post only what you have the right to share and credit your
          sources.
        </li>
        <li>
          <b>Stay on topic.</b> Post in the right board and use clear thread titles.
        </li>
        <li>
          <b>Do not evade moderation.</b> No ban evasion, alternate accounts to dodge rules or
          arguing moderator decisions in public. Contact <Contact /> instead.
        </li>
      </ol>
      <h3>Reporting problems</h3>
      <p>
        Use the Report button on a post to alert the staff. Do not retaliate. Staff will review
        reports and may remove content, lock threads, warn the member or suspend or ban the account.
        Serious or repeated breaches can lead to a permanent ban without warning.
      </p>
    </>
  )
}
function Cookies() {
  return (
    <>
      <p>
        AeroLagoon does not set advertising or analytics cookies. It stores a few small items in
        your browser that the site needs to work. Because they are strictly necessary, or are
        settings you asked for, we do not show a consent banner. You can clear them at any time in
        your browser settings, but then you will be logged out and the site forgets your choices.
      </p>
      <table>
        <tbody>
          <tr>
            <th>Name</th>
            <th>Where</th>
            <th>Purpose</th>
            <th>How long</th>
          </tr>
          <tr>
            <td>
              <code>sb-…-auth-token</code>
            </td>
            <td>Local storage or session storage</td>
            <td>Keeps you logged in (set by our authentication provider, Supabase).</td>
            <td>
              Until you log out. Stored in session storage, and gone when you close the browser,
              unless you tick “Remember me”.
            </td>
          </tr>
          <tr>
            <td>
              <code>remember</code>
            </td>
            <td>Local storage</td>
            <td>Remembers whether you chose “Remember me”.</td>
            <td>Until cleared.</td>
          </tr>
          <tr>
            <td>
              <code>guest-theme</code>, <code>guest-sound</code>
            </td>
            <td>Local storage</td>
            <td>Remember your theme and sound choice when you are not logged in.</td>
            <td>Until cleared.</td>
          </tr>
          <tr>
            <td>
              <code>lagoon-radio</code>
            </td>
            <td>Local storage</td>
            <td>Remembers the last Lagoon Radio song and your volume.</td>
            <td>Until cleared.</td>
          </tr>
          <tr>
            <td>
              <code>lagoon-look</code>
            </td>
            <td>Local storage</td>
            <td>
              Remembers how you set up the site in Customize (theme, accent colour, background,
              effects, text size). Members also keep a copy in their account.
            </td>
            <td>Until cleared.</td>
          </tr>
          <tr>
            <td>
              <code>lagoon-games</code>, <code>lagoon-achievements</code>
            </td>
            <td>Local storage</td>
            <td>
              Your personal best minigame scores and the achievements you unlocked on this device.
              Scores on the leaderboards are only saved when you are logged in and press Submit.
            </td>
            <td>Until cleared.</td>
          </tr>
          <tr>
            <td>
              <code>lagoon-splash</code>
            </td>
            <td>Session storage</td>
            <td>Shows the short “Connecting to the lagoon” screen only once per visit.</td>
            <td>Until you close the browser.</td>
          </tr>
        </tbody>
      </table>
      <p>
        Our backend provider&apos;s network may set a security cookie (for example{' '}
        <code>__cf_bm</code>) on real-time connections to tell real visitors from bots. It is
        necessary to keep the service safe and short-lived. Other websites that host images embedded
        in posts may set their own cookies when your browser loads those images.
      </p>
      <p>
        <b>Lagoon Radio.</b> The music player uses YouTube&apos;s privacy-enhanced mode
        (youtube-nocookie.com). It loads nothing until you press play. Once it plays, Google may
        store cookies or similar data in your browser, as described in{' '}
        <a href="https://policies.google.com/technologies/cookies" target="_blank" rel="noopener">
          Google&apos;s cookie policy
        </a>
        . If you never press play, YouTube is not contacted.
      </p>
      <p>
        More about how we use data is in the <a href={to('privacy')}>Privacy Policy</a>.
      </p>
    </>
  )
}
function Copyright() {
  return (
    <>
      <p>
        We respect intellectual property and expect members to do the same. If you believe content
        on AeroLagoon infringes your copyright, send a notice to <Contact /> that includes:
      </p>
      <ol>
        <li>Your name, address, email and phone number.</li>
        <li>A description of the copyrighted work you say has been infringed.</li>
        <li>The web address (URL) of the content on AeroLagoon, so we can find it.</li>
        <li>
          A statement that you believe in good faith that the use is not authorized by the owner,
          its agent or the law.
        </li>
        <li>
          A statement that the information in your notice is accurate and, under penalty of perjury,
          that you are the owner or authorized to act for the owner.
        </li>
        <li>Your physical or electronic signature.</li>
      </ol>
      <p>
        We may remove or disable the content and tell the member who posted it. That member may send
        us a counter-notice with their contact details, identification of the removed content, a
        statement under penalty of perjury that it was removed by mistake or misidentification, and
        consent to the courts of their jurisdiction. We may then restore the content unless the
        complainant tells us they have started legal action. Repeat infringers will have their
        accounts closed. Knowingly sending a false notice can make you liable for damages.
      </p>
      <p>
        To report other illegal content, use the Report button on the post or contact <Contact />.
      </p>
    </>
  )
}
function About() {
  return (
    <>
      <p>
        AeroLagoon is a free forum for people who miss the glossy Windows Vista and MSN Messenger
        era. It has no ads and no tracking, and it is run by <Who />. This page says what the site
        is, why it is built the way it is and where it is still weak, so you can decide how much to
        trust it.
      </p>
      <h3>1. Why it is a custom build</h3>
      <p>
        Mature forum software such as phpBB, MyBB and Simple Machines is maintained by large
        communities and is a good choice for many sites. AeroLagoon is its own code because it wants
        things those packages do not give out of the box: the Frutiger Aero look as part of the
        interface rather than a theme on top, Lagoon Arcade with leaderboards the database checks,
        themes, backgrounds and profile customization, a radio and a live shoutbox.
      </p>
      <p>
        The price is that we maintain every line ourselves. That is why the source code is open (MIT
        licence) at{' '}
        <a
          href="https://github.com/WafflingNinja/aerolagoon"
          target="_blank"
          rel="noopener noreferrer"
        >
          github.com/WafflingNinja/aerolagoon
        </a>
        , and why the protections below are written down.
      </p>
      <h3>2. Made with AI help</h3>
      <p>
        The site was written with the help of AI coding assistants (Claude), directed and checked by
        the person who runs it. The pixel art was made with AI help too. The house account and the
        three bots (LagoonBot, BubbleBot, TideBot) carry badges on every page, and nobody on the
        site is invented. See <a href={to('#rules')}>Community Rules</a> for how members must behave
        too.
      </p>
      <h3>3. What protects your data</h3>
      <ul>
        <li>
          <b>Rules in the database.</b> Who may read or change what is enforced by the database
          itself (row level security), not only by the page. Private messages can be read only by
          the two members in them.
        </li>
        <li>
          <b>Passwords.</b> We never see your password. The authentication provider stores only a
          salted hash, and it must have at least 10 characters with lower case, upper case and a
          digit.
        </li>
        <li>
          <b>Posts are cleaned.</b> Raw HTML is switched off, text is sanitized before it is shown,
          and links are limited to web addresses and this site. Pictures from other sites show as
          links and are never loaded on their own, so a post cannot hide a tracking pixel.
        </li>
        <li>
          <b>Limits on abuse.</b> Posts, threads, shouts, messages and reports have rate limits.
          Brand-new accounts can read for 30 minutes before they post, have a smaller allowance for
          24 hours and cannot repeat the same text for a week. Username logins are throttled, and
          the records are deleted after a day.
        </li>
        <li>
          <b>Bans and system accounts.</b> A banned member is blocked in the database, not just in
          the interface. The house account and bots cannot sign in or receive messages.
        </li>
        <li>
          <b>The page cannot be framed.</b> The app refuses to run inside another site&apos;s frame,
          against clickjacking.
        </li>
      </ul>
      <h3>4. What is not done yet</h3>
      <ul>
        <li>
          <b>No professional audit.</b> The backend has not had a professional security audit or
          penetration test. It has had reviews, which found problems that were fixed and a few
          trade-offs that were accepted (they are listed in docs/PLAN.md in the source code). That
          is weaker than a certificate.
        </li>
        <li>
          <b>Hosting limits.</b> The site is served from GitHub Pages, which cannot send some
          browser protection headers (such as a Content-Security-Policy header). The page uses a
          policy tag instead, which covers less.
        </li>
        <li>
          <b>Games can be scripted.</b> The database refuses scores that are impossible in the time
          played, but a determined player can still automate a game in their own browser.
        </li>
        <li>
          <b>Leaked-password check is off.</b> Checking new passwords against known leaks needs a
          paid plan of our database provider, so it is not switched on.
        </li>
        <li>
          <b>Small team.</b> There is one operator and a very small moderation team. Reports are
          read by people, so they can take a while.
        </li>
      </ul>
      <h3>5. What it is not</h3>
      <p>
        AeroLagoon is not a copy of any real 2007 forum. It is a modern site drawn in the glossy,
        bubbly style of Windows Vista, MSN Messenger and early-2000s software, with some features
        from the forums of that time (signatures, a shoutbox, small avatars). If you remember the
        real thing differently, you are probably right.
      </p>
      <h3>6. Found a problem?</h3>
      <p>
        Please tell us privately before posting it publicly: <Contact />. Say what you found and how
        to reproduce it, and do not read or change other members&apos; data to prove it. We do not
        run a paid bug bounty, but we will fix what is real and say thank you. Other bugs and ideas
        can go to the{' '}
        <a
          href="https://github.com/WafflingNinja/aerolagoon/issues"
          target="_blank"
          rel="noopener noreferrer"
        >
          issue tracker
        </a>{' '}
        or the forum.
      </p>
    </>
  )
}
const TITLES = {
  privacy: ['Privacy Policy', Privacy],
  terms: ['Terms of Service', Terms],
  rules: ['Community Rules', Rules],
  cookies: ['Cookies and browser storage', Cookies],
  copyright: ['Copyright notices', Copyright],
  about: ['About and security', About],
}
// Pages written after the legal text keep their own date, so the Terms date stays accurate.
const UPDATED = { about: 'December 17, 2026' }
export function Legal({ name }) {
  const [title, Body] = TITLES[name]
  return (
    <Panel title={title} icon="globe" className="legal-page">
      <p className="updated">Last updated {UPDATED[name] || LEGAL_DATE}</p>
      <Body />
      <p>
        {LINKS.filter(([id]) => id !== name).map(([id, label], i) => (
          <React.Fragment key={id}>
            {i > 0 && ' · '}
            <a href={to('#' + id)}>{label}</a>
          </React.Fragment>
        ))}
      </p>
    </Panel>
  )
}
