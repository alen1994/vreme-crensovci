import AirStormCard from "./components/AirStormCard.jsx";
import Card from "./components/Card.jsx";
import CurrentCard from "./components/CurrentCard.jsx";
import ForecastCard from "./components/ForecastCard.jsx";
import Header from "./components/Header.jsx";
import HistoryCard from "./components/HistoryCard.jsx";
import HourlyCard from "./components/HourlyCard.jsx";
import Outlook from "./components/Outlook.jsx";
import RadarMap from "./components/RadarMap.jsx";
import Skeleton from "./components/Skeleton.jsx";
import Summary from "./components/Summary.jsx";
import SunMoonCard from "./components/SunMoonCard.jsx";
import Warnings from "./components/Warnings.jsx";
import useTheme from "./hooks/useTheme.js";
import useWeather from "./hooks/useWeather.js";

export default function App() {
  const { data, error } = useWeather();
  const [theme, toggleTheme] = useTheme();
  const { current, hourly, history, forecast, detail, text, warnings, storm, snow, air } = data ?? {};

  return (
    <main>
      <Header current={current} theme={theme} onToggleTheme={toggleTheme} />

      {error && !data && <p className="error">Podatkov ni mogoče naložiti ({error}).</p>}
      {error && data && <p className="muted stale">Povezava prekinjena, prikazani so zadnji znani podatki.</p>}
      {!data && !error && <Skeleton />}

      <Warnings items={warnings} />
      <Summary hourly={hourly} forecast={forecast} />
      <Outlook storm={storm} snow={snow} />

      {current && <CurrentCard current={current} />}

      <HourlyCard hourly={hourly} />

      <ForecastCard forecast={forecast} detail={detail} text={text} />

      <Card title="Radarska slika padavin">
        <RadarMap theme={theme} />
      </Card>

      <HistoryCard history={history} />

      <div className="pair">
        {current && <SunMoonCard current={current} />}
        {(air || storm) && <AirStormCard air={air} storm={storm} />}
      </div>

      <footer className="muted">
        Viri: <a href="https://meteo.arso.gov.si/">ARSO</a> (meritve postaje Lendava, napoved, opozorila),{" "}
        <a href="https://www.rainviewer.com/">RainViewer</a> (radar),{" "}
        <a href="https://open-meteo.com/">Open-Meteo</a> (zgodovina, zrak, nevihte), podlaga zemljevida Esri, ikone <a href="https://github.com/basmilius/weather-icons">Meteocons</a>.
      </footer>
    </main>
  );
}
