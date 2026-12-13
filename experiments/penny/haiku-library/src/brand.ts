import { BrandJsonSchema, brandFromJson } from 'appgenome';
import brandFile from '../assets/brand/brand.json';

/** Penny's design, made from the brand JSON that was measured from the logo. */
export const penny = brandFromJson(BrandJsonSchema.parse(brandFile.brandJson));

export const logo = require('../assets/brand/logo.png') as number;
