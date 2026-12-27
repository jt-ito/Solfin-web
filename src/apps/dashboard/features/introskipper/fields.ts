/** The options of the detection, in the order of the page. Their texts are IntroOption[name] and IntroOption[name]Help. */
export type IntroField = { name: string } & (
    { type: 'check' | 'text' | 'pattern' | 'list' | 'priority' }
    | { type: 'number', min: number, max: number, normal: number, step?: number }
);

export type IntroOptions = Record<string, string | number | boolean | string[]>;

export const SECTIONS: { title: string, fields: IntroField[] }[] = [
    {
        title: 'IntroSectionFind',
        fields: [
            { name: 'FindIntros', type: 'check' },
            { name: 'FindCredits', type: 'check' },
            { name: 'FindRecaps', type: 'check' },
            { name: 'FindPreviews', type: 'check' },
            { name: 'FindCommercials', type: 'check' },
            { name: 'FindFilmCredits', type: 'check' },
            { name: 'AnalyzeSpecials', type: 'check' },
            { name: 'SkipFirstEpisode', type: 'check' }
        ]
    },
    {
        title: 'IntroSectionWhen',
        fields: [
            { name: 'AnalyzeWhenAdded', type: 'check' },
            { name: 'KeepExistingAnalysis', type: 'check' }
        ]
    },
    {
        title: 'IntroSectionExclude',
        fields: [
            { name: 'ExcludedTitles', type: 'list' },
            { name: 'ExcludedPaths', type: 'list' }
        ]
    },
    {
        title: 'IntroSectionLengths',
        fields: [
            { name: 'MinIntroSeconds', type: 'number', min: 5, max: 120, normal: 15 },
            { name: 'MaxIntroSeconds', type: 'number', min: 30, max: 600, normal: 150 },
            { name: 'MinCreditsSeconds', type: 'number', min: 5, max: 300, normal: 20 },
            { name: 'MaxCreditsSeconds', type: 'number', min: 30, max: 900, normal: 300 },
            { name: 'MaxFilmCreditsSeconds', type: 'number', min: 30, max: 3600, normal: 900 },
            { name: 'MinRecapSeconds', type: 'number', min: 1, max: 600, normal: 15 },
            { name: 'MaxRecapSeconds', type: 'number', min: 10, max: 900, normal: 180 },
            { name: 'MinPreviewSeconds', type: 'number', min: 1, max: 600, normal: 5 },
            { name: 'MaxPreviewSeconds', type: 'number', min: 10, max: 900, normal: 120 },
            { name: 'MinCommercialSeconds', type: 'number', min: 1, max: 600, normal: 15 },
            { name: 'MaxCommercialSeconds', type: 'number', min: 10, max: 900, normal: 120 }
        ]
    },
    {
        title: 'IntroSectionListen',
        fields: [
            { name: 'SearchMinutes', type: 'number', min: 3, max: 30, normal: 13 },
            { name: 'SearchPercent', type: 'number', min: 5, max: 100, normal: 55 },
            { name: 'AudioLanguage', type: 'text' },
            { name: 'PreferMostChannels', type: 'check' },
            { name: 'MaxBitDifference', type: 'number', min: 1, max: 14, normal: 10 },
            { name: 'MaxGapSeconds', type: 'number', min: 0.1, max: 10, normal: 1.5, step: 0.1 }
        ]
    },
    {
        title: 'IntroSectionChapters',
        fields: [
            { name: 'PreferDetection', type: 'check' },
            { name: 'IgnoreChapterLengths', type: 'check' },
            { name: 'SponsorBlockChapters', type: 'check' },
            { name: 'IntroChapterPattern', type: 'pattern' },
            { name: 'CreditsChapterPattern', type: 'pattern' },
            { name: 'RecapChapterPattern', type: 'pattern' },
            { name: 'PreviewChapterPattern', type: 'pattern' },
            { name: 'CommercialChapterPattern', type: 'pattern' }
        ]
    },
    {
        title: 'IntroSectionRecaps',
        fields: [
            { name: 'SubtitleRecaps', type: 'check' },
            { name: 'SubtitlePreviews', type: 'check' },
            { name: 'SubtitleLanguages', type: 'text' },
            { name: 'SubtitleRecapPattern', type: 'pattern' },
            { name: 'SubtitlePreviewPattern', type: 'pattern' },
            { name: 'RecapStartsAtLine', type: 'check' },
            { name: 'RecapEndsAtBlack', type: 'check' },
            { name: 'PreviewAfterCredits', type: 'check' }
        ]
    },
    {
        title: 'IntroSectionBlack',
        fields: [
            { name: 'CreditsByBlack', type: 'check' },
            { name: 'BlackPercent', type: 'number', min: 1, max: 100, normal: 85 },
            { name: 'BlackThreshold', type: 'number', min: 1, max: 255, normal: 28 }
        ]
    },
    {
        title: 'IntroSectionEdges',
        fields: [
            { name: 'SnapToChapters', type: 'check' },
            { name: 'SnapToSilence', type: 'check' },
            { name: 'SnapToKeyframe', type: 'check' },
            { name: 'SnapInwardSeconds', type: 'number', min: 0, max: 30, normal: 5, step: 0.1 },
            { name: 'SnapOutwardSeconds', type: 'number', min: 0, max: 30, normal: 2, step: 0.1 },
            { name: 'SilenceDecibels', type: 'number', min: -90, max: -10, normal: -50 },
            { name: 'SilenceSeconds', type: 'number', min: 0.05, max: 5, normal: 0.33, step: 0.01 },
            { name: 'EndSnapSeconds', type: 'number', min: 0, max: 60, normal: 10, step: 0.1 }
        ]
    },
    {
        title: 'IntroSectionOffsets',
        fields: [
            { name: 'IntroStartOffset', type: 'number', min: 0, max: 600, normal: 0, step: 0.1 },
            { name: 'IntroEndOffset', type: 'number', min: 0, max: 600, normal: 0, step: 0.1 },
            { name: 'CreditsStartOffset', type: 'number', min: 0, max: 600, normal: 0, step: 0.1 },
            { name: 'CreditsEndOffset', type: 'number', min: 0, max: 600, normal: 0, step: 0.1 },
            { name: 'OffsetIntroAtStart', type: 'check' },
            { name: 'OffsetCreditsAtEnd', type: 'check' }
        ]
    },
    {
        title: 'IntroSectionSpeed',
        fields: [
            { name: 'FilesAtOnce', type: 'number', min: 1, max: 8, normal: 1 },
            { name: 'SeasonsAtOnce', type: 'number', min: 1, max: 8, normal: 2 },
            { name: 'DecodersAtOnce', type: 'number', min: 0, max: 16, normal: 0 },
            { name: 'FfmpegThreads', type: 'number', min: 0, max: 64, normal: 0 },
            { name: 'ReadTimeoutSeconds', type: 'number', min: 0, max: 3600, normal: 0 },
            { name: 'ProcessPriority', type: 'priority' },
            { name: 'HardwareDecoding', type: 'check' }
        ]
    },
    {
        title: 'IntroSectionButton',
        fields: [
            { name: 'ButtonHideSeconds', type: 'number', min: 0, max: 600, normal: 8 },
            { name: 'ButtonHideBeforeEndSeconds', type: 'number', min: 0, max: 600, normal: 0 },
            { name: 'AutoSkipIntros', type: 'check' },
            { name: 'AutoSkipCredits', type: 'check' }
        ]
    }
];

/** Puts what was filled in into the options; a number that is no number stays what it was. */
export const readForm = (form: FormData, options: IntroOptions): IntroOptions => {
    const result = { ...options };
    for (const field of SECTIONS.flatMap(({ fields }) => fields)) {
        const text = String(form.get(field.name) ?? '').trim();
        if (field.type === 'check') {
            result[field.name] = form.has(field.name);
        } else if (field.type === 'list') {
            result[field.name] = text.split('\n').map(line => line.trim()).filter(Boolean);
        } else if (field.type !== 'number') {
            result[field.name] = text;
        } else if (text && Number.isFinite(Number(text))) {
            result[field.name] = Number(text);
        }
    }
    return result;
};

export const isPattern = (text: string) => {
    try {
        return Boolean(new RegExp(text));
    } catch {
        return false;
    }
};
