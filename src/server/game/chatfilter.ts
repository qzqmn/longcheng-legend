// Chat text filtering wrapper
import { containsSensitive, filterText } from '../data/sensitive';

export const SENSITIVE_FILTER = {
  filter(text: string): { text: string; starred: boolean } {
    const clean = filterText(text);
    if (containsSensitive(clean)) {
      return { text: clean.replace(/[\u4e00-\u9fa5a-zA-Z0-9]/g, '*'), starred: true };
    }
    return { text: clean, starred: false };
  },
};
