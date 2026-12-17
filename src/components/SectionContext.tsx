'use client';

import { createContext, useContext } from 'react';

import type { createAdultLibrary } from '@/lib/adult.client';
import * as library from '@/lib/db.client';

type Library = Pick<
  typeof library,
  keyof ReturnType<typeof createAdultLibrary>
>;

export const SectionContext = createContext<{
  adult: boolean;
  library: Library;
}>({ adult: false, library });
export const useSection = () => useContext(SectionContext);
