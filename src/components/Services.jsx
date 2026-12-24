import HomeIcon from './home/HomeIcon'
import './home/Services.css'

const services = [
  {
    title: 'WordPress Rescue',
    description:
      'We fix broken layouts, plugin conflicts, failed updates, and checkout issues. We also build and update WordPress sites, Elementor pages, and WooCommerce stores.',
  },
  {
    title: 'Email & DNS Rescue',
    description:
      'We set up Google Workspace, fix DNS and mail routing, and get your messages delivered with SPF, DKIM, and DMARC.',
  },
  {
    title: 'AI Automation & Business Tools',
    description:
      'We automate repetitive tasks and build custom tools for intake, reporting, and document processing.',
  },
  {
    title: 'Plugins, Integrations & Performance',
    description:
      'We build custom WordPress plugins, connect your site to the tools you use, and speed up slow pages and stores.',
  },
  {
    title: 'Analytics & Conversion Tracking',
    description:
      'We set up analytics and marketing integrations so you can see which campaigns drive leads, sales, and donations.',
  },
  {
    title: 'Maintenance & Agency Support',
    description:
      'We handle ongoing updates and fixes, and take on white-label development when your agency needs extra capacity.',
  },
]

// The lit edge of each row follows the cursor.
function moveLight(event) {
  const row = event.target.closest('.service-row')
  if (!row) return
  row.style.setProperty('--light-x', `${event.clientX - row.getBoundingClientRect().left}px`)
}

export default function Services({ onRequestHelp }) {
  return (
    <section className="services container" id="services" aria-labelledby="services-title" tabIndex={-1}>
      <h2 className="home-heading" id="services-title">Services</h2>
      <ul onPointerMove={moveLight}>
        {services.map(({ title, description }) => (
          <li className="service-row" key={title}>
            <h3>{title}</h3>
            <p>{description}</p>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Get help with ${title}`}
              onClick={() => onRequestHelp(title)}
            >
              Get help <HomeIcon name="external" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
