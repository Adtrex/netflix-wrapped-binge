import { useEffect } from 'react';
import { StoreProvider, useStore } from './lib/store';
import { Menu, Nav } from './components/chrome';
import { DropAnywhere, SampleBar } from './components/getfile';
import { Landing } from './screens/Landing';
import { Guide } from './screens/Guide';
import { Upload } from './screens/Upload';
import { Seasons, Who } from './screens/Who';
import { Intro } from './screens/Intro';
import { Billboard } from './screens/Billboard';
import { Player } from './story/Player';
import { Browse } from './browse/Browse';
import { Share } from './share/Share';
import { sound } from './audio/sound';
import { genreFamilies } from './audio/genreMusic';

function Screens() {
  const { screen, data, go, settings, stats, enrich, isSample } = useStore();
  // sample recaps aren't shareable: anyone who lands on Share with the sample goes to Browse
  useEffect(() => {
    if (screen === 'share' && isSample) go('browse');
  }, [screen, isSample, go]);
  // Screens that need a parsed file fall back to landing
  useEffect(() => {
    if (!data && ['who', 'seasons', 'intro', 'billboard', 'story', 'browse', 'share'].includes(screen)) go('landing');
  }, [data, screen, go]);
  // score each chapter with the viewer's top genres
  useEffect(() => {
    if (stats) sound.setGenres(genreFamilies(stats, enrich));
  }, [stats, enrich]);
  useEffect(() => {
    sound.calm = settings.calm;
  }, [settings.calm]);
  useEffect(() => {
    if (screen !== 'story' && screen !== 'intro') sound.music(null);
  }, [screen]);

  const immersive = screen === 'story' || screen === 'intro';
  return (
    <>
      {!immersive && <Nav />}
      <div key={screen} className={`screen fade-in ${isSample && ['who', 'seasons', 'billboard'].includes(screen) ? 'with-sample-bar' : ''}`} style={{ animationDuration: '450ms' }}>
        {screen === 'landing' && <Landing />}
        {screen === 'guide' && <Guide />}
        {screen === 'upload' && <Upload />}
        {screen === 'who' && <Who />}
        {screen === 'seasons' && <Seasons />}
        {screen === 'billboard' && <Billboard />}
        {screen === 'intro' && <Intro />}
        {screen === 'story' && <Player />}
        {screen === 'browse' && <Browse />}
        {screen === 'share' && !isSample && <Share />}
      </div>
      <Menu />
      <DropAnywhere />
      <SampleBar />
      <div className="grain" aria-hidden="true" />
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Screens />
    </StoreProvider>
  );
}
