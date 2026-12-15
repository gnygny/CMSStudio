import {
  geoBounds,
  geoEqualEarth,
  geoEquirectangular,
  geoGraticule,
  geoGraticule10,
  geoMercator,
  geoNaturalEarth1,
  geoPath,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon } from 'geojson';
import countries110m from 'world-atlas/countries-110m.json';
import countries50m from 'world-atlas/countries-50m.json';
import type { WorldMapContinentId, WorldMapDatum, WorldMapScope } from '../types/cms';

export type WorldAtlasProjectionId = 'natural-earth' | 'equal-earth' | 'equirectangular';

export interface WorldMapRegionDef {
  code: string;
  name: string;
  continent: string;
  cx: number;
  cy: number;
  path: string;
  isFocused?: boolean;
}

export interface WorldMapCityMarker {
  name: string;
  x: number;
  y: number;
  isCapital: boolean;
  lon: number;
  lat: number;
}

export interface WorldMapNeighborLabel {
  code: string;
  name: string;
  x: number;
  y: number;
}

export interface WorldMapScaleBar {
  km: number;
  widthPx: number;
  label: string;
}

export interface CompiledWorldAtlas {
  projectionId: WorldAtlasProjectionId;
  projectionLabel: string;
  atlasScale: '110m' | '50m';
  scope: WorldMapScope;
  focusKey: string;
  focusLabel: string;
  isRectangularFrame: boolean;
  width: number;
  height: number;
  spherePath: string;
  graticulePath: string;
  equatorPath: string;
  regions: WorldMapRegionDef[];
  byCode: Map<string, WorldMapRegionDef>;
  cities: WorldMapCityMarker[];
  neighborLabels: WorldMapNeighborLabel[];
  scaleBar?: WorldMapScaleBar;
}

export interface ContinentPresetMeta {
  id: WorldMapContinentId;
  label: string;
  description: string;
  /** Geographic fit box [[minLon, minLat], [maxLon, maxLat]] */
  fitBox: [[number, number], [number, number]];
  sampleData: WorldMapDatum[];
}

export const WORLD_MAP_CONTINENTS: ContinentPresetMeta[] = [
  {
    id: 'Europe',
    label: 'Europe',
    description: 'Western, Northern, Central & Eastern Europe',
    fitBox: [[-14, 34], [42, 70]],
    sampleData: [
      { id: 'eu-fr', code: 'FR', name: 'France', value: 86 },
      { id: 'eu-de', code: 'DE', name: 'Germany', value: 94 },
      { id: 'eu-gb', code: 'GB', name: 'United Kingdom', value: 78 },
      { id: 'eu-it', code: 'IT', name: 'Italy', value: 68 },
      { id: 'eu-es', code: 'ES', name: 'Spain', value: 61 },
      { id: 'eu-ch', code: 'CH', name: 'Switzerland', value: 74 },
      { id: 'eu-nl', code: 'NL', name: 'Netherlands', value: 65 },
      { id: 'eu-se', code: 'SE', name: 'Sweden', value: 57 },
      { id: 'eu-pl', code: 'PL', name: 'Poland', value: 52 },
      { id: 'eu-no', code: 'NO', name: 'Norway', value: 49 },
    ],
  },
  {
    id: 'North America',
    label: 'North America',
    description: 'Canada, United States, Mexico & Caribbean',
    fitBox: [[-146, 10], [-52, 71]],
    sampleData: [
      { id: 'na-us', code: 'US', name: 'United States', value: 95 },
      { id: 'na-ca', code: 'CA', name: 'Canada', value: 74 },
      { id: 'na-mx', code: 'MX', name: 'Mexico', value: 62 },
      { id: 'na-cu', code: 'CU', name: 'Cuba', value: 34 },
      { id: 'na-cr', code: 'CR', name: 'Costa Rica', value: 46 },
      { id: 'na-pa', code: 'PA', name: 'Panama', value: 39 },
      { id: 'na-gt', code: 'GT', name: 'Guatemala', value: 28 },
    ],
  },
  {
    id: 'South America',
    label: 'South America',
    description: 'Andean, Amazonian & Southern Cone nations',
    fitBox: [[-84, -56], [-33, 14]],
    sampleData: [
      { id: 'sa-br', code: 'BR', name: 'Brazil', value: 92 },
      { id: 'sa-ar', code: 'AR', name: 'Argentina', value: 71 },
      { id: 'sa-cl', code: 'CL', name: 'Chile', value: 66 },
      { id: 'sa-co', code: 'CO', name: 'Colombia', value: 59 },
      { id: 'sa-pe', code: 'PE', name: 'Peru', value: 51 },
      { id: 'sa-uy', code: 'UY', name: 'Uruguay', value: 44 },
      { id: 'sa-ec', code: 'EC', name: 'Ecuador', value: 38 },
    ],
  },
  {
    id: 'Asia',
    label: 'Asia',
    description: 'East, South, Southeast & Central Asia',
    fitBox: [[58, -10], [148, 55]],
    sampleData: [
      { id: 'as-jp', code: 'JP', name: 'Japan', value: 91 },
      { id: 'as-kr', code: 'KR', name: 'South Korea', value: 84 },
      { id: 'as-in', code: 'IN', name: 'India', value: 88 },
      { id: 'as-cn', code: 'CN', name: 'China', value: 79 },
      { id: 'as-sg', code: 'SG', name: 'Singapore', value: 76 },
      { id: 'as-id', code: 'ID', name: 'Indonesia', value: 62 },
      { id: 'as-vn', code: 'VN', name: 'Vietnam', value: 55 },
      { id: 'as-th', code: 'TH', name: 'Thailand', value: 49 },
      { id: 'as-my', code: 'MY', name: 'Malaysia', value: 53 },
    ],
  },
  {
    id: 'Africa',
    label: 'Africa',
    description: 'North, West, East, Central & Southern Africa',
    fitBox: [[-20, -36], [53, 38]],
    sampleData: [
      { id: 'af-za', code: 'ZA', name: 'South Africa', value: 82 },
      { id: 'af-eg', code: 'EG', name: 'Egypt', value: 76 },
      { id: 'af-ma', code: 'MA', name: 'Morocco', value: 71 },
      { id: 'af-ng', code: 'NG', name: 'Nigeria', value: 85 },
      { id: 'af-ke', code: 'KE', name: 'Kenya', value: 67 },
      { id: 'af-gh', code: 'GH', name: 'Ghana', value: 54 },
      { id: 'af-sn', code: 'SN', name: 'Senegal', value: 48 },
      { id: 'af-et', code: 'ET', name: 'Ethiopia', value: 59 },
    ],
  },
  {
    id: 'Middle East',
    label: 'Middle East',
    description: 'Arabian Peninsula, Levant & Persian Gulf',
    fitBox: [[31, 11], [65, 42]],
    sampleData: [
      { id: 'me-ae', code: 'AE', name: 'United Arab Emirates', value: 89 },
      { id: 'me-sa', code: 'SA', name: 'Saudi Arabia', value: 81 },
      { id: 'me-qa', code: 'QA', name: 'Qatar', value: 74 },
      { id: 'me-il', code: 'IL', name: 'Israel', value: 69 },
      { id: 'me-jo', code: 'JO', name: 'Jordan', value: 52 },
      { id: 'me-om', code: 'OM', name: 'Oman', value: 58 },
      { id: 'me-kw', code: 'KW', name: 'Kuwait', value: 61 },
    ],
  },
  {
    id: 'Oceania',
    label: 'Oceania',
    description: 'Australia, New Zealand & Pacific Islands',
    fitBox: [[110, -48], [180, -2]],
    sampleData: [
      { id: 'oc-au', code: 'AU', name: 'Australia', value: 91 },
      { id: 'oc-nz', code: 'NZ', name: 'New Zealand', value: 77 },
      { id: 'oc-pg', code: 'PG', name: 'Papua New Guinea', value: 38 },
      { id: 'oc-fj', code: 'FJ', name: 'Fiji', value: 46 },
      { id: 'oc-nc', code: 'NC', name: 'New Caledonia', value: 33 },
    ],
  },
];

