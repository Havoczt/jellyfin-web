import type { ColorSystemOptions } from '@mui/material/styles';
import merge from 'lodash-es/merge';

import { DEFAULT_COLOR_SCHEME } from '../_base/theme';

/** The default "Dark" color scheme. */
const theme = merge<ColorSystemOptions, ColorSystemOptions, ColorSystemOptions>(
    {},
    DEFAULT_COLOR_SCHEME,
    {
        palette: {
            mode: 'dark',
            primary: { main: '#ffd84d' },
            secondary: { main: '#ffd84d' },
            background: { default: '#161b2b', paper: '#222a40' },
            text: { primary: '#eef1f8', secondary: '#c5ccdd' },
            action: { focus: '#3a4566', hover: '#2b344f' },
            AppBar: { defaultBg: '#161b2b' },
            SnackbarContent: {
                bg: '#303030',
                color: 'rgba(255, 255, 255, 0.87)'
            }
        }
    }
);

export default theme;
