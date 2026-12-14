import type { ImageSourcePropType } from 'react-native';
import { DesignBrandSchema, designFromJson, type AppSpec } from 'appgenome';
import brandFile from '../assets/brand/brand.json';

/** The whole look of Penny (colours, type, shapes, motion), derived from assets/brand/brand.json. */
export const brand: AppSpec = designFromJson(DesignBrandSchema.parse(brandFile.brandJson));

export const logo: ImageSourcePropType = require('../assets/brand/logo.png');
