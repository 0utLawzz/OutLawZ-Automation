import { useState } from 'react';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { Services } from './components/Services';
import { SERVICES_LIST } from './data/siteContent';

export default function App() {
  const [preselectedService, setPreselectedService] = useState<string>(SERVICES_LIST[0].title);
  const [preselectedNote, setPreselectedNote] = useState<string>('');

  const scrollToContact = () => {
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectService = (serviceTitle: string) => {
    setPreselectedService(serviceTitle);
    scrollToContact();
  };

  const handleRequestSimilar = (projectTitle: string) => {
    setPreselectedNote(`I am interested in building a solution similar to "${projectTitle}".`);
    scrollToContact();
  };

  return (
    <div className="min-h-screen bg-[#0B0A0B] text-[#F3F0EA]">
      <Navbar />
      <main>
        <Hero />
        <About />
        <Services onSelectService={handleSelectService} />
        <Portfolio onRequestSimilar={handleRequestSimilar} />
        <Process />
        <Contact preselectedService={preselectedService} preselectedNote={preselectedNote} />
      </main>
      <Footer />
    </div>
  );
}
