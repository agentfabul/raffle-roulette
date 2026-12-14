import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import LegalPage from '../components/LegalPage.jsx'
import { operatorName } from '../config/legal.js'

/** Privacy Policy. Keep it in step with what the code actually does. */
export default function Privacy() {
  const op = operatorName()
  const sections = [
    {
      id: 'summary',
      title: 'The short version',
      body: [
        [
          'Your raffle data (events, participants, prizes, winners, photos and settings) is stored only in your own browser. It is never sent to us or anyone else.',
          'We do not use cookies.',
          'Only if you accept, we count anonymous visits (which pages are opened, country, device and browser type) to improve the site.',
          'There are no accounts, no sign-up and no advertising.',
        ],
      ],
    },
    {
      id: 'local',
      title: 'Data stored in your browser',
      body: [
        'The app saves what you enter in your browser’s storage on your device, so it is still there next time you open the site:',
        [
          'Local storage: your events, participants, prizes, winners, history and settings; your privacy choice; and a counter that limits wrong admin-PIN attempts.',
          'IndexedDB: images (logos, backgrounds, prize and participant photos) and any custom sounds you upload.',
        ],
        `This storage is strictly necessary for the app to work. ${op[0].toUpperCase() + op.slice(1)} cannot see, access or recover it. It does not sync between devices or browsers, and it is deleted if you clear your browser’s site data or use Settings → Delete all data.`,
      ],
    },
    {
      id: 'participants',
      title: 'Participants’ personal data',
      body: [
        'If you enter other people’s names, photos or details, you are responsible for that data as the raffle organiser. Make sure you are allowed to use it, tell participants how it is used, and delete it when the raffle is over (Participants → Clear all, or Settings → Delete all data).',
        'Files you export (CSV, JSON backups, printouts) contain this data. Store and share them carefully.',
      ],
    },
    {
      id: 'analytics',
      title: 'Anonymous statistics (optional)',
      body: [
        'If you choose “Accept statistics”, the site uses Vercel Web Analytics to count visits. It does not use cookies. It records the page address (with event IDs and anything after “?” removed), the referring site, and the country, device type, operating system and browser that Vercel derives from the request. It never receives your raffle data or anything you type.',
        'If you choose “Necessary only”, or your browser sends a Global Privacy Control signal and you have not opted in, the statistics script is not loaded at all.',
        'You can change your choice at any time in Settings → Privacy & cookies. Withdrawing consent stops any further statistics from being sent.',
      ],
    },
    {
      id: 'hosting',
      title: 'Hosting',
      body: [
        'The website is hosted by Vercel. Like any web host, Vercel processes technical data such as your IP address when your browser downloads the site, to deliver it and keep it secure. This happens whether or not you accept statistics. See Vercel’s own privacy policy for details.',
        'The site loads no other third-party services: fonts and all other files are served from the same website.',
      ],
    },
    {
      id: 'security',
      title: 'Security',
      body: [
        'The site is served only over HTTPS with strict security headers (including a Content-Security-Policy) that block scripts from other websites and stop the site being embedded in other pages.',
        'Data in your browser is only as safe as your device: anyone who can use your browser profile can open the app. The optional admin PIN is a convenience lock against accidental changes, not secure authentication.',
      ],
    },
    {
      id: 'rights',
      title: 'Your choices and rights',
      body: [
        [
          'Change or withdraw statistics consent: Settings → Privacy & cookies.',
          'See, export or delete your raffle data: it is all in your browser. Use Settings → Backup & restore, or Delete all data.',
          'Because we do not hold your raffle data, we cannot view, correct or delete it for you.',
        ],
      ],
    },
    {
      id: 'children',
      title: 'Children',
      body: ['The site is a tool for raffle organisers and is not aimed at children. We do not knowingly collect data from children.'],
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      body: ['If this policy changes, the “Last updated” date above changes too. For important changes, the privacy choice may be asked again.'],
    },
  ]
  return (
    <LegalPage
      title="Privacy Policy"
      icon={ShieldCheck}
      intro={
        <>
          This policy explains what happens to data when you use Raffle Roulette. In short: your raffle data never leaves your browser. See also the{' '}
          <Link to="/terms" className="text-primary underline">
            Terms of Use
          </Link>
          .
        </>
      }
      sections={sections}
      other={{ to: '/terms', label: 'Read the Terms of Use' }}
    />
  )
}