interface CountryMeta {
  code: string;
  name: string;
  continent: string;
}

// Complete ISO 3166-1 numeric -> ISO-2 + clean name + continent map for Natural Earth 110m countries
const ISO_NUM_TO_META: Record<string, CountryMeta> = {
  '004': { code: 'AF', name: 'Afghanistan', continent: 'Asia' },
  '008': { code: 'AL', name: 'Albania', continent: 'Europe' },
  '012': { code: 'DZ', name: 'Algeria', continent: 'Africa' },
  '024': { code: 'AO', name: 'Angola', continent: 'Africa' },
  '031': { code: 'AZ', name: 'Azerbaijan', continent: 'Asia' },
  '032': { code: 'AR', name: 'Argentina', continent: 'South America' },
  '036': { code: 'AU', name: 'Australia', continent: 'Oceania' },
  '040': { code: 'AT', name: 'Austria', continent: 'Europe' },
  '044': { code: 'BS', name: 'Bahamas', continent: 'North America' },
  '050': { code: 'BD', name: 'Bangladesh', continent: 'Asia' },
  '051': { code: 'AM', name: 'Armenia', continent: 'Asia' },
  '056': { code: 'BE', name: 'Belgium', continent: 'Europe' },
  '064': { code: 'BT', name: 'Bhutan', continent: 'Asia' },
  '068': { code: 'BO', name: 'Bolivia', continent: 'South America' },
  '070': { code: 'BA', name: 'Bosnia & Herzegovina', continent: 'Europe' },
  '072': { code: 'BW', name: 'Botswana', continent: 'Africa' },
  '076': { code: 'BR', name: 'Brazil', continent: 'South America' },
  '084': { code: 'BZ', name: 'Belize', continent: 'North America' },
  '090': { code: 'SB', name: 'Solomon Islands', continent: 'Oceania' },
  '096': { code: 'BN', name: 'Brunei', continent: 'Asia' },
  '100': { code: 'BG', name: 'Bulgaria', continent: 'Europe' },
  '104': { code: 'MM', name: 'Myanmar', continent: 'Asia' },
  '108': { code: 'BI', name: 'Burundi', continent: 'Africa' },
  '112': { code: 'BY', name: 'Belarus', continent: 'Europe' },
  '116': { code: 'KH', name: 'Cambodia', continent: 'Asia' },
  '120': { code: 'CM', name: 'Cameroon', continent: 'Africa' },
  '124': { code: 'CA', name: 'Canada', continent: 'North America' },
  '140': { code: 'CF', name: 'Central African Republic', continent: 'Africa' },
  '144': { code: 'LK', name: 'Sri Lanka', continent: 'Asia' },
  '148': { code: 'TD', name: 'Chad', continent: 'Africa' },
  '152': { code: 'CL', name: 'Chile', continent: 'South America' },
  '156': { code: 'CN', name: 'China', continent: 'Asia' },
  '158': { code: 'TW', name: 'Taiwan', continent: 'Asia' },
  '170': { code: 'CO', name: 'Colombia', continent: 'South America' },
  '178': { code: 'CG', name: 'Republic of the Congo', continent: 'Africa' },
  '180': { code: 'CD', name: 'DR Congo', continent: 'Africa' },
  '188': { code: 'CR', name: 'Costa Rica', continent: 'North America' },
  '191': { code: 'HR', name: 'Croatia', continent: 'Europe' },
  '192': { code: 'CU', name: 'Cuba', continent: 'North America' },
  '196': { code: 'CY', name: 'Cyprus', continent: 'Europe' },
  '203': { code: 'CZ', name: 'Czechia', continent: 'Europe' },
  '204': { code: 'BJ', name: 'Benin', continent: 'Africa' },
  '208': { code: 'DK', name: 'Denmark', continent: 'Europe' },
  '214': { code: 'DO', name: 'Dominican Republic', continent: 'North America' },
  '218': { code: 'EC', name: 'Ecuador', continent: 'South America' },
  '222': { code: 'SV', name: 'El Salvador', continent: 'North America' },
  '226': { code: 'GQ', name: 'Equatorial Guinea', continent: 'Africa' },
  '231': { code: 'ET', name: 'Ethiopia', continent: 'Africa' },
  '232': { code: 'ER', name: 'Eritrea', continent: 'Africa' },
  '233': { code: 'EE', name: 'Estonia', continent: 'Europe' },
  '238': { code: 'FK', name: 'Falkland Islands', continent: 'South America' },
  '242': { code: 'FJ', name: 'Fiji', continent: 'Oceania' },
  '246': { code: 'FI', name: 'Finland', continent: 'Europe' },
  '250': { code: 'FR', name: 'France', continent: 'Europe' },
  '262': { code: 'DJ', name: 'Djibouti', continent: 'Africa' },
  '266': { code: 'GA', name: 'Gabon', continent: 'Africa' },
  '268': { code: 'GE', name: 'Georgia', continent: 'Asia' },
  '270': { code: 'GM', name: 'Gambia', continent: 'Africa' },
  '275': { code: 'PS', name: 'Palestine', continent: 'Middle East' },
  '276': { code: 'DE', name: 'Germany', continent: 'Europe' },
  '288': { code: 'GH', name: 'Ghana', continent: 'Africa' },
  '300': { code: 'GR', name: 'Greece', continent: 'Europe' },
  '304': { code: 'GL', name: 'Greenland', continent: 'North America' },
  '320': { code: 'GT', name: 'Guatemala', continent: 'North America' },
  '324': { code: 'GN', name: 'Guinea', continent: 'Africa' },
  '328': { code: 'GY', name: 'Guyana', continent: 'South America' },
  '332': { code: 'HT', name: 'Haiti', continent: 'North America' },
  '340': { code: 'HN', name: 'Honduras', continent: 'North America' },
  '348': { code: 'HU', name: 'Hungary', continent: 'Europe' },
  '352': { code: 'IS', name: 'Iceland', continent: 'Europe' },
  '356': { code: 'IN', name: 'India', continent: 'Asia' },
  '360': { code: 'ID', name: 'Indonesia', continent: 'Asia' },
  '364': { code: 'IR', name: 'Iran', continent: 'Middle East' },
  '368': { code: 'IQ', name: 'Iraq', continent: 'Middle East' },
  '372': { code: 'IE', name: 'Ireland', continent: 'Europe' },
  '376': { code: 'IL', name: 'Israel', continent: 'Middle East' },
  '380': { code: 'IT', name: 'Italy', continent: 'Europe' },
  '384': { code: 'CI', name: "Côte d'Ivoire", continent: 'Africa' },
  '388': { code: 'JM', name: 'Jamaica', continent: 'North America' },
  '392': { code: 'JP', name: 'Japan', continent: 'Asia' },
  '398': { code: 'KZ', name: 'Kazakhstan', continent: 'Asia' },
  '400': { code: 'JO', name: 'Jordan', continent: 'Middle East' },
  '404': { code: 'KE', name: 'Kenya', continent: 'Africa' },
  '408': { code: 'KP', name: 'North Korea', continent: 'Asia' },
  '410': { code: 'KR', name: 'South Korea', continent: 'Asia' },
  '414': { code: 'KW', name: 'Kuwait', continent: 'Middle East' },
  '417': { code: 'KG', name: 'Kyrgyzstan', continent: 'Asia' },
  '418': { code: 'LA', name: 'Laos', continent: 'Asia' },
  '422': { code: 'LB', name: 'Lebanon', continent: 'Middle East' },
  '426': { code: 'LS', name: 'Lesotho', continent: 'Africa' },
  '428': { code: 'LV', name: 'Latvia', continent: 'Europe' },
  '430': { code: 'LR', name: 'Liberia', continent: 'Africa' },
  '434': { code: 'LY', name: 'Libya', continent: 'Africa' },
  '440': { code: 'LT', name: 'Lithuania', continent: 'Europe' },
  '442': { code: 'LU', name: 'Luxembourg', continent: 'Europe' },
  '450': { code: 'MG', name: 'Madagascar', continent: 'Africa' },
  '454': { code: 'MW', name: 'Malawi', continent: 'Africa' },
  '458': { code: 'MY', name: 'Malaysia', continent: 'Asia' },
  '466': { code: 'ML', name: 'Mali', continent: 'Africa' },
  '478': { code: 'MR', name: 'Mauritania', continent: 'Africa' },
  '484': { code: 'MX', name: 'Mexico', continent: 'North America' },
  '496': { code: 'MN', name: 'Mongolia', continent: 'Asia' },
  '498': { code: 'MD', name: 'Moldova', continent: 'Europe' },
  '499': { code: 'ME', name: 'Montenegro', continent: 'Europe' },
  '504': { code: 'MA', name: 'Morocco', continent: 'Africa' },
  '508': { code: 'MZ', name: 'Mozambique', continent: 'Africa' },
  '512': { code: 'OM', name: 'Oman', continent: 'Middle East' },
  '516': { code: 'NA', name: 'Namibia', continent: 'Africa' },
  '524': { code: 'NP', name: 'Nepal', continent: 'Asia' },
  '528': { code: 'NL', name: 'Netherlands', continent: 'Europe' },
  '540': { code: 'NC', name: 'New Caledonia', continent: 'Oceania' },
  '548': { code: 'VU', name: 'Vanuatu', continent: 'Oceania' },
  '554': { code: 'NZ', name: 'New Zealand', continent: 'Oceania' },
  '558': { code: 'NI', name: 'Nicaragua', continent: 'North America' },
  '562': { code: 'NE', name: 'Niger', continent: 'Africa' },
  '566': { code: 'NG', name: 'Nigeria', continent: 'Africa' },
  '578': { code: 'NO', name: 'Norway', continent: 'Europe' },
  '586': { code: 'PK', name: 'Pakistan', continent: 'Asia' },
  '591': { code: 'PA', name: 'Panama', continent: 'North America' },
  '598': { code: 'PG', name: 'Papua New Guinea', continent: 'Oceania' },
  '600': { code: 'PY', name: 'Paraguay', continent: 'South America' },
  '604': { code: 'PE', name: 'Peru', continent: 'South America' },
  '608': { code: 'PH', name: 'Philippines', continent: 'Asia' },
  '616': { code: 'PL', name: 'Poland', continent: 'Europe' },
  '620': { code: 'PT', name: 'Portugal', continent: 'Europe' },
  '624': { code: 'GW', name: 'Guinea-Bissau', continent: 'Africa' },
  '626': { code: 'TL', name: 'Timor-Leste', continent: 'Asia' },
  '630': { code: 'PR', name: 'Puerto Rico', continent: 'North America' },
  '634': { code: 'QA', name: 'Qatar', continent: 'Middle East' },
  '642': { code: 'RO', name: 'Romania', continent: 'Europe' },
  '643': { code: 'RU', name: 'Russia', continent: 'Europe / Asia' },
  '646': { code: 'RW', name: 'Rwanda', continent: 'Africa' },
  '682': { code: 'SA', name: 'Saudi Arabia', continent: 'Middle East' },
  '686': { code: 'SN', name: 'Senegal', continent: 'Africa' },
  '688': { code: 'RS', name: 'Serbia', continent: 'Europe' },
  '694': { code: 'SL', name: 'Sierra Leone', continent: 'Africa' },
  '703': { code: 'SK', name: 'Slovakia', continent: 'Europe' },
  '704': { code: 'VN', name: 'Vietnam', continent: 'Asia' },
  '705': { code: 'SI', name: 'Slovenia', continent: 'Europe' },
  '706': { code: 'SO', name: 'Somalia', continent: 'Africa' },
  '710': { code: 'ZA', name: 'South Africa', continent: 'Africa' },
  '716': { code: 'ZW', name: 'Zimbabwe', continent: 'Africa' },
  '724': { code: 'ES', name: 'Spain', continent: 'Europe' },
  '728': { code: 'SS', name: 'South Sudan', continent: 'Africa' },
  '729': { code: 'SD', name: 'Sudan', continent: 'Africa' },
  '732': { code: 'EH', name: 'Western Sahara', continent: 'Africa' },
  '740': { code: 'SR', name: 'Suriname', continent: 'South America' },
  '748': { code: 'SZ', name: 'Eswatini', continent: 'Africa' },
  '752': { code: 'SE', name: 'Sweden', continent: 'Europe' },
  '756': { code: 'CH', name: 'Switzerland', continent: 'Europe' },
  '760': { code: 'SY', name: 'Syria', continent: 'Middle East' },
  '762': { code: 'TJ', name: 'Tajikistan', continent: 'Asia' },
  '764': { code: 'TH', name: 'Thailand', continent: 'Asia' },
  '768': { code: 'TG', name: 'Togo', continent: 'Africa' },
  '780': { code: 'TT', name: 'Trinidad & Tobago', continent: 'North America' },
  '784': { code: 'AE', name: 'United Arab Emirates', continent: 'Middle East' },
  '788': { code: 'TN', name: 'Tunisia', continent: 'Africa' },
  '792': { code: 'TR', name: 'Turkey', continent: 'Asia' },
  '795': { code: 'TM', name: 'Turkmenistan', continent: 'Asia' },
  '800': { code: 'UG', name: 'Uganda', continent: 'Africa' },
  '804': { code: 'UA', name: 'Ukraine', continent: 'Europe' },
  '807': { code: 'MK', name: 'North Macedonia', continent: 'Europe' },
  '818': { code: 'EG', name: 'Egypt', continent: 'Africa' },
  '826': { code: 'GB', name: 'United Kingdom', continent: 'Europe' },
  '834': { code: 'TZ', name: 'Tanzania', continent: 'Africa' },
  '840': { code: 'US', name: 'United States', continent: 'North America' },
  '854': { code: 'BF', name: 'Burkina Faso', continent: 'Africa' },
  '858': { code: 'UY', name: 'Uruguay', continent: 'South America' },
  '860': { code: 'UZ', name: 'Uzbekistan', continent: 'Asia' },
  '862': { code: 'VE', name: 'Venezuela', continent: 'South America' },
  '887': { code: 'YE', name: 'Yemen', continent: 'Middle East' },
  '894': { code: 'ZM', name: 'Zambia', continent: 'Africa' },
  // High-detail 1:50m territories & city-states
  '020': { code: 'AD', name: 'Andorra', continent: 'Europe' },
  '048': { code: 'BH', name: 'Bahrain', continent: 'Middle East' },
  '344': { code: 'HK', name: 'Hong Kong', continent: 'Asia' },
  '438': { code: 'LI', name: 'Liechtenstein', continent: 'Europe' },
  '470': { code: 'MT', name: 'Malta', continent: 'Europe' },
  '480': { code: 'MU', name: 'Mauritius', continent: 'Africa' },
  '492': { code: 'MC', name: 'Monaco', continent: 'Europe' },
  '674': { code: 'SM', name: 'San Marino', continent: 'Europe' },
  '702': { code: 'SG', name: 'Singapore', continent: 'Asia' },
};

