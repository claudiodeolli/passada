import type { NumberRange } from '../domain/paceType';
import type { TreadmillModel } from '../domain/treadmill';

type Limits = readonly [min: number, max: number];

/** Used where the published sheet only states the maximum speed. */
const ASSUMED_MINIMUM_KMH = 1;

const upTo = (max: number): Limits => [ASSUMED_MINIMUM_KMH, max];
const toRange = ([min, max]: Limits): NumberRange => ({ min, max });

const LIFE_FITNESS = 'https://lifefitness.com/pt-br/catalog/cardio/esteiras';
const AECWEB = 'https://www.aecweb.com.br/produto';
const JOHNSON = 'https://www.johnsonfitness.com';
const PRECOR = 'https://static.precor.com/sell-sheet/all/TRM';
const BUSCAPE = 'https://www.buscape.com.br/esteira';
const CENTAURO = 'https://www.centauro.com.br';

const CATALOG_ROWS: readonly (readonly [
  brand: string, model: string, speed: Limits, incline: Limits | null, sourceUrl: string, supportsFtms?: boolean,
])[] = [
  ['Athletic', 'Advanced 580T', upTo(16), null, `${CENTAURO}/esteira-ergometrica-athletic-advanced-580t-16-km-h-220v-m133ld-mktp.html`],
  ['Athletic', 'Profissional 2.0T', [1, 16], null, `${CENTAURO}/esteira-ergometrica-athletic-profissional-2-0t-16-km-h-220v-m133rr-mktp.html`],
  ['BH Fitness', 'LK6000', [1, 22], [0, 15], 'https://fitemirates.com/?p=42953'],
  ['Domyos', 'RUN100E', upTo(14), null, 'https://www.decathlon.ie/p/329423-131251-compact-treadmill-run100e.html'],
  ['Domyos', 'T540C', upTo(16), [0, 10], 'https://www.decathlon.mt/p/998618130-608041-treadmill-t540c-second-life.html'],
  ['Horizon', '7.0 AT', [0.8, 19.3], [0, 15], 'https://www.horizonfitness.com/horizon-7-0-at-treadmill', true],
  ['Horizon', '7.4 AT', [0.8, 19.3], [0, 15], 'https://www.horizonfitness.com/horizon-7-4-at-treadmill', true],
  ['Horizon', '7.8 AT', [0.8, 19.3], [0, 15], 'https://www.horizonfitness.com/horizon-7-8-at-treadmill', true],
  ['Kikos', 'KX9000', upTo(20), null, `${BUSCAPE}/conteudo/melhor-esteira-profissional`],
  ['Life Fitness', '95T', [0.8, 23], null, 'https://www.libble.de/life-fitness-95te/p/803421/?page=0068'],
  ['Life Fitness', 'Aspire', [0.8, 20], null, `${LIFE_FITNESS}/aspire-treadmill`],
  ['Life Fitness', 'Integrity / Integrity+', [0.8, 23], [0, 15], `${LIFE_FITNESS}/integrity-commercial-treadmill`],
  ['Life Fitness', 'T3', [0.8, 19], null, `${LIFE_FITNESS}/t3-treadmill`],
  ['Life Fitness', 'T5', [0.8, 19], [0, 15], `${LIFE_FITNESS}/t5-treadmill`],
  ['Matrix', 'Endurance', [0.8, 19.3], [0, 15], 'https://akfit.com/collections/commercial-cardio/products/matrix-endurance-led-treadmill'],
  ['Matrix', 'Performance', [0.8, 23], [0, 18], `${JOHNSON}/Matrix-Performance-LED-Treadmill-P36860.aspx`],
  ['Matrix', 'Performance Plus', [0.8, 26], [0, 20], `${JOHNSON}/Matrix-Performance-Plus-GT-LED-Treadmill-P36866.aspx`],
  ['Movement', 'LX160 GII', upTo(18), null, `${AECWEB}/esteira-lx160-gii/24014`],
  ['Movement', 'LX160 GIII', [1.5, 18], null, `${AECWEB}/esteira-lx160-giii/24011`],
  ['Movement', 'LX160 GIIIi', [1.2, 18], [0, 12], `${AECWEB}/esteira-lx160-giiii/24009`],
  ['Movement', 'R5i', upTo(16), [0, 12], `${BUSCAPE}/esteira-eletrica-residencial-bluetooth-r5i-220v-movement`],
  ['Movement', 'RT250 GII', [1.2, 18], [0, 15], `${AECWEB}/esteira-profissional-rt250-gii/24248`],
  ['NordicTrack', 'Commercial 1750', upTo(19.3), [-3, 12], 'https://nordictrack.com/treadmills/commercial-1750-treadmill'],
  ['NordicTrack', 'Commercial 2450', upTo(22.5), [-3, 12], 'https://nordictrack.com/product/commercial-2450-treadmill'],
  ['Precor', 'TRM 835', [0.8, 25.5], [-3, 15], `${PRECOR}/TRM835-Product-Brochure-ENG.pdf`],
  ['Precor', 'TRM 885', [0.8, 25.5], [-3, 15], `${PRECOR}/TRM885-Product-Brochure-ENG.pdf`],
  ['Sole', 'F63', upTo(19.3), [0, 15], 'https://soletreadmills.com/products/sole-f63'],
  ['Speedo', 'TR4', upTo(16), null, 'https://www.casasbahia.com.br/esteira-ergometrica-speedo-tr4-c-inclinacao-eletronica-e-amortecimento-motor-dc-35hp-ate-16km-h/p/1553773425'],
  ['Speedo', 'TR6', upTo(20), null, `${CENTAURO}/esteira-speedo-tr6-com-inclinacao-eletronica-e-amortecimento---motor-ac-3hp-ate-20km-h--220v--m0whgj-mktp.html`],
  ['Speedo', 'TR7', upTo(18), null, `${CENTAURO}/esteira-ergometrica-speedo-tr7-painel-led-para-corrida---motor-dc-5-0hp-ate-18km-h--220v--m0wi6b-mktp.html`],
  ['Speedo', 'TR8 Pro', upTo(18), null, `${CENTAURO}/esteira-speedo-tr8-pro--c--android-painel-touch-screen-wifi---motor-ac-4-0hp-ate-18km-h--110v--m0widx-mktp.html`],
  ['Star Trac', '10TRx FreeRunner', [0.8, 24], [0, 20], 'https://www.corehandf.com/products/star-trac-freerunner%E2%84%A2-10trx'],
  ['Star Trac', '4TR', [0.8, 20], [0, 15], 'https://shop.corehandf.com/products/4tr-treadmill'],
  ['Star Trac', '8TR', [0.8, 20], [0, 15], 'https://corehandf.com/product/startrac-8tr-treadmill/'],
  ['Technogym', 'Excite Run 1000', [0.8, 27], [0, 18], 'https://www.scribd.com/document/599598665/EXCITE-Cat-EN'],
  ['Technogym', 'MyRun', [0.8, 20], [0, 12], 'https://www.appliancesonline.com.au/andoo/product/technogym-myrun-treadmill-dckn2'],
  ['Technogym', 'Run', [0.2, 25], [0, 15], 'https://www.t3.com/reviews/technogym-run-review'],
  ['Technogym', 'Skillrun', [0.2, 30], [-3, 25], 'https://pdf.archiexpo.com/pdf/technogym/skillrun/5169-321079.html'],
];

export const TREADMILL_CATALOG: readonly TreadmillModel[] = CATALOG_ROWS.map(
  ([brand, model, speed, incline, sourceUrl, supportsFtms = false]) => ({
    brand, model, speedKmh: toRange(speed), inclinePercent: incline && toRange(incline), sourceUrl, supportsFtms,
  }),
);
