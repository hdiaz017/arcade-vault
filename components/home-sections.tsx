import Link from 'next/link';
import { Suspense } from 'react';
import { getCatalog } from '@/lib/catalog';
import {
   FAQ,
   FEATURES,
   HOME_STATS,
   PRICE_FEATURES,
   TOP_PLAYERS,
} from '@/lib/home-data';
import FeatureIcon from '@/components/feature-icon';
import HomeSilhouettes from '@/components/home-silhouettes';
import MiniCard from '@/components/mini-card';
import Reveal from '@/components/reveal';
import { listRecentScores } from '@/lib/scores/queries';
import { createPublicClient } from "@/lib/supabase/public";

function SectionHead({
   kicker,
   neon,
   title,
}: {
   kicker: string;
   neon: string;
   title: string;
}) {
   return (
      <div className='section-head'>
         <div className={`kicker pixel ${neon}`}>{kicker}</div>
         <h2 className='section-title'>{title}</h2>
         <div className='section-rule'></div>
      </div>
   );
}

export function HomeHero() {
   return (
      <section className='home-hero'>
         <HomeSilhouettes />
         <div className='home-hero-inner'>
            <div className='hero-eyebrow pixel neon-yellow'>
               ▸ INSERTA UNA MONEDA<span className='blink'>_</span>
            </div>
            <h1 className='home-title'>
               <span className='line-1'>EL ARCADE</span>
               <span className='line-2'>CLÁSICO ESTÁ</span>
               <span className='line-3'>DE VUELTA</span>
            </h1>
            <p className='home-sub'>
               Juega los mejores clásicos directamente en tu navegador.
               <br />
               Sin descargas. Sin costo. Solo diversión.
            </p>
            <div className='home-ctas'>
               <Link href='/games' className='btn xl pulse'>
                  ▶ EXPLORAR JUEGOS
               </Link>
               <Link href='/auth' className='btn xl magenta'>
                  ✦ CREAR CUENTA
               </Link>
            </div>
            <div className='hero-scroll' aria-hidden='true'>
               <span>DESLIZA</span>
               <span className='arrow'>▼</span>
            </div>
         </div>
      </section>
   );
}

export function WhySection() {
   return (
      <Reveal className='home-section'>
         <SectionHead
            kicker='// 01'
            neon='neon-magenta'
            title='¿POR QUÉ ARCADE VAULT?'
         />
         <div className='feature-grid'>
            {FEATURES.map((f, i) => (
               <div
                  key={f.title}
                  className={'feature-card ' + f.color}
                  style={{ transitionDelay: i * 80 + 'ms' }}
               >
                  <FeatureIcon kind={f.icon} />
                  <div className='ft-title pixel'>{f.title}</div>
                  <div className='ft-desc'>{f.desc}</div>
               </div>
            ))}
         </div>
      </Reveal>
   );
}

export async function GamesPreview() {
   const games = await getCatalog();

   return (
      <Reveal className='home-section'>
         <SectionHead
            kicker='// 02'
            neon='neon-cyan'
            title='JUEGOS DISPONIBLES AHORA'
         />
         <div className='mini-rail'>
            {games.slice(0, 6).map((g) => (
               <MiniCard key={g.id} game={g} />
            ))}
         </div>
         <div style={{ textAlign: 'center', marginTop: 24 }}>
            <Link href='/games' className='btn lg'>
               VER TODOS LOS JUEGOS →
            </Link>
         </div>
      </Reveal>
   );
}

export async function StatsSection() {
   const { length } = await getCatalog();
   const stats = [
      { n: String(length), u: length === 1 ? 'JUEGO' : 'JUEGOS', s: 'Y CONTANDO' },
      ...HOME_STATS,
   ];

   return (
      <Reveal className='home-stats'>
         <div className='stats-inner'>
            {stats.map((st, i) => (
               <div
                  key={st.u}
                  className='stat-block'
                  style={{ transitionDelay: i * 90 + 'ms' }}
               >
                  <div className='stat-n neon-yellow'>{st.n}</div>
                  <div className='stat-u pixel'>{st.u}</div>
                  <div className='stat-s'>{st.s}</div>
               </div>
            ))}
         </div>
      </Reveal>
   );
}

function TickerStatus({ children }: { children: React.ReactNode }) {
   return (
      <p className='scores-status' role='status'>
         {children}
      </p>
   );
}