const NAME_FALLBACK_META: Record<string, CountryMeta> = {
  Kosovo: { code: 'XK', name: 'Kosovo', continent: 'Europe' },
  Somaliland: { code: 'XS', name: 'Somaliland', continent: 'Africa' },
  'N. Cyprus': { code: 'XN', name: 'Northern Cyprus', continent: 'Europe' },
  Singapore: { code: 'SG', name: 'Singapore', continent: 'Asia' },
  'Hong Kong': { code: 'HK', name: 'Hong Kong', continent: 'Asia' },
};

interface CityCoord {
  name: string;
  lon: number;
  lat: number;
  isCapital?: boolean;
}

// Curated capitals & major cities for crisp cartographic orientation in per-country focus mode
const COUNTRY_MAJOR_CITIES: Record<string, CityCoord[]> = {
  FR: [
    { name: 'Paris', lon: 2.35, lat: 48.86, isCapital: true },
    { name: 'Lyon', lon: 4.83, lat: 45.76 },
    { name: 'Marseille', lon: 5.37, lat: 43.3 },
    { name: 'Bordeaux', lon: -0.58, lat: 44.84 },
    { name: 'Lille', lon: 3.06, lat: 50.63 },
    { name: 'Strasbourg', lon: 7.75, lat: 48.57 },
  ],
  US: [
    { name: 'Washington, D.C.', lon: -77.04, lat: 38.91, isCapital: true },
    { name: 'New York', lon: -74.01, lat: 40.71 },
    { name: 'Chicago', lon: -87.63, lat: 41.88 },
    { name: 'Los Angeles', lon: -118.24, lat: 34.05 },
    { name: 'San Francisco', lon: -122.42, lat: 37.77 },
    { name: 'Dallas', lon: -96.8, lat: 32.78 },
  ],
  GB: [
    { name: 'London', lon: -0.13, lat: 51.51, isCapital: true },
    { name: 'Manchester', lon: -2.24, lat: 53.48 },
    { name: 'Edinburgh', lon: -3.19, lat: 55.95 },
    { name: 'Bristol', lon: -2.59, lat: 51.45 },
    { name: 'Belfast', lon: -5.93, lat: 54.6 },
  ],
  DE: [
    { name: 'Berlin', lon: 13.4, lat: 52.52, isCapital: true },
    { name: 'Munich', lon: 11.58, lat: 48.14 },
    { name: 'Hamburg', lon: 9.99, lat: 53.55 },
    { name: 'Frankfurt', lon: 8.68, lat: 50.11 },
    { name: 'Cologne', lon: 6.96, lat: 50.94 },
  ],
  IT: [
    { name: 'Rome', lon: 12.5, lat: 41.9, isCapital: true },
    { name: 'Milan', lon: 9.19, lat: 45.46 },
    { name: 'Naples', lon: 14.27, lat: 40.85 },
    { name: 'Venice', lon: 12.32, lat: 45.44 },
    { name: 'Palermo', lon: 13.36, lat: 38.12 },
  ],
  ES: [
    { name: 'Madrid', lon: -3.7, lat: 40.42, isCapital: true },
    { name: 'Barcelona', lon: 2.17, lat: 41.39 },
    { name: 'Seville', lon: -5.98, lat: 37.39 },
    { name: 'Valencia', lon: -0.38, lat: 39.47 },
    { name: 'Bilbao', lon: -2.93, lat: 43.26 },
  ],
  CH: [
    { name: 'Bern', lon: 7.45, lat: 46.95, isCapital: true },
    { name: 'Zurich', lon: 8.54, lat: 47.37 },
    { name: 'Geneva', lon: 6.14, lat: 46.2 },
    { name: 'Basel', lon: 7.59, lat: 47.56 },
    { name: 'Lugano', lon: 8.95, lat: 46.0 },
  ],
  NL: [
    { name: 'Amsterdam', lon: 4.9, lat: 52.37, isCapital: true },
    { name: 'Rotterdam', lon: 4.48, lat: 51.92 },
    { name: 'Eindhoven', lon: 5.47, lat: 51.44 },
    { name: 'Groningen', lon: 6.57, lat: 53.22 },
  ],
  BE: [
    { name: 'Brussels', lon: 4.35, lat: 50.85, isCapital: true },
    { name: 'Antwerp', lon: 4.4, lat: 51.22 },
    { name: 'Ghent', lon: 3.72, lat: 51.05 },
    { name: 'Liège', lon: 5.57, lat: 50.63 },
  ],
  PT: [
    { name: 'Lisbon', lon: -9.14, lat: 38.72, isCapital: true },
    { name: 'Porto', lon: -8.63, lat: 41.16 },
    { name: 'Faro', lon: -7.93, lat: 37.02 },
  ],
  JP: [
    { name: 'Tokyo', lon: 139.69, lat: 35.69, isCapital: true },
    { name: 'Osaka', lon: 135.5, lat: 34.69 },
    { name: 'Sapporo', lon: 141.35, lat: 43.06 },
    { name: 'Fukuoka', lon: 130.4, lat: 33.59 },
    { name: 'Sendai', lon: 140.87, lat: 38.27 },
  ],
  CN: [
    { name: 'Beijing', lon: 116.4, lat: 39.9, isCapital: true },
    { name: 'Shanghai', lon: 121.47, lat: 31.23 },
    { name: 'Shenzhen', lon: 114.06, lat: 22.54 },
    { name: 'Chengdu', lon: 104.07, lat: 30.67 },
    { name: "Xi'an", lon: 108.94, lat: 34.34 },
  ],
  IN: [
    { name: 'New Delhi', lon: 77.21, lat: 28.61, isCapital: true },
    { name: 'Mumbai', lon: 72.88, lat: 19.08 },
    { name: 'Bengaluru', lon: 77.59, lat: 12.97 },
    { name: 'Kolkata', lon: 88.36, lat: 22.57 },
    { name: 'Chennai', lon: 80.27, lat: 13.08 },
  ],
  BR: [
    { name: 'Brasília', lon: -47.93, lat: -15.79, isCapital: true },
    { name: 'São Paulo', lon: -46.63, lat: -23.55 },
    { name: 'Rio de Janeiro', lon: -43.17, lat: -22.91 },
    { name: 'Salvador', lon: -38.51, lat: -12.97 },
    { name: 'Manaus', lon: -60.02, lat: -3.12 },
  ],
  CA: [
    { name: 'Ottawa', lon: -75.7, lat: 45.42, isCapital: true },
    { name: 'Toronto', lon: -79.38, lat: 43.65 },
    { name: 'Montreal', lon: -73.57, lat: 45.5 },
    { name: 'Vancouver', lon: -123.12, lat: 49.28 },
    { name: 'Calgary', lon: -114.07, lat: 51.05 },
  ],
  AU: [
    { name: 'Canberra', lon: 149.13, lat: -35.28, isCapital: true },
    { name: 'Sydney', lon: 151.21, lat: -33.87 },
    { name: 'Melbourne', lon: 144.96, lat: -37.81 },
    { name: 'Brisbane', lon: 153.03, lat: -27.47 },
    { name: 'Perth', lon: 115.86, lat: -31.95 },
  ],
  SE: [
    { name: 'Stockholm', lon: 18.07, lat: 59.33, isCapital: true },
    { name: 'Gothenburg', lon: 11.97, lat: 57.71 },
    { name: 'Malmö', lon: 13.0, lat: 55.61 },
    { name: 'Umeå', lon: 20.26, lat: 63.83 },
  ],
  NO: [
    { name: 'Oslo', lon: 10.75, lat: 59.91, isCapital: true },
    { name: 'Bergen', lon: 5.32, lat: 60.39 },
    { name: 'Trondheim', lon: 10.4, lat: 63.43 },
    { name: 'Tromsø', lon: 18.96, lat: 69.65 },
  ],
  DK: [
    { name: 'Copenhagen', lon: 12.57, lat: 55.68, isCapital: true },
    { name: 'Aarhus', lon: 10.21, lat: 56.16 },
    { name: 'Odense', lon: 10.39, lat: 55.4 },
  ],
  FI: [
    { name: 'Helsinki', lon: 24.94, lat: 60.17, isCapital: true },
    { name: 'Tampere', lon: 23.76, lat: 61.5 },
    { name: 'Oulu', lon: 25.47, lat: 65.01 },
  ],
  PL: [
    { name: 'Warsaw', lon: 21.01, lat: 52.23, isCapital: true },
    { name: 'Kraków', lon: 19.94, lat: 50.06 },
    { name: 'Gdańsk', lon: 18.65, lat: 54.35 },
    { name: 'Wrocław', lon: 17.04, lat: 51.11 },
  ],
  AT: [
    { name: 'Vienna', lon: 16.37, lat: 48.21, isCapital: true },
    { name: 'Graz', lon: 15.44, lat: 47.07 },
    { name: 'Salzburg', lon: 13.05, lat: 47.8 },
    { name: 'Innsbruck', lon: 11.4, lat: 47.27 },
  ],
  GR: [
    { name: 'Athens', lon: 23.73, lat: 37.98, isCapital: true },
    { name: 'Thessaloniki', lon: 22.94, lat: 40.64 },
    { name: 'Heraklion', lon: 25.14, lat: 35.34 },
  ],
  IE: [
    { name: 'Dublin', lon: -6.26, lat: 53.35, isCapital: true },
    { name: 'Cork', lon: -8.47, lat: 51.9 },
    { name: 'Galway', lon: -9.05, lat: 53.27 },
  ],
  CZ: [
    { name: 'Prague', lon: 14.44, lat: 50.08, isCapital: true },
    { name: 'Brno', lon: 16.61, lat: 49.2 },
    { name: 'Ostrava', lon: 18.26, lat: 49.82 },
  ],
  UA: [
    { name: 'Kyiv', lon: 30.52, lat: 50.45, isCapital: true },
    { name: 'Lviv', lon: 24.03, lat: 49.84 },
    { name: 'Odesa', lon: 30.72, lat: 46.48 },
    { name: 'Kharkiv', lon: 36.23, lat: 49.99 },
  ],
  TR: [
    { name: 'Ankara', lon: 32.86, lat: 39.93, isCapital: true },
    { name: 'Istanbul', lon: 28.98, lat: 41.01 },
    { name: 'Izmir', lon: 27.14, lat: 38.42 },
    { name: 'Antalya', lon: 30.71, lat: 36.9 },
  ],
  RU: [
    { name: 'Moscow', lon: 37.62, lat: 55.76, isCapital: true },
    { name: 'Saint Petersburg', lon: 30.34, lat: 59.93 },
    { name: 'Novosibirsk', lon: 82.92, lat: 55.03 },
    { name: 'Vladivostok', lon: 131.89, lat: 43.12 },
  ],
  KR: [
    { name: 'Seoul', lon: 126.98, lat: 37.57, isCapital: true },
    { name: 'Busan', lon: 129.08, lat: 35.18 },
    { name: 'Daegu', lon: 128.6, lat: 35.87 },
  ],
  SG: [{ name: 'Singapore', lon: 103.82, lat: 1.35, isCapital: true }],
  ID: [
    { name: 'Jakarta', lon: 106.85, lat: -6.21, isCapital: true },
    { name: 'Surabaya', lon: 112.75, lat: -7.25 },
    { name: 'Medan', lon: 98.67, lat: 3.59 },
    { name: 'Makassar', lon: 119.43, lat: -5.14 },
  ],
  TH: [
    { name: 'Bangkok', lon: 100.5, lat: 13.76, isCapital: true },
    { name: 'Chiang Mai', lon: 98.98, lat: 18.79 },
    { name: 'Phuket', lon: 98.39, lat: 7.88 },
  ],
  VN: [
    { name: 'Hanoi', lon: 105.85, lat: 21.03, isCapital: true },
    { name: 'Ho Chi Minh City', lon: 106.63, lat: 10.82 },
    { name: 'Da Nang', lon: 108.2, lat: 16.05 },
  ],
  MY: [
    { name: 'Kuala Lumpur', lon: 101.69, lat: 3.14, isCapital: true },
    { name: 'George Town', lon: 100.33, lat: 5.41 },
    { name: 'Kota Kinabalu', lon: 116.07, lat: 5.98 },
  ],
  PH: [
    { name: 'Manila', lon: 120.98, lat: 14.6, isCapital: true },
    { name: 'Cebu', lon: 123.89, lat: 10.32 },
    { name: 'Davao', lon: 125.61, lat: 7.19 },
  ],
  MX: [
    { name: 'Mexico City', lon: -99.13, lat: 19.43, isCapital: true },
    { name: 'Guadalajara', lon: -103.35, lat: 20.66 },
    { name: 'Monterrey', lon: -100.32, lat: 25.69 },
    { name: 'Cancún', lon: -86.85, lat: 21.16 },
  ],
  AR: [
    { name: 'Buenos Aires', lon: -58.38, lat: -34.6, isCapital: true },
    { name: 'Córdoba', lon: -64.18, lat: -31.42 },
    { name: 'Mendoza', lon: -68.83, lat: -32.89 },
    { name: 'Ushuaia', lon: -68.3, lat: -54.8 },
  ],
  CL: [
    { name: 'Santiago', lon: -70.67, lat: -33.45, isCapital: true },
    { name: 'Valparaíso', lon: -71.61, lat: -33.05 },
    { name: 'Antofagasta', lon: -70.4, lat: -23.65 },
    { name: 'Punta Arenas', lon: -70.92, lat: -53.16 },
  ],
  CO: [
    { name: 'Bogotá', lon: -74.07, lat: 4.71, isCapital: true },
    { name: 'Medellín', lon: -75.56, lat: 6.24 },
    { name: 'Cartagena', lon: -75.48, lat: 10.39 },
  ],
  PE: [
    { name: 'Lima', lon: -77.04, lat: -12.05, isCapital: true },
    { name: 'Cusco', lon: -71.97, lat: -13.53 },
    { name: 'Arequipa', lon: -71.54, lat: -16.41 },
  ],
  ZA: [
    { name: 'Pretoria', lon: 28.19, lat: -25.75, isCapital: true },
    { name: 'Cape Town', lon: 18.42, lat: -33.92 },
    { name: 'Johannesburg', lon: 28.05, lat: -26.2 },
    { name: 'Durban', lon: 31.02, lat: -29.86 },
  ],
  EG: [
    { name: 'Cairo', lon: 31.24, lat: 30.04, isCapital: true },
    { name: 'Alexandria', lon: 29.92, lat: 31.2 },
    { name: 'Luxor', lon: 32.64, lat: 25.69 },
  ],
  MA: [
    { name: 'Rabat', lon: -6.85, lat: 34.02, isCapital: true },
    { name: 'Casablanca', lon: -7.59, lat: 33.57 },
    { name: 'Marrakech', lon: -7.98, lat: 31.63 },
    { name: 'Tangier', lon: -5.83, lat: 35.76 },
  ],
  NG: [
    { name: 'Abuja', lon: 7.49, lat: 9.08, isCapital: true },
    { name: 'Lagos', lon: 3.38, lat: 6.52 },
    { name: 'Kano', lon: 8.52, lat: 12.0 },
  ],
  KE: [
    { name: 'Nairobi', lon: 36.82, lat: -1.29, isCapital: true },
    { name: 'Mombasa', lon: 39.67, lat: -4.04 },
    { name: 'Kisumu', lon: 34.76, lat: -0.09 },
  ],
  AE: [
    { name: 'Abu Dhabi', lon: 54.37, lat: 24.45, isCapital: true },
    { name: 'Dubai', lon: 55.27, lat: 25.2 },
  ],
  SA: [
    { name: 'Riyadh', lon: 46.68, lat: 24.71, isCapital: true },
    { name: 'Jeddah', lon: 39.19, lat: 21.49 },
    { name: 'Dammam', lon: 50.1, lat: 26.42 },
  ],
  IL: [
    { name: 'Jerusalem', lon: 35.21, lat: 31.77, isCapital: true },
    { name: 'Tel Aviv', lon: 34.78, lat: 32.09 },
    { name: 'Haifa', lon: 34.99, lat: 32.79 },
  ],
  NZ: [
    { name: 'Wellington', lon: 174.78, lat: -41.29, isCapital: true },
    { name: 'Auckland', lon: 174.76, lat: -36.85 },
    { name: 'Christchurch', lon: 172.64, lat: -43.53 },
  ],
  RO: [
    { name: 'Bucharest', lon: 26.1, lat: 44.43, isCapital: true },
    { name: 'Cluj-Napoca', lon: 23.62, lat: 46.77 },
    { name: 'Timișoara', lon: 21.23, lat: 45.75 },
  ],
  HU: [
    { name: 'Budapest', lon: 19.04, lat: 47.5, isCapital: true },
    { name: 'Debrecen', lon: 21.63, lat: 47.53 },
  ],
  HR: [
    { name: 'Zagreb', lon: 15.98, lat: 45.81, isCapital: true },
    { name: 'Split', lon: 16.44, lat: 43.51 },
    { name: 'Dubrovnik', lon: 18.09, lat: 42.65 },
  ],
  TW: [
    { name: 'Taipei', lon: 121.56, lat: 25.03, isCapital: true },
    { name: 'Kaohsiung', lon: 120.3, lat: 22.63 },
  ],
  PK: [
    { name: 'Islamabad', lon: 73.05, lat: 33.68, isCapital: true },
    { name: 'Karachi', lon: 67.01, lat: 24.86 },
    { name: 'Lahore', lon: 74.36, lat: 31.52 },
  ],
  DZ: [
    { name: 'Algiers', lon: 3.06, lat: 36.75, isCapital: true },
    { name: 'Oran', lon: -0.63, lat: 35.7 },
    { name: 'Constantine', lon: 6.61, lat: 36.37 },
  ],
};

