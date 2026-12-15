import { DesignBrandSchema, designFromJson } from 'appgenome';
import brandFile from '../assets/brand/brand.json';
import logo from '../assets/brand/logo.png';

/** Fern's design: its colours (primary, accent) and font pairing from assets/brand/brand.json. */
export const fernDesign = designFromJson(DesignBrandSchema.parse(brandFile.brandJson));

export const fernLogo = logo;
