import type { Metadata } from "next";
import { LeadForm } from "@/components/marketing/lead-form";
import { FieldReferences } from "@/components/marketing/field-references";
import { PharmacyJourney } from "./pharmacy-journey";
import { MarketingPageEvent, MarketingTrackedLink } from "@/components/marketing/marketing-events";
import { RecoveryHashRedirect } from "@/components/auth/recovery-hash-redirect";
import styles from "./landing-editorial.module.css";

const pageTitle = "TR1 PHARMA — Développement commercial en pharmacie";
const pageDescription = "TR1 PHARMA propose aux pharmacies un catalogue de produits adapté à leur clientèle et un accompagnement sur la durée, sans frais pour l’officine. PACA, Gard et Hérault.";
const publicUrl = "https://www.tr1pharma.com/";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: publicUrl },
  openGraph: {
    title: pageTitle, description: pageDescription, siteName: "TR1 PHARMA",
    url: publicUrl, locale: "fr_FR", type: "website",
  },
  twitter: { card: "summary", title: pageTitle, description: pageDescription },
};

const businessStructuredData = {
  "@context": "https://schema.org", "@type": "ProfessionalService",
  name: "TR1 PHARMA", url: publicUrl, description: pageDescription, inLanguage: "fr-FR",
  areaServed: [
    { "@type": "AdministrativeArea", name: "Provence-Alpes-Côte d’Azur" },
    { "@type": "AdministrativeArea", name: "Gard" },
    { "@type": "AdministrativeArea", name: "Hérault" },
  ],
  founder: { "@type": "Person", name: "Amir Ounissi" },
};

const services = [
  { key: "distribution", title: "Ouvrir les bons comptes", description: "On présente votre gamme aux officines où elle répond à un besoin du rayon." },
  { key: "formation", title: "Former au comptoir", description: "On donne à l’équipe des repères pour savoir quels produits conseiller et dans quelles situations." },
  { key: "animation", title: "Organiser les mises en avant", description: "On prépare les temps forts avec l’officine selon la gamme et la place disponible en rayon." },
  { key: "terrain", title: "Suivre les ventes et les réassorts", description: "On regarde ce qui se vend et ce que l’équipe remonte avant d’ajuster le prochain réassort." },
];

const roles = [
  { title: "Les agents commerciaux", description: "Ils gardent le contact avec l’officine et font le point sur le rayon et les réassorts." },
  { title: "Les formateurs", description: "Ils aident l’équipe à connaître les produits et à les conseiller au comptoir." },
  { title: "Les animateurs", description: "Ils présentent la gamme pendant les temps forts organisés avec l’officine." },
];