// Explicit mainland lon/lat bubble anchors for countries with distant territories, islands, or concave shapes
const MAINLAND_ANCHORS_LONLAT: Record<string, [number, number]> = {
  US: [-98.5, 39.8],
  CA: [-104.0, 56.5],
  FR: [2.4, 46.6],
  RU: [92.0, 62.0],
  NO: [9.5, 61.5],
  GB: [-2.2, 54.0],
  JP: [138.2, 36.2],
  ID: [114.5, -2.5],
  MY: [102.2, 4.2],
  NZ: [172.5, -42.0],
  DK: [9.6, 56.1],
  CL: [-71.0, -34.5],
  IT: [12.5, 42.6],
  AU: [134.5, -25.5],
  BR: [-52.0, -11.5],
  IN: [79.0, 22.0],
  CN: [104.0, 35.5],
  CH: [8.2, 46.8],
  DE: [10.4, 51.2],
  ES: [-3.7, 40.3],
  ZA: [24.5, -29.0],
  MX: [-102.0, 23.6],
  PH: [122.0, 12.8],
  GR: [22.0, 39.2],
  FI: [26.0, 63.5],
  SE: [15.5, 62.0],
};

// Microstates omitted at 1:110m scale but commonly referenced in analytics
const MICROSTATE_MARKERS: Array<{ code: string; name: string; continent: string; lonLat: [number, number] }> = [
  { code: 'SG', name: 'Singapore', continent: 'Asia', lonLat: [103.82, 1.35] },
  { code: 'HK', name: 'Hong Kong', continent: 'Asia', lonLat: [114.17, 22.32] },
];

