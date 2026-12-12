import { createContext, useContext } from 'react';
import type { ResolvedRules } from '../rules/types';

/**
 * The app's resolved rules (resolveRules), from the outermost AppgenomeProvider:
 * the app root is final, so a nested provider (a preview inside an app) uses
 * its parent's. Null outside a provider; components then use library defaults.
 */
export const RulesContext = createContext<ResolvedRules | null>(null);

export const useRules = (): ResolvedRules | null => useContext(RulesContext);
