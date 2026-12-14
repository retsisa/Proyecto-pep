import aceiteImg from './assets/images/aceite_oliva_1779389688034.png';
import cafeImg from './assets/images/cafe_bag_1779389706039.png';
import detergenteImg from './assets/images/detergente_bottle_1779389721021.png';
import snacksImg from './assets/images/snacks_bag_1779389735210.png';
import waterImg from './assets/images/floating_water_bottle_1779389749958.png';
import grainImg from './assets/images/floating_grain_bag_1779389769087.png';
import cargoImg from './assets/images/floating_cardboard_box_1779389784079.png';

export const ASSETS = {
  oliveOil: aceiteImg,
  coffeeBag: cafeImg,
  detergentBottle: detergenteImg,
  snacksBag: snacksImg,
  floatingWaterBottle: waterImg,
  floatingGrainBag: grainImg,
  floatingCargoBoxes: cargoImg,
};

export const PRODUCTS = [
  {
    id: 'aceite-oliva',
    name: 'Aceite de Oliva Premium',
    category: 'Alimentos',
    image: ASSETS.oliveOil,
    description: 'Aceite de oliva virgen extra de primera extracción en frío, cultivado bajo estándares sostenibles.',
    longDescription: 'Nuestro Aceite de Oliva Premium se extrae únicamente mediante procedimientos mecánicos de aceitunas seleccionadas en su punto ideal de maduración. Procede de olivares con certificación de agricultura ecológica, garantizando un sabor excepcionalmente puro, notas herbáceas frescas y una acidez máxima inferior al 0.2%. Diseñado para su distribución masiva a cadenas de retail y exportación premium.',
    bulkUnitPriceUsd: 4800,
    minOrderQuantityTons: 10,
    sustainabilityRating: 96,
    certifications: ['USDA Organic', 'ISO 14001', 'HACCP', 'Denominación de Origen Protegida'],
  },
  {
    id: 'cafe-exportacion',
    name: 'Café de Exportación',
    category: 'Bebidas / Café',
    image: ASSETS.coffeeBag,
    description: 'Granos de café de especialidad Arábica, cultivados a gran altura con trazabilidad completa.',
    longDescription: 'Granos de café premium seleccionados a mano en plantaciones de sombra a más de 1,500 metros sobre el nivel del mar. Sometido a un proceso de lavado meticuloso y secado al sol. Ofrece un perfil de taza equilibrado, con notas de chocolate oscuro, cítricos y un cuerpo sedoso, ideal para tostadores gourmet y mayoristas internacionales.',
    bulkUnitPriceUsd: 6200,
    minOrderQuantityTons: 5,
    sustainabilityRating: 94,
    certifications: ['Fairtrade Certified', 'Rainforest Alliance', 'UTZ Certified'],
  },
  {
    id: 'detergente-industrial',
    name: 'Detergente Industrial',
    category: 'Cuidado del Hogar',
    image: ASSETS.detergentBottle,
    description: 'Fórmula concentrada ultralavable de alta eficiencia biodegradable para grandes volúmenes.',
    longDescription: 'Detergente de nivel industrial diseñado para la remoción profunda de manchas en operaciones de lavandería de alta escala u hotelería. Nuestra fórmula avanzada utiliza tensioactivos biodegradables y enzimas activas que operan de manera óptima incluso en ciclos de agua fría, reduciendo el consumo energético.',
    bulkUnitPriceUsd: 1550,
    minOrderQuantityTons: 15,
    sustainabilityRating: 88,
    certifications: ['EU Ecolabel', 'Biodegradable certified', 'ISO 9001'],
  },
  {
    id: 'snacks-saludables',
    name: 'Snacks Saludables',
    category: 'Alimentos / Snacks',
    image: ASSETS.snacksBag,
    description: 'Mix gourmet de semillas, frutos secos y granos ancestrales deshidratados con cero sodio añadido.',
    longDescription: 'Deliciosa e innovadora mezcla de nueces, semillas de calabaza, quinua inflada y arándanos deshidratados de origen ético. Producido mediante horneado lento sin aceites añadidos dañinos ni aditivos sintéticos. Diseñado para responder a la creciente demanda mundial de snacks sanos.',
    bulkUnitPriceUsd: 3900,
    minOrderQuantityTons: 8,
    sustainabilityRating: 92,
    certifications: ['Non-GMO Project', 'Gluten-Free Certified', 'Kosher Certified'],
  },
];

export const CORE_STATS = [
  {
    label: 'Productos Entregados',
    value: '1M+',
    targetNumber: 1350000,
    subtext: 'Distribuidos con logística integrada',
    accent: 'cyan',
  },
  {
    label: 'Socios Globales',
    value: '500+',
    targetNumber: 520,
    subtext: 'Grandes importadores y retailers',
    accent: 'purple',
  },
  {
    label: 'Satisfacción del Cliente',
    value: '98%',
    targetNumber: 98,
    subtext: 'Evaluación y control de calidad auditados',
    accent: 'teal',
  },
];