const cachedScopedAtlas = new Map<string, CompiledWorldAtlas>();

// Explicit mainland framing boxes [[minLon, minLat], [maxLon, maxLat]] for countries with overseas territories or antimeridian spread
const COUNTRY_MAINLAND_FIT_BOX: Record<string, [[number, number], [number, number]]> = {
  FR: [[-6.5, 41.0], [10.8, 51.6]],
  US: [[-126.5, 23.5], [-65.5, 50.5]],
  RU: [[26.0, 41.0], [176.0, 74.5]],
  NL: [[2.8, 50.5], [7.8, 53.8]],
  DK: [[7.4, 54.3], [15.5, 57.9]],
  NO: [[3.8, 57.6], [32.0, 71.5]],
  ES: [[-10.2, 35.6], [4.8, 44.0]],
  PT: [[-10.2, 36.7], [-5.8, 42.4]],
  NZ: [[165.5, -47.8], [179.0, -33.8]],
  FJ: [[176.5, -19.6], [179.9, -15.8]],
  CL: [[-77.0, -56.2], [-65.5, -17.0]],
  ID: [[94.5, -11.5], [141.5, 6.5]],
  JP: [[128.0, 30.2], [146.5, 45.8]],
  GB: [[-9.0, 49.5], [2.5, 61.2]],
  CA: [[-141.5, 41.5], [-52.5, 73.5]],
  AU: [[112.0, -44.2], [154.5, -10.2]],
  BR: [[-74.5, -34.2], [-34.2, 5.8]],
  CN: [[73.0, 17.5], [135.5, 54.0]],
  IN: [[67.5, 6.5], [98.0, 36.0]],
};