// Lectura pública sin sesión (cliente sin cookies): la sesión de quien visita
// no interviene y no se lee en el prerenderizado. Va en <Suspense> por la red.
async function RecentScores() {
   const games = await getCatalog();
   const supabase = createPublicClient();
   const result = await listRecentScores(
      supabase,
      games.map((g) => g.id),
      7,
   );

   if (!result.ok)
      return <TickerStatus>NO SE PUDIERON CARGAR LAS PUNTUACIONES</TickerStatus>;
   if (result.data.length === 0)
      return <TickerStatus>AÚN NO HAY PUNTUACIONES</TickerStatus>;

   return result.data.map((r, i) => {
      const game = games.find((g) => g.id === r.gameId);
      return (
         <div
            key={r.id}
            className='tick-row'
            style={{ animationDelay: i * 60 + 'ms' }}
         >
            <span className={'tk-p neon-' + game?.color}>{r.name}</span>
            <span className='tk-mid'>▸ {game?.title}</span>
            <span className='tk-s'>+{r.score.toLocaleString('es-ES')}</span>
            <span className='tk-t'>{r.date}</span>
         </div>
      );
   });
}

export function ActivitySection() {
   return (
      <Reveal className='home-section'>
         <SectionHead
            kicker='// 03'
            neon='neon-yellow'
            title='ACTIVIDAD EN VIVO'
         />
         <div className='activity-grid'>
            <div className='activity-card'>
               <div className='ac-head'>
                  <div className='ac-title pixel'>▸ ÚLTIMAS PUNTUACIONES</div>
               </div>
               <div className='ticker'>
                  <Suspense
                     fallback={<TickerStatus>CARGANDO PUNTUACIONES…</TickerStatus>}
                  >
                     <RecentScores />
                  </Suspense>
               </div>
            </div>

            <div className='activity-card'>
               <div className='ac-head'>
                  <div className='ac-title pixel neon-magenta'>
                     ▸ TOP JUGADORES · HOY
                  </div>
                  <Link href='/salon' className='lb-link'>
                     VER SALÓN →
                  </Link>
               </div>
               <div className='top-list'>
                  {TOP_PLAYERS.map((r, i) => (
                     <div
                        key={r.player}
                        className={'top-row' + (i < 3 ? ` top${i + 1}` : '')}
                     >
                        <span className='tp-rk'>
                           #{String(r.rank).padStart(2, '0')}
                        </span>
                        <span className='tp-bar'>
                           <span
                              className='tp-fill'
                              style={{ width: 100 - i * 16 + '%' }}
                           ></span>
                        </span>
                        <span className='tp-p'>{r.player}</span>
                        <span className='tp-s'>
                           {r.score.toLocaleString('es-ES')}
                        </span>
                     </div>
                  ))}
               </div>
            </div>
         </div>
      </Reveal>
   );
}

export function PricingSection() {
   return (
      <Reveal className='home-section'>
         <SectionHead kicker='// 04' neon='neon-green' title='PRECIOS' />
         <div className='pricing-grid'>
            <div className='price-card'>
               <div className='pc-label pixel'>PLAN ÚNICO</div>
               <div className='pc-name pixel'>JUGADOR VAULT</div>
               <div className='pc-amount'>
                  <span className='pc-amount-n'>$0</span>
                  <span className='pc-amount-u'>/ SIEMPRE</span>
               </div>
               <div className='pc-tag'>SIN TRUCOS · SIN LETRA PEQUEÑA</div>
               <ul className='pc-list'>
                  {PRICE_FEATURES.map((t) => (
                     <li key={t}>{t}</li>
                  ))}
               </ul>
               <Link
                  href='/auth'
                  className='btn xl pulse'
                  style={{ width: '100%' }}
               >
                  EMPEZAR GRATIS →
               </Link>
               <div className='pc-foot'>
                  No pedimos tarjeta. Nunca lo haremos.
               </div>
               <div className='pc-stamp pixel'>
                  FREE
                  <br />
                  PLAY
               </div>
            </div>

            <div className='pricing-faq'>
               {FAQ.map((f) => (
                  <div key={f.q} className='faq-item'>
                     <div className='faq-q pixel'>{f.q}</div>
                     <div className='faq-a'>{f.a}</div>
                  </div>
               ))}
            </div>
         </div>
      </Reveal>
   );
}

export function FinalCta() {
   return (
      <Reveal className='home-final'>
         <h2 className='final-title pixel'>¿LISTO PARA JUGAR?</h2>
         <Link href='/games' className='btn xl pulse final-cta'>
            INSERTAR MONEDA →
         </Link>
         <div className='final-tag'>
            Gratis. Sin registro obligatorio. Empieza en segundos.
         </div>
      </Reveal>
   );
}
