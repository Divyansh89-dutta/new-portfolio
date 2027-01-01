import Hero from "@/components/Hero";
import { About, Ride } from "@/components/About";
import Sofa from "@/components/Sofa";
import Work from "@/components/Work";
import Skills from "@/components/Skills";
import Journey from "@/components/Journey";
import Game from "@/components/Game";
import Contact from "@/components/Contact";
import Thread from "@/components/Thread";
import { links } from "@/data/content";

export default function Page() {
  return (
    <>
      {/* Two sticky layers with the WebGL canvas sandwiched between them, so type can pass behind and in front of the portrait. */}
      <Hero>
        <div className="hero-back">
          <h1 id="name"><span className="title" data-grain="name" data-sand="back">Divyansh</span><span className="sr-only"> Duttaroy</span></h1>
          <img className="portrait" src="/me/portrait.webp" alt="Portrait of Divyansh Duttaroy in a navy suit and glasses" srcSet="/me/portrait-s.webp 800w, /me/portrait.webp 1600w" sizes="(max-width: 759px) 115vw, 87svh" width={1600} height={1600} fetchPriority="high" />
        </div>
        <div className="hero-front">
          <p className="title last" aria-hidden data-sand>Duttaroy</p>
          <p className="lede" data-sand>I don&rsquo;t just write code. <span className="script">I build experiences.</span></p>
          <div className="intro-side">
            <p>Full Stack Software Engineer</p>
            <div className="actions">
              <a className="btn" href="#work" data-magnetic>View Projects</a>
              <a className="btn ghost" href={links.resume} download data-magnetic>Download Résumé</a>
            </div>
          </div>
        </div>
      </Hero>

      <Ride />
      <About />
      <Sofa />
      <Work />
      <Skills />
      <Journey />
      <Game />

      <Contact />
      <Thread />
    </>
  );
}
