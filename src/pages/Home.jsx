import { useRef } from 'react'
import { Link } from 'react-router-dom'
import LogoSvg from '../components/LogoSvg'
import ContactPopup from '../components/ContactPopup'
import Services from '../components/Services'
import SelectedWork from '../components/SelectedWork'
import HeroLogo from '../components/home/HeroLogo'
import HomeIcon from '../components/home/HomeIcon'
import './Home.css'

const topicPrefix = 'I need help with '

export default function Home() {
  const contactDialog = useRef(null)

  function openContact(topic) {
    const dialog = contactDialog.current
    const message = dialog.querySelector('textarea[name="message"]')
    // Start the message with the chosen service, but never replace something the visitor wrote.
    const untouched = message && (!message.value.trim() || message.value === message.dataset.starter)
    if (topic && untouched) {
      message.value = message.dataset.starter = `${topicPrefix}${topic}.\n\n`
      message.setCustomValidity('')
    }
    dialog.showModal()
  }

  return (
    <div className="home-page">
      <div className="home-sky">
        <header className="home-header">
          <Link to="/" className="home-brand" aria-label="Detailed Development — home">
            <LogoSvg aria-hidden="true" />
            <span>Detailed Development</span>
          </Link>
          <ContactPopup ref={contactDialog} />
        </header>

        <section className="home-hero" aria-labelledby="home-title">
          <HeroLogo />
          <h1 id="home-title">
            Web development &amp; <span>technical support.</span>
          </h1>
          <p>We build websites, fix email issues, and automate the tasks that slow your team down.</p>
          <div className="home-actions">
            <a href="#services" className="home-action">
              Explore services <HomeIcon name="down" />
            </a>
            <a href="#work" className="home-quiet-action">See our work</a>
          </div>
        </section>
      </div>

      <Services onRequestHelp={openContact} />

      <SelectedWork />

      <section className="home-inquiry" aria-labelledby="inquiry-title">
        <h2 id="inquiry-title">Tell us what you need.</h2>
        <p>
          Share your site or domain, what you need fixed or built, and any deadlines.
          We’ll follow up to confirm the scope and next steps.
        </p>
        <button type="button" className="home-action" aria-haspopup="dialog" onClick={() => openContact()}>
          Request help <HomeIcon name="external" />
        </button>
      </section>

      <footer className="home-footer">
        <span>&copy; {new Date().getFullYear()} Detailed Development LLC</span>
        <Link to="/privacy">Privacy</Link>
      </footer>
    </div>
  )
}
