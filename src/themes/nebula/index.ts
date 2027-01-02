import { buildCustomColorScheme } from 'themes/utils';

/** The "Nebula" color scheme: near black with a pastel periwinkle lavender accent. */
const theme = buildCustomColorScheme({
    palette: {
        background: {
            default: '#0b0b0d',
            paper: '#141418'
        },
        primary: {
            main: '#b4a5f8',
            contrastText: '#110e1a'
        },
        secondary: {
            main: '#ddd6fe'
        },
        text: {
            primary: '#ececf1',
            secondary: '#8b8b96'
        },
        divider: 'rgba(255, 255, 255, 0.07)',
        AppBar: {
            defaultBg: '#0b0b0d'
        },
        SnackbarContent: {
            bg: '#1c1c22',
            color: '#ececf1'
        }
    }
});

export default theme;
