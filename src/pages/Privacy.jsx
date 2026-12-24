import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function Privacy() {
  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Privacy Policy | Detailed Development LLC'
    return () => { document.title = previousTitle }
  }, [])

  return (
    <section className="page-simple">
      <div className="container">
        <h1 className="section-title">Privacy Policy</h1>
        <p className="section-sub">
          This policy explains how Detailed Development LLC handles information
          when you visit our website or contact us.
        </p>

        <h2>When you contact us</h2>
        <p className="section-sub">
          When you use our contact form, we store your email address, message,
          and any name you provide in a private WordPress inbox so we can
          respond. We may also receive a copy by email. To limit spam, the
          form uses a temporary identifier based on your IP address for up to
          15 minutes. If you email us directly, we use your address and message
          to reply.
        </p>

        <h2>Site visits and cookies</h2>
        <p className="section-sub">
          We use Google Analytics to understand which pages people visit and
          how they use the site. Google receives information about your browser
          and visits and may use cookies to distinguish visitors and sessions.
          You can block or delete cookies in your browser settings. Your browser
          also requests fonts from Google when it loads the site.
        </p>

        <h2>Amazon Business shipment tracking</h2>
        <p className="section-sub">
          We’re planning a tool to help stores track incoming packages. This
          website does not currently connect to Amazon Business. The tracker
          would read order and shipment reports only after your organization’s
          Amazon Business administrator approves the connection.
        </p>
        <p className="section-sub">
          The tracker would use buyer and destination information to match
          purchases to the right store. Authorized staff would see order
          numbers, store locations, carriers, tracking numbers, delivery
          estimates, and shipment status in a private dashboard.
        </p>
        <p className="section-sub">
          We plan to send shipment updates to a hosted AI service to summarize
          delivery progress and flag delays or other exceptions for staff.
          The tracker would have no ability to place or change orders.
        </p>
        <p className="section-sub">
          The tracker would send only the store, delivery status, and estimated
          arrival to your organization’s private Slack channel. Order numbers,
          tracking numbers, and full addresses would stay out of Slack.
        </p>
        <p className="section-sub">
          Your administrator could disconnect the tracker to stop future
          updates. To request deletion of previously stored information, use
          the email below. Please never send passwords or one-time codes.
        </p>

        <h2>Privacy requests</h2>
        <p className="section-sub">
          If you have a privacy question or want to see, correct, or delete
          information you’ve shared with us, email{' '}
          <a
            href="mailto:anthony@detailed-development.com"
            style={{ overflowWrap: 'anywhere', textDecoration: 'underline' }}
          >
            anthony@detailed-development.com
          </a>.
        </p>
        <Link to="/" className="btn btn-ghost">&larr; Back Home</Link>
      </div>
    </section>
  )
}