let cachedGeoFeatures110m: Array<{ feat: Feature<Geometry, { name?: string }>; meta: CountryMeta }> | null = null;
let cachedGeoFeatures50m: Array<{ feat: Feature<Geometry, { name?: string }>; meta: CountryMeta }> | null = null;

function extractInhabitedFeatures(
  rawTopology: unknown
): Array<{ feat: Feature<Geometry, { name?: string }>; meta: CountryMeta }> {
  const topology = rawTopology as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const geoCollection = feature(topology, topology.objects.countries) as FeatureCollection<
    Geometry,
    { name?: string }
  >;
  const seen = new Set<string>();
  const list: Array<{ feat: Feature<Geometry, { name?: string }>; meta: CountryMeta }> = [];
  for (const feat of geoCollection.features) {
    const rawId = feat.id != null ? String(feat.id).padStart(3, '0') : '';
    if (rawId === '010' || rawId === '260') continue;
    const propName = String(feat.properties?.name || '').trim();
    const meta = ISO_NUM_TO_META[rawId] || NAME_FALLBACK_META[propName];
    if (!meta || seen.has(meta.code)) continue;
    seen.add(meta.code);
    list.push({ feat, meta });
  }
  return list;
}

function getInhabitedGeoFeatures(): Array<{ feat: Feature<Geometry, { name?: string }>; meta: CountryMeta }> {
  if (cachedGeoFeatures110m) return cachedGeoFeatures110m;
  cachedGeoFeatures110m = extractInhabitedFeatures(countries110m);
  return cachedGeoFeatures110m;
}

function getHighResGeoFeatures(): Array<{ feat: Feature<Geometry, { name?: string }>; meta: CountryMeta }> {
  if (cachedGeoFeatures50m) return cachedGeoFeatures50m;
  cachedGeoFeatures50m = extractInhabitedFeatures(countries50m);
  return cachedGeoFeatures50m;
}

export function getWorldCountryOptions(): Array<{ code: string; name: string; continent: string }> {
  const feats = getInhabitedGeoFeatures();
  const list = feats.map((x) => ({ code: x.meta.code, name: x.meta.name, continent: x.meta.continent }));
  for (const ms of MICROSTATE_MARKERS) {
    if (!list.some((x) => x.code === ms.code)) {
      list.push({ code: ms.code, name: ms.name, continent: ms.continent });
    }
  }
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

function roundPathCoords(d: string): string {
  // Compact coordinates to 1 decimal place for crisp, lightweight SVG markup
  return d.replace(/-?\d+\.\d+/g, (num) => {
    const val = Number(num);
    if (!Number.isFinite(val)) return '0';
    return String(Math.round(val * 10) / 10);
  });
}

function makeRoundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const x2 = x + w;
  const y2 = y + h;
  return `M ${x + r},${y} H ${x2 - r} Q ${x2},${y} ${x2},${y + r} V ${y2 - r} Q ${x2},${y2} ${x2 - r},${y2} H ${x + r} Q ${x},${y2} ${x},${y2 - r} V ${y + r} Q ${x},${y} ${x + r},${y} Z`;
}

function regionMatchesContinent(continentStr: string, target: WorldMapContinentId): boolean {
  if (continentStr === target) return true;
  if (continentStr === 'Europe / Asia' && (target === 'Europe' || target === 'Asia')) return true;
  return false;
}

export interface ScopedAtlasOptions {
  projectionId?: WorldAtlasProjectionId;
  scope?: WorldMapScope;
  continent?: WorldMapContinentId;
  countryCode?: string;
}

