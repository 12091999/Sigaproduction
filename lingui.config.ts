import { formatter } from '@lingui/format-po';

export default {
    locales: ['en', 'cs', 'de', 'el', 'es', 'fi', 'fr', 'hu', 'it', 'ja', 'ko', 'nl', 'pl', 'pt', 'pt-br', 'sk', 'sv', 'tr', 'vi', 'zh-cn', 'zh-hk'],
    sourceLocale: 'en',
    format: formatter({ lineNumbers: false }),
    catalogs: [
        {
            path: '<rootDir>/frontend/src/locales/{locale}',
            include: ['frontend/src'],
        },
    ],
};
