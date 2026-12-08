import { LanguageSelector, useTranslation } from '../i18n'
import { ArrowDown, ArrowRight, Bookmark, Compass, Globe2, Orbit, Sparkles } from 'lucide-react'
import { Link } from 'react-router'

export function Landing() {
  const t = useTranslation()
  return (
    <div className="landing">
      <header className="landing-header landing-container">
        <Link className="landing-brand" to="/" aria-label="ProspectFlow home">
          <span className="landing-logo"><Orbit size={22} aria-hidden="true" /></span>
          <span>Prospect<b>Flow</b></span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <LanguageSelector />
          <a className="landing-nav-features" href="#how-it-works">{t("How it works")}</a>
          <Link className="landing-login" to="/account">{t("Log in")}</Link>
          <Link className="landing-button landing-button-small" to="/account">{t("Get started")} <ArrowRight size={16} aria-hidden="true" /></Link>
        </nav>
      </header>

      <main>
        <section className="landing-hero landing-container">
          <div className="landing-intro">
            <div className="landing-eyebrow"><span /> {t("A LITTLE MORE FOCUS FOR YOUR NEXT OPPORTUNITY")}</div>
            <h1>{t("Find the right")}<br /><em>{t("companies.")}</em><br />{t("Make your next move.")}</h1>
            <p>{t("Discover companies around the world, turn web research into useful insights, and keep your prospects in one place.")}</p>
            <div className="landing-actions">
              <Link className="landing-button" to="/account">{t("Get started")} <ArrowRight size={18} aria-hidden="true" /></Link>
              <a className="landing-secondary" href="#how-it-works">{t("See how it works")} <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
            <div className="landing-footnote"><span /> {t("Built for founders, small teams and curious minds.")}</div>
          </div>

          <div className="landing-preview" aria-label="Illustration of the company discovery workflow">
            <div className="preview-window">
              <div className="preview-top"><span className="preview-dots"><i /><i /><i /></span><span>{t("YOUR WORKSPACE")}</span><Compass size={17} /></div>
              <div className="preview-body">
                <div className="preview-label">{t("YOUR NEXT OPPORTUNITY")}</div>
                <div className="preview-title">{t("A clearer view of")}<br />{t("what’s out there")}<span>.</span></div>
                <div className="preview-search"><Compass size={18} /><span>{t("Find companies by industry")}</span><span className="preview-search-go"><ArrowRight size={16} /></span></div>
                <div className="preview-list-head"><span>{t("YOUR WORKFLOW")}</span><span>{t("FROM SEARCH TO SHORTLIST")}</span></div>
                <div className="preview-row"><span className="preview-icon preview-icon-green"><Globe2 size={19} /></span><span><b>{t("Explore a market")}</b><small>{t("Find relevant web sources")}</small></span><span className="preview-badge">{t("DISCOVER")}</span></div>
                <div className="preview-row"><span className="preview-icon preview-icon-blue"><Sparkles size={19} /></span><span><b>{t("Review the details")}</b><small>{t("Extract company information with AI")}</small></span><span className="preview-badge">{t("EXTRACT")}</span></div>
                <div className="preview-row"><span className="preview-icon preview-icon-sand"><Bookmark size={19} /></span><span><b>{t("Build your shortlist")}</b><small>{t("Save companies to your workspace")}</small></span><span className="preview-badge">{t("SAVE")}</span></div>
              </div>
            </div>
            <div className="preview-caption">{t("A SIMPLE WORKFLOW FOR BETTER RESEARCH")} <span>↗</span></div>
          </div>
        </section>

        <section className="landing-features" id="how-it-works">
          <div className="landing-container">
            <div className="features-heading"><div><span className="landing-section-label">{t("HOW IT WORKS")}</span><h2>{t("From first search to")}<br /><em>{t("meaningful connections.")}</em></h2></div><p>{t("A simpler way to organize your research and keep promising companies on your radar.")}</p></div>
            <div className="feature-grid">
              <article><span className="feature-number">{t("01 / DISCOVER")}</span><Compass size={24} /><h3>{t("Explore your market")}</h3><p>{t("Search by industry and market to find relevant companies and sources.")}</p></article>
              <article><span className="feature-number">{t("02 / UNDERSTAND")}</span><Sparkles size={24} /><h3>{t("Make sense of the details")}</h3><p>{t("Use AI to extract company information from search results. Review sources before saving.")}</p></article>
              <article><span className="feature-number">{t("03 / ORGANIZE")}</span><Bookmark size={24} /><h3>{t("Keep the right prospects")}</h3><p>{t("Save companies, organize your pipeline and keep track of your research.")}</p></article>
            </div>
            <div className="landing-cta"><div><span className="landing-section-label">{t("READY WHEN YOU ARE")}</span><h2>{t("Good opportunities start")}<br /><em>{t("with a better search.")}</em></h2></div><Link className="landing-button" to="/account">{t("Create your account")} <ArrowRight size={18} aria-hidden="true" /></Link></div>
          </div>
        </section>
      </main>
      <footer className="landing-footer landing-container"><span>© {new Date().getFullYear()} ProspectFlow</span><span>{t("Thoughtful research, one company at a time.")}</span></footer>
    </div>
  )
}
