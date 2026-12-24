import { useRef, useState } from 'react'
import Modal from './Modal'
import FlyerDemo from './home/FlyerDemo'
import HomeIcon from './home/HomeIcon'
import LoopingClip from './home/LoopingClip'
import './home/SelectedWork.css'

const circuitMedia = [
  {
    src: '/projects/circuit-events.webp',
    width: 1060,
    height: 670,
    alt: 'Past events on the Circuit AZ site, with three event flyers in a grid',
    href: 'https://circuitaz.com/',
    link: 'circuitaz.com',
  },
  {
    src: '/projects/circuit-juheun-full.mp4',
    poster: '/projects/circuit-juheun.webp',
    width: 464,
    height: 744,
    alt: 'the animated flyer for Circuit presents Juheun',
    startAt: 5,
    href: 'https://circuitaz.com/event/260829_circuit-presents-juheun/',
    link: 'Juheun flyer',
  },
  {
    src: '/projects/circuit-shaded-full.mp4',
    poster: '/projects/circuit-shaded.webp',
    width: 464,
    height: 744,
    alt: 'the animated flyer for Circuit presents SHADED',
    startAt: 5,
    href: 'https://circuitaz.com/event/260926_circuit-presents-shaded/',
    link: 'SHADED flyer',
  },
]

const projects = [
  {
    title: '3D Spin Studio',
    description:
      'Turns flat artwork into a rotating 3D logo with a transparent background. One of its renders inspired the logo at the top of this page.',
    src: '/projects/dd-spin.mp4',
    poster: '/projects/dd-spin.webp',
    width: 560,
    height: 560,
    alt: 'the DD logo rendered in 3D Spin Studio',
  },
  {
    title: 'LaunchAgent Viewer',
    description:
      'A Mac dashboard that puts schedules, resource usage, and logs together, so you can see which background task failed and why. Shown with sample data.',
    src: '/projects/launchagent-viewer.webp',
    width: 1120,
    height: 835,
    alt: 'LaunchAgent Viewer showing system gauges and the status of three background services',
  },
  {
    title: 'iPhone music app',
    description:
      'A native SwiftUI app where listeners find a show, save favorites, and play a mix without leaving the app. Shown with sample data.',
    src: '/projects/ios-music-app.webp',
    width: 1112,
    height: 695,
    alt: 'Two iPhone screens showing a home feed with sample events and tracks, and a Now Playing screen with waveform controls',
  },
]

const exampleFlyer = {
  eventName: 'Afterglow',
  date: 'Sat, Aug 29',
  venue: 'The Drop PHX',
  accent: '#bafe7b',
}

function ProjectMedia({ src, poster, width, height, alt, startAt }) {
  if (poster) return <LoopingClip src={src} poster={poster} width={width} height={height} label={alt} startAt={startAt} />
  return (
    <a className="work-image" href={src} target="_blank" rel="noopener noreferrer">
      <img src={src} alt={`${alt}. Opens full size in a new tab.`} width={width} height={height} loading="lazy" decoding="async" />
    </a>
  )
}

export default function SelectedWork() {
  const flyerDialog = useRef(null)
  const [flyer, setFlyer] = useState(exampleFlyer)

  return (
    <section className="selected-work container" id="work" aria-labelledby="selected-work-title" tabIndex={-1}>
      <h2 className="home-heading" id="selected-work-title">Selected work</h2>

      <article className="work-lead" aria-labelledby="work-lead-title">
        <div className="work-reel">
          {circuitMedia.map((media) => (
            <figure key={media.src} style={{ '--ratio': media.width / media.height }}>
              <ProjectMedia {...media} />
              <figcaption>
                <a href={media.href} target="_blank" rel="noopener noreferrer">
                  {media.link} <HomeIcon name="external" />
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="work-lead-copy">
          <h3 id="work-lead-title">Circuit AZ</h3>
          <div>
            <p>
              We built the WordPress site where fans find shows and tickets. Then we built the
              tool that turns event details and a music track into a beat-synced flyer for each show.
            </p>
            <button type="button" className="home-quiet-action" aria-haspopup="dialog" onClick={() => flyerDialog.current.showModal()}>
              Make a sample flyer <HomeIcon name="arrow" />
            </button>
          </div>
        </div>
      </article>

      <div className="work-row">
        {projects.map((project) => (
          <article key={project.title} style={{ '--ratio': project.width / project.height }}>
            <ProjectMedia {...project} />
            <div>
              <h3>{project.title}</h3>
              <p>{project.description}</p>
            </div>
          </article>
        ))}
      </div>

      <Modal
        ref={flyerDialog}
        className="flyer-dialog"
        aria-labelledby="flyer-title"
        closeLabel="Close flyer maker"
      >
        <FlyerDemo details={flyer} example={exampleFlyer} onChange={setFlyer} />
      </Modal>
    </section>
  )
}
