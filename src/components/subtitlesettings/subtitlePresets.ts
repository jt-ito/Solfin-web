/** One-tap subtitle looks. The values are the ones the subtitle settings form already uses. */
export interface SubtitlePreset {
    textSize: string
    textWeight: string
    dropShadow: string
    textBackground: string
    textColor: string
    font: string
}

export const SUBTITLE_PRESETS: Record<string, SubtitlePreset> = {
    classic: { textSize: '', textWeight: 'normal', dropShadow: '', textBackground: 'transparent', textColor: '#ffffff', font: '' },
    yellow: { textSize: '', textWeight: 'bold', dropShadow: 'uniform', textBackground: 'transparent', textColor: '#ffff00', font: '' },
    highcontrast: { textSize: 'large', textWeight: 'bold', dropShadow: 'none', textBackground: '#000000', textColor: '#ffffff', font: '' },
    largeprint: { textSize: 'extralarge', textWeight: 'bold', dropShadow: 'uniform', textBackground: 'transparent', textColor: '#ffffff', font: '' },
    cinema: { textSize: 'small', textWeight: 'normal', dropShadow: '', textBackground: 'transparent', textColor: '#d3d3d3', font: '' }
};

/** The preset with this name, or undefined for "Custom" or anything unknown. */
export const getSubtitlePreset = (name: string): SubtitlePreset | undefined =>
    Object.prototype.hasOwnProperty.call(SUBTITLE_PRESETS, name) ? SUBTITLE_PRESETS[name] : undefined;
