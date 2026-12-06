import { ArrowDown, ArrowRight, Bookmark, Compass, Globe2, Orbit, Sparkles } from 'lucide-react'
import { Link } from 'react-router'

export function Landing() {
  return (
    <div className="landing">
      <header className="landing-header landing-container">
        <Link className="landing-brand" to="/" aria-label="Nordic Prospect AI home">
          <span className="landing-logo"><Orbit size={22} aria-hidden="true" /></span>
          <span>Nordic Prospect <b>AI</b></span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <a className="landing-nav-features" href="#how-it-works">How it works</a>
          <Link className="landing-login" to="/account">Log in</Link>
          <Link className="landing-button landing-button-small" to="/account">Get started <ArrowRight size={16} aria-hidden="true" /></Link>
        </nav>
      </header>

      <main>
        <section className="landing-hero landing-container">
          <div className="landing-intro">
            <div className="landing-eyebrow"><span /> A LITTLE MORE FOCUS FOR YOUR NEXT OPPORTUNITY</div>
            <h1>Find the right<br /><em>companies.</em><br />Make your next move.</h1>
            <p>Discover companies across the Nordics, turn web research into useful insights, and keep your prospects in one place.</p>
            <div className="landing-actions">
              <Link className="landing-button" to="/account">Get started <ArrowRight size={18} aria-hidden="true" /></Link>
              <a className="landing-secondary" href="#how-it-works">See how it works <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
            <div className="landing-footnote"><span /> Built for founders, small teams and curious minds.</div>
          </div>

          <div className="landing-preview" aria-label="Illustration of the company discovery workflow">
            <div className="preview-window">
              <div className="preview-top"><span className="preview-dots"><i /><i /><i /></span><span>YOUR WORKSPACE</span><Compass size={17} /></div>
              <div className="preview-body">
                <div className="preview-label">YOUR NEXT OPPORTUNITY</div>
                <div className="preview-title">A clearer view of<br />what’s out there<span>.</span></div>
                <div className="preview-search"><Compass size={18} /><span>Find companies by industry</span><span className="preview-search-go"><ArrowRight size={16} /></span></div>
                <div className="preview-list-head"><span>YOUR WORKFLOW</span><span>FROM SEARCH TO SHORTLIST</span></div>
                <div className="preview-row"><span className="preview-icon preview-icon-green"><Globe2 size={19} /></span><span><b>Explore a market</b><small>Find relevant web sources</small></span><span className="preview-badge">DISCOVER</span></div>
                <div className="preview-row"><span className="preview-icon preview-icon-blue"><Sparkles size={19} /></span><span><b>Review the details</b><small>Extract company information with AI</small></span><span className="preview-badge">EXTRACT</span></div>
                <div className="preview-row"><span className="preview-icon preview-icon-sand"><Bookmark size={19} /></span><span><b>Build your shortlist</b><small>Save companies to your workspace</small></span><span className="preview-badge">SAVE</span></div>
              </div>
            </div>
            <div className="preview-caption">A SIMPLE WORKFLOW FOR BETTER RESEARCH <span>↗</span></div>
          </div>
        </section>

        <section className="landing-features" id="how-it-works">
          <div className="landing-container">
            <div className="features-heading"><div><span className="landing-section-label">HOW IT WORKS</span><h2>From first search to<br /><em>meaningful connections.</em></h2></div><p>A simpler way to organize your research and keep promising companies on your radar.</p></div>
            <div className="feature-grid">
              <article><span className="feature-number">01 / DISCOVER</span><Compass size={24} /><h3>Explore your market</h3><p>Search by industry and market to find relevant companies and sources.</p></article>
              <article><span className="feature-number">02 / UNDERSTAND</span><Sparkles size={24} /><h3>Make sense of the details</h3><p>Use AI to extract company information from search results. Review sources before saving.</p></article>
              <article><span className="feature-number">03 / ORGANIZE</span><Bookmark size={24} /><h3>Keep the right prospects</h3><p>Save companies, organize your pipeline and keep track of your research.</p></article>
            </div>
            <div className="landing-cta"><div><span className="landing-section-label">READY WHEN YOU ARE</span><h2>Good opportunities start<br /><em>with a better search.</em></h2></div><Link className="landing-button" to="/account">Create your account <ArrowRight size={18} aria-hidden="true" /></Link></div>
          </div>
        </section>
      </main>
      <footer className="landing-footer landing-container"><span>© {new Date().getFullYear()} Nordic Prospect AI</span><span>Thoughtful research, one company at a time.</span></footer>
    </div>
  )
}
