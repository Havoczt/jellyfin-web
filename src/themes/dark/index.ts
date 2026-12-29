import type { ColorSystemOptions } from '@mui/material/styles';
import merge from 'lodash-es/merge';

import { DEFAULT_COLOR_SCHEME } from '../_base/theme';

/** The default "Dark" color scheme. */
const theme = merge<ColorSystemOptions, ColorSystemOptions, ColorSystemOptions>(
    {},
    DEFAULT_COLOR_SCHEME,
    {
        palette: {
            mode: 'light',
            primary: { main: '#2f4be0' },
            secondary: { main: '#2f4be0' },
            background: { default: '#e9f0f7', paper: '#ffffff' },
            text: { primary: '#17233f', secondary: '#2c3a5c' },
            action: { focus: '#cdd8ff', hover: '#dde6f7' },
            AppBar: { defaultBg: '#e9f0f7' },
            SnackbarContent: {
                bg: '#303030',
                color: 'rgba(255, 255, 255, 0.87)'
            }
        }
    }
);

export default theme;