export function getCompiledScopedAtlas(options: ScopedAtlasOptions = {}): CompiledWorldAtlas {
  const projectionId: WorldAtlasProjectionId = options.projectionId || 'natural-earth';
  const scope: WorldMapScope = options.scope || 'world';
  const continent: WorldMapContinentId = options.continent || 'Europe';
  const countryCode = String(options.countryCode || 'FR').trim().toUpperCase();
  const focusKey = scope === 'world' ? 'WORLD' : scope === 'continent' ? continent : countryCode;
  const cacheKey = `${projectionId}|${scope}|${focusKey}`;

  const existing = cachedScopedAtlas.get(cacheKey);
  if (existing) return existing;

  const width = 960;
  const height = 524;
  const isRegional = scope === 'continent' || scope === 'country';
  const atlasScale: '110m' | '50m' = isRegional ? '50m' : '110m';
  const inhabited = isRegional ? getHighResGeoFeatures() : getInhabitedGeoFeatures();

  const frameX = 24;
  const frameY = 16;
  const frameW = width - 48;
  const frameH = 446;
  const extent: [[number, number], [number, number]] = isRegional
    ? [
        [frameX + 26, frameY + 20],
        [frameX + frameW - 26, frameY + frameH - 20],
      ]
    : projectionId === 'equirectangular'
      ? [
          [24, 18],
          [width - 24, 466],
        ]
      : [
          [20, 14],
          [width - 20, 476],
        ];

  let projection;
  let projectionLabel: string;
  let focusLabel = 'World';

  if (scope === 'continent') {
    const cMeta =
      WORLD_MAP_CONTINENTS.find((c) => c.id === continent) || WORLD_MAP_CONTINENTS[0];
    focusLabel = cMeta.label;
    const [[minLon, minLat], [maxLon, maxLat]] = cMeta.fitBox;
    const midLon = (minLon + maxLon) / 2;
    const midLat = (minLat + maxLat) / 2;
    const fitGeo = {
      type: 'MultiPoint' as const,
      coordinates: [
        [minLon, minLat],
        [maxLon, minLat],
        [maxLon, maxLat],
        [minLon, maxLat],
        [midLon, minLat],
        [midLon, maxLat],
        [minLon, midLat],
        [maxLon, midLat],
      ],
    };
    // Mercator gives clean, recognizable continent shapes when zoomed in
    projection = geoMercator().fitExtent(extent, fitGeo);
    projectionLabel = 'Mercator Regional';
  } else if (scope === 'country') {
    const match = inhabited.find((x) => x.meta.code === countryCode);
    const msMatch = MICROSTATE_MARKERS.find((m) => m.code === countryCode);
    focusLabel = match?.meta.name || msMatch?.name || countryCode;

    let fitBox = COUNTRY_MAINLAND_FIT_BOX[countryCode];
    if (!fitBox && match) {
      // Pick the largest polygon for MultiPolygon so tiny islands don't skew framing
      let targetGeom: Feature<Geometry> = match.feat;
      if (match.feat.geometry.type === 'MultiPolygon') {
        const tempProj = geoEquirectangular();
        const tempPath = geoPath(tempProj);
        let bestArea = -1;
        for (const poly of match.feat.geometry.coordinates) {
          const candidate: Feature<Polygon> = {
            type: 'Feature',
            properties: {},
            geometry: { type: 'Polygon', coordinates: poly },
          };
          const a = tempPath.area(candidate);
          if (a > bestArea) {
            bestArea = a;
            targetGeom = candidate;
          }
        }
      }
      const [[bMinLon, bMinLat], [bMaxLon, bMaxLat]] = geoBounds(targetGeom);
      const lonSpan = Math.max(2.4, Math.min(90, bMaxLon - bMinLon));
      const latSpan = Math.max(2.0, Math.min(60, bMaxLat - bMinLat));
      const padLon = Math.max(1.2, lonSpan * 0.28);
      const padLat = Math.max(1.0, latSpan * 0.28);
      fitBox = [
        [Math.max(-179, bMinLon - padLon), Math.max(-72, bMinLat - padLat)],
        [Math.min(179, bMaxLon + padLon), Math.min(82, bMaxLat + padLat)],
      ];
    } else if (!fitBox && msMatch) {
      const [lon, lat] = msMatch.lonLat;
      fitBox = [
        [lon - 4.5, lat - 3.0],
        [lon + 4.5, lat + 3.0],
      ];
    } else if (!fitBox) {
      fitBox = [[-10, 35], [20, 56]];
    }

    const [[minLon, minLat], [maxLon, maxLat]] = fitBox;
    const midLon = (minLon + maxLon) / 2;
    const midLat = (minLat + maxLat) / 2;
    const fitGeo = {
      type: 'MultiPoint' as const,
      coordinates: [
        [minLon, minLat],
        [maxLon, minLat],
        [maxLon, maxLat],
        [minLon, maxLat],
        [midLon, minLat],
        [midLon, maxLat],
        [minLon, midLat],
        [maxLon, midLat],
      ],
    };
    projection = geoMercator().fitExtent(extent, fitGeo);
    projectionLabel = 'Mercator Focus';
  } else {
    const baseProjection =
      projectionId === 'equal-earth'
        ? geoEqualEarth()
        : projectionId === 'equirectangular'
          ? geoEquirectangular()
          : geoNaturalEarth1();
    projection = baseProjection.fitExtent(extent, { type: 'Sphere' });
    projectionLabel =
      projectionId === 'equal-earth'
        ? 'Equal Earth'
        : projectionId === 'equirectangular'
          ? 'Equirectangular'
          : 'Natural Earth';
  }

  let countryFitBoxUsed: [[number, number], [number, number]] | null = null;
  if (scope === 'country') {
    const match = inhabited.find((x) => x.meta.code === countryCode);
    const msMatch = MICROSTATE_MARKERS.find((m) => m.code === countryCode);
    if (COUNTRY_MAINLAND_FIT_BOX[countryCode]) {
      countryFitBoxUsed = COUNTRY_MAINLAND_FIT_BOX[countryCode];
    } else if (match) {
      const b = geoBounds(match.feat);
      countryFitBoxUsed = [
        [b[0][0], b[0][1]],
        [b[1][0], b[1][1]],
      ];
    } else if (msMatch) {
      countryFitBoxUsed = [
        [msMatch.lonLat[0] - 4.5, msMatch.lonLat[1] - 3.0],
        [msMatch.lonLat[0] + 4.5, msMatch.lonLat[1] + 3.0],
      ];
    }
  }

  const pathGen = geoPath(projection);
  const spherePath = isRegional
    ? makeRoundedRectPath(frameX, frameY, frameW, frameH, 10)
    : roundPathCoords(pathGen({ type: 'Sphere' }) || '');

  // Use a finer cartographic graticule when zoomed into a single country
  let graticuleGeo = geoGraticule10();
  if (scope === 'country' && countryFitBoxUsed) {
    const lonSpan = Math.abs(countryFitBoxUsed[1][0] - countryFitBoxUsed[0][0]);
    const latSpan = Math.abs(countryFitBoxUsed[1][1] - countryFitBoxUsed[0][1]);
    const stepLon = lonSpan <= 10 ? 2 : lonSpan <= 26 ? 4 : lonSpan <= 55 ? 6 : 10;
    const stepLat = latSpan <= 8 ? 2 : latSpan <= 22 ? 4 : latSpan <= 45 ? 6 : 10;
    graticuleGeo = geoGraticule().step([stepLon, stepLat])();
  }
  const graticulePath = roundPathCoords(pathGen(graticuleGeo) || '');
  const equatorPath = roundPathCoords(
    pathGen({
      type: 'LineString',
      coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 0]),
    }) || ''
  );

  const regions: WorldMapRegionDef[] = [];
  const byCode = new Map<string, WorldMapRegionDef>();

  for (const { feat, meta } of inhabited) {
    const rawD = pathGen(feat);
    if (!rawD) continue;

    // For zoomed regional/country maps, skip countries completely outside the expanded frame to keep SVG crisp & lightweight
    if (isRegional) {
      const b = pathGen.bounds(feat);
      if (
        !Number.isFinite(b[0][0]) ||
        b[1][0] < -120 ||
        b[0][0] > width + 120 ||
        b[1][1] < -120 ||
        b[0][1] > height + 120
      ) {
        continue;
      }
    }

    const d = roundPathCoords(rawD);
    let cx = width / 2;
    let cy = height / 2;

    const explicitLonLat = MAINLAND_ANCHORS_LONLAT[meta.code];
    if (explicitLonLat) {
      const projected = projection(explicitLonLat);
      if (projected) {
        cx = projected[0];
        cy = projected[1];
      }
    } else if (feat.geometry.type === 'MultiPolygon') {
      const mp = feat.geometry as MultiPolygon;
      let bestArea = -1;
      let bestCentroid: [number, number] = [cx, cy];
      for (const polyCoords of mp.coordinates) {
        const subFeat: Feature<Polygon> = {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Polygon', coordinates: polyCoords },
        };
        const area = pathGen.area(subFeat);
        if (area > bestArea) {
          const c = pathGen.centroid(subFeat);
          if (Number.isFinite(c[0]) && Number.isFinite(c[1])) {
            bestArea = area;
            bestCentroid = c;
          }
        }
      }
      cx = bestCentroid[0];
      cy = bestCentroid[1];
    } else {
      const c = pathGen.centroid(feat);
      if (Number.isFinite(c[0]) && Number.isFinite(c[1])) {
        cx = c[0];
        cy = c[1];
      }
    }

    const isFocused =
      scope === 'world'
        ? true
        : scope === 'continent'
          ? regionMatchesContinent(meta.continent, continent)
          : meta.code === countryCode;

    const regionDef: WorldMapRegionDef = {
      code: meta.code,
      name: meta.name,
      continent: meta.continent,
      cx: Math.round(cx * 10) / 10,
      cy: Math.round(cy * 10) / 10,
      path: d,
      isFocused,
    };
    regions.push(regionDef);
    byCode.set(meta.code, regionDef);
  }

  for (const ms of MICROSTATE_MARKERS) {
    if (byCode.has(ms.code)) continue;
    const projected = projection(ms.lonLat);
    if (!projected) continue;
    const cx = Math.round(projected[0] * 10) / 10;
    const cy = Math.round(projected[1] * 10) / 10;
    if (isRegional && (cx < -40 || cx > width + 40 || cy < -40 || cy > height + 40)) {
      continue;
    }
    const r = scope === 'country' && ms.code === countryCode ? 7.5 : 3.0;
    const circlePath = `M ${(cx - r).toFixed(1)},${cy.toFixed(1)} a ${r},${r} 0 1,0 ${(r * 2).toFixed(1)},0 a ${r},${r} 0 1,0 -${(r * 2).toFixed(1)},0`;
    const isFocused =
      scope === 'world'
        ? true
        : scope === 'continent'
          ? regionMatchesContinent(ms.continent, continent)
          : ms.code === countryCode;

    const regionDef: WorldMapRegionDef = {
      code: ms.code,
      name: ms.name,
      continent: ms.continent,
      cx,
      cy,
      path: circlePath,
      isFocused,
    };
    regions.push(regionDef);
    byCode.set(ms.code, regionDef);
  }

  regions.sort((a, b) => a.name.localeCompare(b.name));

  // Project curated capital & major cities + muted neighbor labels + metric scale bar for Country Focus maps
  const cities: WorldMapCityMarker[] = [];
  const neighborLabels: WorldMapNeighborLabel[] = [];
  let scaleBar: WorldMapScaleBar | undefined;

  if (scope === 'country') {
    const cityList = COUNTRY_MAJOR_CITIES[countryCode] || [];
    for (const c of cityList) {
      const pt = projection([c.lon, c.lat]);
      if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
      if (
        pt[0] < frameX + 20 ||
        pt[0] > frameX + frameW - 20 ||
        pt[1] < frameY + 20 ||
        pt[1] > frameY + frameH - 20
      ) {
        continue;
      }
      cities.push({
        name: c.name,
        x: Math.round(pt[0] * 10) / 10,
        y: Math.round(pt[1] * 10) / 10,
        isCapital: Boolean(c.isCapital),
        lon: c.lon,
        lat: c.lat,
      });
    }

    const focusedRegion = byCode.get(countryCode);
    const focusX = focusedRegion ? focusedRegion.cx : width / 2;
    const focusY = focusedRegion ? focusedRegion.cy : height / 2;
    const microstateNeighborSkip = new Set(['MC', 'AD', 'SM', 'LI', 'VA', 'MT', 'BH']);
    const candidateNeighbors = regions
      .filter(
        (r) =>
          !r.isFocused &&
          !microstateNeighborSkip.has(r.code) &&
          r.cx >= frameX + 46 &&
          r.cx <= frameX + frameW - 46 &&
          r.cy >= frameY + 40 &&
          r.cy <= frameY + frameH - 38
      )
      .sort(
        (a, b) =>
          Math.hypot(a.cx - focusX, a.cy - focusY) - Math.hypot(b.cx - focusX, b.cy - focusY)
      );

    for (const n of candidateNeighbors) {
      if (neighborLabels.length >= 6) break;
      const tooCloseToNeighbor = neighborLabels.some(
        (placed) => Math.abs(placed.x - n.cx) < 82 && Math.abs(placed.y - n.cy) < 26
      );
      if (tooCloseToNeighbor) continue;
      const tooCloseToCity = cities.some(
        (c) => Math.abs(c.x - n.cx) < 58 && Math.abs(c.y - n.cy) < 28
      );
      if (tooCloseToCity) continue;
      neighborLabels.push({
        code: n.code,
        name: n.name,
        x: n.cx,
        y: n.cy,
      });
    }

    // Compute accurate geodesic metric scale bar at the focus country's center latitude
    const midLon = countryFitBoxUsed ? (countryFitBoxUsed[0][0] + countryFitBoxUsed[1][0]) / 2 : 0;
    const midLat = countryFitBoxUsed ? (countryFitBoxUsed[0][1] + countryFitBoxUsed[1][1]) / 2 : 45;
    const clampedLat = Math.max(-72, Math.min(72, midLat));
    const pA = projection([midLon - 0.5, clampedLat]);
    const pB = projection([midLon + 0.5, clampedLat]);
    if (pA && pB) {
      const pxPerDegLon = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
      const kmPerDegLon = Math.max(10, 111.32 * Math.cos((clampedLat * Math.PI) / 180));
      const pxPerKm = pxPerDegLon / kmPerDegLon;
      if (Number.isFinite(pxPerKm) && pxPerKm > 0) {
        const niceKm = [10, 20, 50, 100, 200, 250, 500, 1000, 2000];
        let chosenKm = 200;
        let bestDiff = Infinity;
        for (const km of niceKm) {
          const w = km * pxPerKm;
          const diff = Math.abs(w - 102);
          if (w >= 46 && w <= 165 && diff < bestDiff) {
            bestDiff = diff;
            chosenKm = km;
          }
        }
        const widthPx = Math.max(44, Math.min(165, Math.round(chosenKm * pxPerKm)));
        scaleBar = {
          km: chosenKm,
          widthPx,
          label: `${chosenKm.toLocaleString('en-US')} km`,
        };
      }
    }
  }

  const compiled: CompiledWorldAtlas = {
    projectionId,
    projectionLabel,
    atlasScale,
    scope,
    focusKey,
    focusLabel,
    isRectangularFrame: isRegional,
    width,
    height,
    spherePath,
    graticulePath,
    equatorPath,
    regions,
    byCode,
    cities,
    neighborLabels,
    scaleBar,
  };
  cachedScopedAtlas.set(cacheKey, compiled);
  return compiled;
}

export function getCompiledWorldAtlas(
  projectionId: WorldAtlasProjectionId = 'natural-earth'
): CompiledWorldAtlas {
  return getCompiledScopedAtlas({ projectionId, scope: 'world' });
}

