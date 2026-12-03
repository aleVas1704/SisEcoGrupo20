import React from "react";
import { createRoot } from "react-dom/client";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./styles.css";
import { healthResponseSchema } from "@ecoseries/contracts";

async function checkHealth(): Promise<string> {
  const response = await fetch("/api/health");
  if (!response.ok) throw new Error("La API no responde correctamente");
  const result = healthResponseSchema.parse(await response.json());
  return `${result.service} conectado · ${new Date(result.timestamp).toLocaleTimeString("es-BO")}`;
}

function App() {
  const [health, setHealth] = React.useState("Comprobando API…");
  React.useEffect(() => { void checkHealth().then(setHealth).catch(() => setHealth("API no disponible")); }, []);
  return <main className="container py-5">
    <nav className="d-flex justify-content-between align-items-center mb-5" aria-label="Navegación principal">
      <span className="brand">EcoSeries <small>INGENIERÍA ECONÓMICA</small></span>
      <span className="health" role="status"><i className="bi bi-activity" aria-hidden="true" /> {health}</span>
    </nav>
    <section className="hero p-4 p-md-5">
      <p className="eyebrow">SERIES VARIABLES ARITMÉTICAS</p>
      <h1>El valor del dinero,<br /><span>a través del tiempo.</span></h1>
      <p className="lead">Base inicial conectada al motor de EcoSeries. La calculadora y las reglas matemáticas llegarán en la siguiente fase.</p>
    </section>
  </main>;
}

createRoot(document.getElementById("root")!).render(<App />);
