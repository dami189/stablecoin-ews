# 🛡️ Stablecoin Early Warning System (EWS)

> **Sistema de inteligencia financiera en tiempo real que monitorea el riesgo de colapso de stablecoins.**
> *A real-time risk-intelligence system for monitoring stablecoin de-pegging risk.*

`v2.2 · MVP funcional` — Un "sistema sísmico" para uno de los segmentos más críticos y menos monitoreados del ecosistema cripto.

---

## El problema

El mercado de stablecoins supera los **USD 300.000 millones**, pero carece de sistemas de alerta temprana adecuados. Las dos crisis más emblemáticas ocurrieron sin avisos claros:

| Evento | Impacto | ¿Observable de antemano? |
|---|---|---|
| **Terra / UST** (mayo 2022) | ~USD 40.000M borrados en una semana | Sí — fuga de liquidez días antes |
| **USDC / SVB** (marzo 2023) | USDC rompió su paridad al colapsar Silicon Valley Bank | Sí — el riesgo bancario del custodio era observable |

El EWS no evita las crisis: **da tiempo** para que inversores, instituciones y reguladores se protejan.

---

## Cómo funciona: el Trust Score (0–100)

Cada stablecoin se evalúa con un score compuesto por **6 dimensiones de riesgo**:

| Dim | Dimensión | Qué mide | Estado |
|-----|-----------|----------|--------|
| **D1** | Price Stability | Desviación del peg, volatilidad 24h/7d | ✅ Automatizado |
| **D2** | Liquidity | Volumen, profundidad, capacidad de redención | ✅ Automatizado |
| **D3** | Collateral | Calidad de reservas + riesgo bancario de custodios | ✅ Datos manuales en DB (automatización en curso) |
| **D4** | Governance | Riesgo de gobernanza + claridad legal y regulatoria | 📋 En documentación |
| **D5** | Interconnectedness | Riesgo de contagio en DeFi | 📋 En documentación |
| **D6** | Market Confidence | Sentimiento + **fuga de capitales** (mercados emergentes) | 📋 En documentación |

El score se ajusta con un **macro multiplier** y, según diseño, **10 kill-switches** de emergencia (ruptura de peg, trampa de liquidez, quiebra de custodio, colapso del marco legal).

### Ejemplo real (output en vivo del sistema)

```jsonc
// GET /api/scores/usdc  →  estable
{ "symbol": "USDC", "final_score": 95.4, "alert_level": "green",
  "dimensions": { "d1_price_stability": 100, "d2_liquidity": 90.5, "d3_collateral": 95 } }

// GET /api/scores/frax  →  el sistema detecta el riesgo
{ "symbol": "FRAX", "final_score": 65.15, "alert_level": "yellow",
  "dimensions": { "d1_price_stability": 82.5, "d2_liquidity": 41, "d3_collateral": 68.5 } }
```

FRAX baja a **yellow** por des-anclaje (0.71% off-peg) combinado con liquidez fina — exactamente el tipo de señal que el EWS busca anticipar.

---

## 🌎 Por qué importa en LATAM y mercados emergentes

La dimensión **D6** modela la **fuga de capitales hacia stablecoins** en economías emergentes (América Latina, África), donde funcionan como refugio frente a la inflación y el control cambiario, y donde un de-peg tiene consecuencias sistémicas distintas a las de un mercado desarrollado. Es un ángulo de riesgo que la mayoría de los sistemas globales ignora.

---

## Arquitectura

```
   Fuentes                    Jobs (cada 5 min)          Persistencia
   • CoinGecko  ──────►  price-sync.ts  ──────►  PostgreSQL (14 tablas)
   • Alchemy RPC                                      │     +  Redis
   • Attestations (PDF)  ──►  d3-sync.ts             │
                                                      ▼
                          Scoring Engine:  d1-price-stability · d2-liquidity · d3-collateral
                                                      │
                                                      ▼
                          API REST (Express + TS)
                          /health · /api/stablecoins · /api/prices
                          /api/scores/:id · /api/alerts · /api/admin
```

### Stack

- **Backend:** Node.js + Express + TypeScript
- **Datos:** PostgreSQL (14 tablas), Redis, BullMQ
- **Ingesta:** CoinGecko (precios), Alchemy RPC + ethers v6 (on-chain), FRED (macro)
- **Automatización D3:** scrapers de attestations (ej. Circle) + extracción de PDFs con la **API de Claude (Anthropic)** + validación cruzada
- **Infra:** Docker Compose (Postgres + Redis + API)

---

## Estado actual — `v2.2`

MVP funcional construido desde cero como proyecto de I+D. Estado honesto:

| Componente | Estado |
|---|---|
| Ingesta de precios cada 5 min (CoinGecko) + persistencia | ✅ Funcional |
| Scoring **D1 (Price Stability)** y **D2 (Liquidity)** | ✅ Funcional |
| Scoring **D3 (Collateral)** con datos manuales en DB | ✅ Funcional |
| API REST (health, stablecoins, prices, scores, alerts, admin) | ✅ Funcional |
| Monitoreo de 10 stablecoins | ✅ USDC, USDT, DAI, FRAX, USDe, cUSD, TUSD, USDP, PYUSD, GUSD |
| Automatización D3 (scrapers + extracción de PDFs vía Claude) | 🚧 En curso |
| D4 · D5 · D6 (scoring) | 📋 Diseñado, no implementado |
| Kill-switches, alertas reales, dashboard | 📋 Roadmap |

> El `confidence_index` del score refleja cuántas dimensiones están activas (hoy 3 de 6).

---

## Quick Start

**Prerrequisitos:** Node.js 20+, pnpm 8+, Docker y Docker Compose.

```bash
git clone https://github.com/dami189/stablecoin-ews.git
cd stablecoin-ews
pnpm install

# Configurar variables de entorno (NUNCA commitear el .env real)
cp apps/api/.env.example apps/api/.env
# Editá apps/api/.env con tus API keys: CoinGecko, Alchemy, FRED, Anthropic

# Levantar Postgres + Redis (el schema se carga solo)
docker-compose up -d postgres redis

# Correr la API (arranca la ingesta de precios automáticamente)
cd apps/api && pnpm dev
```

Verificar:

```bash
curl http://localhost:3001/health
curl http://localhost:3001/api/prices
curl http://localhost:3001/api/scores/usdc
curl http://localhost:3001/api/scores/frax
```

> 🔐 **Seguridad:** las API keys viven solo en `apps/api/.env` (git-ignored). Ver [SECURITY.md](./SECURITY.md).

---

## Roadmap

- [x] Infraestructura: PostgreSQL + Redis + API + Docker
- [x] Ingesta de precios cada 5 min (10 stablecoins)
- [x] Scoring D1 + D2 + D3 (colateral manual)
- [ ] Automatización D3: scrapers de attestations + extracción de PDFs vía Claude
- [ ] D4 (Governance/Legal) + D5 (Interconnectedness) + D6 (Capital Flight)
- [ ] Kill-switches + sistema de alertas (webhooks)
- [ ] Backtesting contra Terra/UST y USDC/SVB
- [ ] Dashboard

---

## Autor

**Damián Mansilla** — +19 años en la intersección de finanzas cuantitativas, riesgo y tecnología. Ex analista cuantitativo y de riesgo crediticio en un fondo soberano (USD 60.000M AUM). Diplomatura en Blockchain y Finanzas Digitales (UTN).

🔗 [LinkedIn](https://www.linkedin.com/in/damian-mansilla-cto)

---

*Proyecto de investigación independiente. No constituye asesoramiento financiero ni de inversión.*