export default function LandingPage() {
  return (
    <main id="contenu" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessStructuredData).replace(/</g, "\\u003c") }} />
      <RecoveryHashRedirect />
      <MarketingPageEvent event="landing_view" />

      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <h1 id="hero-title">Du premier référencement aux ventes au comptoir, <span className={styles.heroLine}>un partenaire qui reste.</span></h1>
            <p className={styles.heroIntro}>Pour les pharmacies et parapharmacies : un catalogue de produits choisis selon votre clientèle, et surtout un accompagnement. On forme votre équipe, on organise les mises en avant et on suit les ventes avec vous pour ajuster les réassorts.</p>
            <p className={styles.heroFree}>Sans frais pour votre officine.</p>
            <div className={styles.heroActions}>
              <MarketingTrackedLink event="primary_cta_click" href="#contact-pharmacie" properties={{ placement: "hero_pharmacy" }} className={styles.primaryCta}>Échanger pour mon officine</MarketingTrackedLink>
              <a className={styles.textCta} href="#pharmacies">Voir comment on vous accompagne</a>
            </div>
          </div>
          <TerritoryMap />
        </div>
      </section>

      <section id="pharmacies" className={styles.journeySection} aria-labelledby="pharmacy-title">
        <div className={styles.container}>
          <div className={styles.sectionHead}>
            <h2 id="pharmacy-title">Du choix de la gamme au réassort</h2>
            <p>Le catalogue n’est que le début. Choisissez une étape pour voir ce qu’on fait avec votre équipe, et ce qui reste votre décision.</p>
          </div>
          <PharmacyJourney />
        </div>
      </section>

      <section id="reseau" className={styles.people} aria-labelledby="network-title">
        <div className={`${styles.container} ${styles.splitGrid}`}>
          <div className={styles.sectionHead}>
            <h2 id="network-title">Qui intervient dans votre officine après le référencement ?</h2>
            <p>Amir coordonne les interventions selon les besoins de l’officine.</p>
          </div>
          <dl className={styles.rows}>
            <div id="amir" className={styles.founderRow}>
              <dt>
                <span className={styles.rowTitle}>Amir Ounissi</span>
                <span className={styles.rowMeta}>Fondateur de TR1 PHARMA, votre interlocuteur en officine</span>
              </dt>
              <dd>
                Je choisis les gammes avec vous, j’organise les actions en officine et je fais le point après leur mise en rayon.
                <a href="https://fr.linkedin.com/in/amirounissi" target="_blank" rel="noopener noreferrer" className={styles.textCta}>Découvrir mon parcours sur LinkedIn</a>
              </dd>
            </div>
            {roles.map((role) => (
              <div key={role.title}>
                <dt><span className={styles.rowTitle}>{role.title}</span></dt>
                <dd>{role.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <FieldReferences items={[]} />

      <section id="marques" className={styles.brands} aria-labelledby="missions-title">
        <div className={`${styles.container} ${styles.splitGrid}`}>
          <div className={styles.sectionHead}>
            <h2 id="missions-title">Développez votre marque en officine</h2>
            <p>Vous êtes une marque ou un laboratoire ? On présente votre gamme aux officines et on accompagne les équipes après l’implantation.</p>
            <MarketingTrackedLink className={styles.textCta} event="primary_cta_click" href="/marques" properties={{ placement: "brand_section" }}>Découvrir l’accompagnement des marques</MarketingTrackedLink>
          </div>
          <ul id="methode" className={styles.rows}>
            {services.map((service) => (
              <li id={service.key === "terrain" ? "terrain" : undefined} key={service.key}>
                <h3 className={styles.rowTitle}>{service.title}</h3>
                <p>{service.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contact" className={styles.contact} aria-labelledby="contact-heading">
        <div className={styles.container}>
          <h2 id="contact-heading" className={styles.srOnly}>Nous contacter</h2>
          <fieldset className={styles.audience}>
            <legend>Vous êtes</legend>
            <input type="radio" id="audience-pharmacy" name="audience" defaultChecked />
            <label htmlFor="audience-pharmacy">Une pharmacie</label>
            <input type="radio" id="audience-brand" name="audience" />
            <label htmlFor="audience-brand">Une marque ou un laboratoire</label>
          </fieldset>

          <div id="contact-pharmacie" className={`${styles.contactPanel} ${styles.pharmacyPanel}`}>
            <div className={styles.contactCopy}>
              <h3 id="pharmacy-contact-title">Parlons de vos rayons.</h3>
              <p>Vous cherchez une nouvelle gamme ou voulez relancer un rayon ? Dites-nous ce que vous souhaitez travailler dans votre officine. L’accompagnement est sans frais pour vous.</p>
            </div>
            <div className={styles.formShell}><LeadForm audience="pharmacy" /></div>
          </div>

          <div id="contact-marque" className={`${styles.contactPanel} ${styles.brandPanel}`}>
            <div className={styles.contactCopy}>
              <h3 id="contact-title">Parlons de votre développement en pharmacie</h3>
              <p>Présentez-nous votre gamme, votre territoire et vos objectifs.</p>
            </div>
            <div className={styles.formShell}><LeadForm audience="brand" /></div>
          </div>
        </div>
      </section>
    </main>
  );
}

function TerritoryMap() {
  const departments = [...territory.departments].sort((a, b) => a.code.localeCompare(b.code));
  return (
    <figure className={styles.territory}>
      <svg viewBox={`0 0 ${territory.width} ${territory.height}`} aria-hidden="true" focusable="false">
        <path d={territory.context} className={styles.territoryContext} />
        {territory.departments.map((department) => (
          <g key={department.code}>
            <path d={department.d} className={styles.territoryServed} />
            <text x={department.x} y={department.y} className={styles.territoryCode} aria-hidden="true">{department.code}</text>
          </g>
        ))}
      </svg>
      <figcaption>
        <span className={styles.territoryTitle}>En PACA, dans le Gard et l’Hérault.</span>
        <ul className={styles.territoryList}>
          {departments.map((department) => (
            <li key={department.code}><span>{department.code}</span> {department.name}</li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

/** Tracés IGN Admin Express (Licence Ouverte), simplifiés depuis src/data/france-departments-metro.json. */
const territory = {
  width: 600,
  height: 371,
  context: "M106 46L111 49L113 58L119 71L129 67L131 68L132 61L136 60L140 64L139 68L148 66L155 78L158 76L158 80L163 81L161 86L164 88L162 91L165 96L165 101L168 107L171 108L176 124L171 133L164 135L171 143L168 147L169 152L173 155L170 157L169 164L172 165L173 169L168 166L168 169L163 175L154 174L140 165L137 167L135 170L138 172L136 175L126 177L115 174L108 168L106 163L89 165L92 159L84 157L83 152L80 154L84 147L80 139L80 135L82 134L81 131L82 125L74 118L76 109L65 95L69 85L71 85L70 83L72 78L72 72L75 67L78 67L78 59L82 57L87 63L93 59L92 56L94 55L94 51L98 53ZM-21 105L-19 95L-12 93L-7 92L-4 97L10 95L12 89L19 84L17 84L18 79L23 73L23 66L25 62L29 62L37 52L40 52L42 56L42 64L45 61L51 61L51 65L54 74L58 73L60 76L57 78L59 80L58 83L60 91L76 109L74 117L82 128L80 139L84 147L80 154L83 152L84 157L92 159L89 165L106 163L108 168L103 170L102 177L95 180L99 183L103 182L105 186L109 185L116 192L106 201L104 210L96 210L92 215L94 220L87 222L73 219L72 224L75 229L72 232L73 240L65 238L60 241L58 234L47 230L39 235L32 233L19 217L21 212L17 210L18 205L12 202L15 197L12 196L8 186L2 185L-0 179L-6 175L-11 175L-10 173L-13 171L-23 173L-17 169L-22 169L-26 163L-31 164L-32 167L-32 165L-37 165L-36 168L-44 171L-43 170L-45 169L-45 167L-49 168L-55 162L-50 156L-47 157L-46 152L-57 149L-56 148L-58 145L-52 140L-57 133L-57 129L-59 128L-60 121L-55 120L-55 117L-52 120L-52 117L-37 105L-36 108L-34 105L-28 107L-23 104ZM-44 171L-36 168L-37 165L-32 165L-32 167L-31 164L-27 163L-22 169L-17 169L-23 173L-13 171L-10 173L-11 175L-6 175L-0 179L2 185L8 186L11 191L12 196L15 197L12 202L18 205L17 210L21 212L19 217L29 231L39 235L47 230L58 234L60 240L57 246L40 252L36 248L28 245L25 260L31 268L29 267L29 270L30 275L27 275L24 280L19 282L4 279L1 282L-15 276L-18 280L-19 287L-24 282L-35 286L-41 277L-38 272L-38 268L-41 268L-41 272L-44 273L-56 267L-60 258L-77 251L-76 247L-72 246L-73 241L-80 240L-75 237L-81 231L-82 224L-88 222L-87 218L-92 214L-92 208L-89 203L-94 200L-85 200L-83 195L-80 194L-81 192L-77 190L-75 187L-80 184L-80 176L-71 176L-67 179L-64 175L-61 178L-61 172L-53 174L-52 172L-54 170L-53 169ZM-77 304L-74 301L-75 300L-72 298L-73 294L-63 294L-64 286L-62 286L-63 283L-60 283L-59 278L-53 286L-52 282L-44 284L-39 281L-40 279L-35 286L-24 282L-19 287L-18 280L-15 276L1 282L11 279L22 283L18 287L16 293L21 295L25 302L33 297L34 304L42 306L47 299L46 297L52 295L51 289L52 288L55 290L55 296L61 298L67 297L68 304L73 303L84 309L89 308L93 313L83 325L74 342L71 354L73 358L72 370L52 358L44 361L38 370L13 368L-6 370L-8 372L-5 376L-4 387L-10 391L-14 390L-16 394L-23 399L-24 392L-33 383L-48 385L-52 382L-51 380L-54 375L-58 373L-56 368L-44 365L-45 356L-50 355L-47 351L-43 353L-42 351L-44 350L-44 345L-46 344L-44 341L-49 337L-47 335L-48 327L-52 325L-54 328L-59 321L-59 323L-66 323L-74 317L-73 311ZM229 6L240 5L243 3L242 -2L244 -2L244 -5L247 -8L256 -13L261 -12L260 -8L265 -2L264 13L267 18L264 23L267 31L271 34L268 41L273 52L266 70L260 77L262 94L257 104L252 109L254 113L252 117L253 124L249 128L247 137L247 153L237 148L236 144L231 142L226 142L224 151L220 150L219 141L212 142L205 154L196 146L192 146L190 143L181 145L180 144L183 139L181 134L184 132L175 122L171 107L166 104L165 95L162 91L164 88L161 86L163 82L161 81L168 77L166 76L170 69L175 71L174 67L176 69L177 67L179 68L180 61L193 61L201 47L211 46L208 42L209 38L218 36L214 32L216 27L220 26L217 23L217 20L223 21L224 26L226 24L225 20L229 12ZM264 -3L273 -3L285 -10L288 -6L292 -6L294 -1L301 -3L299 4L303 3L308 9L304 10L307 16L306 24L301 31L304 32L309 29L315 34L323 33L328 37L328 34L331 35L336 29L339 29L340 31L337 35L340 43L337 68L339 69L336 73L347 77L346 73L357 84L363 83L369 88L376 87L372 95L368 93L366 97L356 95L357 101L351 111L359 118L355 118L352 123L336 118L337 126L340 129L332 129L334 134L333 137L340 142L343 140L346 144L355 143L352 147L356 148L357 153L361 153L359 156L361 164L357 165L356 168L361 169L360 172L355 171L356 168L352 165L349 165L348 168L350 170L345 174L336 176L334 171L328 170L328 163L325 161L319 163L313 159L311 162L303 159L302 152L304 146L298 152L292 147L278 154L273 154L267 159L264 148L262 145L248 144L249 128L253 124L252 117L254 113L252 109L257 104L262 94L260 77L266 70L273 52L268 41L271 34L267 31L264 23L267 18L265 16ZM350 -59L366 -30L367 -24L373 -24L385 -17L387 -21L385 -21L387 -25L386 -30L393 -33L397 -30L396 -27L409 -25L415 -18L416 -7L410 -1L409 7L413 13L411 19L416 17L424 21L420 26L422 31L419 32L418 40L431 42L431 49L435 51L434 64L431 64L428 61L422 65L410 63L402 70L399 67L391 71L390 72L393 75L390 78L382 80L376 78L375 86L372 88L369 88L363 83L357 84L346 73L347 77L336 72L339 69L337 68L340 43L337 35L340 31L339 29L336 29L331 35L328 34L328 37L323 33L315 34L309 29L303 32L301 31L301 30L303 30L307 21L304 10L308 9L303 3L299 4L301 -3L294 -1L292 -6L288 -6L285 -10L273 -3L264 -3L260 -8L261 -11L258 -21L259 -27L262 -27L272 -39L261 -47L270 -45L275 -50L290 -51L292 -59L297 -64L303 -65L300 -70L296 -70L296 -75L293 -75L292 -78L296 -77L297 -81L311 -75L315 -78L319 -87L325 -92L331 -87L334 -84L332 -81L349 -63L346 -64L346 -60ZM483 -76L484 -68L488 -63L494 -61L497 -56L505 -55L502 -47L505 -44L505 -35L511 -33L510 -30L516 -29L517 -24L525 -20L523 -13L517 -8L520 3L513 10L510 8L501 10L499 16L493 17L493 21L488 23L479 18L476 21L470 21L464 25L458 23L454 27L451 25L448 28L449 34L435 31L435 26L432 23L427 25L423 19L411 19L413 13L409 7L410 -1L416 -7L417 -11L414 -12L416 -14L409 -24L401 -24L392 -33L386 -30L387 -25L385 -21L387 -21L385 -17L373 -24L367 -24L364 -35L354 -50L357 -54L361 -56L361 -59L364 -62L363 -66L368 -65L371 -68L372 -82L377 -100L380 -99L381 -85L385 -83L386 -80L391 -81L395 -71L401 -72L406 -69L407 -74L414 -73L417 -69L416 -64L421 -65L420 -61L431 -63L436 -72L435 -75L442 -80L445 -89L451 -96L458 -91L458 -89L454 -89L457 -82L461 -78L467 -79L471 -75L471 -68L473 -68L478 -74Z",
  departments: [
    { code: "04", name: "Alpes-de-Haute-Provence", x: 416, y: 169, d: "M356 168L373 161L385 165L386 163L382 161L376 151L377 149L381 149L387 156L387 146L384 146L385 143L391 133L402 125L404 127L404 121L412 124L413 128L414 127L420 136L424 131L421 124L427 121L431 123L433 118L432 116L434 114L440 122L447 125L465 126L470 112L476 110L480 104L488 101L496 94L499 94L501 99L498 102L497 107L489 114L491 121L499 129L493 130L493 138L484 144L482 152L479 151L475 156L471 168L478 182L477 188L499 209L492 211L486 206L477 213L469 211L472 216L468 219L472 220L473 223L465 226L460 223L455 228L452 223L449 225L443 224L441 225L441 230L437 234L431 232L423 224L419 224L412 233L407 233L398 244L387 231L383 236L379 237L377 232L371 231L369 235L357 220L345 221L346 216L352 207L341 200L345 190L345 183L341 184L340 176L349 171L348 168L349 165L353 165L356 168L355 171L360 172L361 169Z" },
    { code: "05", name: "Hautes-Alpes", x: 434, y: 94, d: "M424 23L427 26L432 23L435 27L435 31L445 34L449 33L448 28L451 25L454 27L458 23L463 24L468 31L469 39L477 40L476 44L479 48L477 52L479 52L478 56L490 65L495 66L497 63L507 69L505 74L513 90L503 89L499 94L496 94L488 101L480 104L476 110L470 112L465 126L447 125L440 122L434 114L432 116L433 118L431 123L427 121L421 124L424 131L420 136L414 127L413 128L412 124L404 121L404 127L402 125L391 133L385 143L384 146L387 146L387 156L381 149L377 149L376 151L382 161L386 163L385 165L373 161L360 165L361 153L357 153L356 148L352 147L355 143L346 144L343 140L340 142L333 137L334 134L332 129L338 130L340 127L337 126L336 118L352 123L355 118L359 118L351 111L357 101L356 95L366 97L368 93L372 95L377 89L374 86L376 78L382 80L390 78L393 75L390 72L391 71L399 67L402 70L410 63L422 65L428 61L434 64L435 51L431 49L431 42L418 40L419 32L422 31L420 26Z" },
    { code: "06", name: "Alpes-Maritimes", x: 531, y: 206, d: "M512 268L510 267L508 266L510 266ZM511 268L509 269L509 268ZM493 139L496 141L500 149L504 151L506 158L525 163L536 172L542 172L544 176L551 177L552 174L573 171L575 167L579 167L578 174L584 181L582 188L577 189L578 194L576 198L567 202L566 209L559 213L563 226L558 232L555 230L549 236L544 236L541 239L543 241L541 243L539 238L538 242L536 240L531 241L528 247L522 246L518 256L520 263L515 259L509 264L507 262L502 263L498 267L500 270L498 273L492 269L493 266L492 265L495 255L483 250L479 244L480 239L478 233L467 232L465 226L473 222L468 219L472 216L469 211L477 213L486 206L492 211L499 209L477 188L478 182L471 168L475 156L479 151L482 152L484 144Z" },
    { code: "13", name: "Bouches-du-Rhône", x: 327, y: 263, d: "M327 318L328 319L327 318ZM329 317L328 317L328 317ZM354 321L353 321L353 321ZM321 302L320 304L317 306L319 304L318 303ZM323 313L322 313L322 313ZM325 316L326 316L326 316ZM322 303L321 303L322 303ZM321 293L323 295L325 299L325 300ZM272 290L272 291L272 290ZM257 205L270 207L282 213L289 220L291 226L305 233L320 234L344 246L352 246L360 240L364 241L368 236L372 237L372 240L375 241L373 245L362 248L360 253L362 257L358 258L365 262L362 272L372 282L361 285L363 292L360 297L365 297L369 305L361 310L359 318L354 317L352 321L344 313L341 316L323 313L327 307L324 303L327 301L324 295L320 291L311 296L291 296L288 294L284 286L286 285L283 285L283 281L277 280L274 284L275 280L273 282L271 277L272 283L267 281L271 285L268 284L268 286L272 286L267 288L273 291L277 288L270 295L268 296L240 291L237 287L241 284L241 281L234 277L201 276L203 270L212 265L210 263L211 261L213 264L227 256L228 253L223 251L230 239L235 238L245 241L243 236L248 227L247 219L249 217L247 216L247 214Z" },
    { code: "83", name: "Var", x: 424, y: 282, d: "M439 347L438 347L439 347ZM443 345L447 338L451 338L447 343ZM411 342L411 343L411 343ZM368 326L368 326L368 326ZM440 346L436 345L441 343ZM435 343L435 343L436 343ZM370 333L370 333L370 333ZM422 342L423 346L418 348L413 346ZM372 334L371 333L373 334ZM387 328L386 327L387 327ZM372 335L372 335L372 334ZM368 236L371 231L377 232L379 237L383 236L387 231L398 244L407 233L412 233L419 224L423 224L431 232L437 234L441 230L441 225L452 223L455 228L463 223L467 232L478 233L480 239L479 244L483 250L495 255L492 265L493 266L492 269L498 273L497 277L493 280L489 280L489 283L477 282L474 289L474 293L459 303L460 306L469 303L472 305L468 309L470 315L466 317L466 320L463 321L461 318L457 317L450 323L437 324L435 327L435 332L425 327L417 328L412 333L412 340L414 341L412 342L405 340L410 338L408 333L398 334L396 330L387 330L388 328L387 327L382 330L385 330L384 333L389 333L390 335L383 334L380 338L377 338L373 335L374 328L370 328L370 324L362 324L361 322L362 319L359 318L361 310L369 305L369 303L365 297L360 297L363 292L361 285L369 284L372 282L362 272L365 262L358 258L362 257L360 253L362 248L373 245L375 241Z" },
    { code: "84", name: "Vaucluse", x: 306, y: 195, d: "M271 141L277 132L283 128L288 131L287 134L294 136L288 139L284 149L274 148L273 144L274 142ZM247 153L248 144L262 145L264 148L267 159L273 154L278 154L292 147L298 152L304 146L302 152L303 159L311 162L313 159L319 163L325 161L328 163L328 170L334 171L335 175L340 176L341 184L345 183L342 201L348 203L349 207L352 207L346 216L345 221L357 220L369 235L364 241L360 240L352 246L344 246L320 234L305 233L291 226L289 220L282 213L270 207L257 205L265 200L265 196L268 196L269 192L259 180L255 181L254 177L255 165L254 161L250 161Z" },
    { code: "30", name: "Gard", x: 209, y: 200, d: "M108 168L115 174L126 177L136 175L138 172L135 170L137 167L140 165L154 174L163 175L168 169L168 166L173 169L172 165L169 164L170 157L173 155L169 152L168 147L171 143L164 135L171 133L176 124L180 126L180 130L184 132L181 134L183 139L180 144L182 146L190 143L192 146L196 146L205 154L212 142L219 141L220 150L224 151L226 142L231 142L236 144L237 148L246 151L251 158L250 161L254 161L255 165L254 177L255 181L260 181L269 194L265 196L265 199L262 203L247 214L247 216L249 217L247 219L248 227L243 236L245 241L235 238L230 239L223 251L228 253L227 256L213 264L211 263L212 261L211 261L210 263L212 265L203 270L201 276L190 271L189 268L191 265L184 256L193 257L197 248L192 234L189 234L178 223L173 224L174 218L168 215L167 211L160 214L155 212L158 205L153 199L142 201L140 207L137 207L137 209L135 206L130 214L133 217L130 217L125 216L123 210L114 215L113 213L115 209L113 207L106 207L106 201L111 198L116 191L109 185L105 186L103 182L99 183L95 180L102 177L103 170Z" },
    { code: "34", name: "Hérault", x: 109, y: 256, d: "M122 306L122 305L122 306ZM106 207L113 207L115 209L113 213L114 215L123 210L125 216L130 217L133 217L130 214L135 206L137 209L137 207L140 207L142 201L153 199L158 205L155 212L160 214L167 211L168 215L174 218L173 224L178 223L189 234L192 234L197 248L193 257L186 256L184 256L188 259L187 261L177 262L169 265L146 282L146 285L137 287L123 304L110 302L93 313L89 308L84 309L73 303L68 304L67 297L61 298L55 296L55 290L52 288L51 289L52 295L46 297L47 299L41 307L34 304L33 297L25 302L21 295L16 293L18 287L22 283L19 281L25 279L28 274L30 275L29 270L29 267L31 268L25 260L28 245L36 248L40 252L57 246L58 241L65 238L73 240L72 232L75 229L72 224L73 219L90 222L94 220L92 215L96 210L104 210Z" },
  ],
} as const;
