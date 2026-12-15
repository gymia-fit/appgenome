import { DesignBrandSchema, designFromJson } from 'appgenome';
import brandFile from '../assets/brand/brand.json';

/** Penny's design, made from the brand JSON that was measured from the logo. */
export const penny = designFromJson(DesignBrandSchema.parse(brandFile.brandJson));

export const logo = require('../assets/brand/logo.png') as number;
