import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/* Baize: one deep green ink, the colour of the baize door between the household and its staff.
   Green ground means Paul is speaking. White ground is the owner's own page.
   Rust is used for one thing only: something is late. Corners are square, rules carry the structure. */
export const colorModes = ['light', 'dark'];

export const baizeTheme = defineTheme({
  name: 'baize',
  extends: neutralTheme,
  typography: {
    scale: {base: 17, ratio: 1.2},
    body: {family: 'Cabin Variable', fallbacks: 'Gill Sans, Seravek, sans-serif'},
    heading: {family: 'Besley Variable', fallbacks: 'Rockwell, Georgia, serif'},
  },
  radius: {base: 0, multiplier: 0},
  motion: {tempo: 0.9, character: 'crisp'},
  tokens: {
    '--color-accent': ['#0d3b2a', '#e4eee8'],
    '--color-on-accent': ['#ffffff', '#0a261b'],
    '--color-accent-muted': ['#e6eeea', '#1a4333'],
    '--color-text-accent': ['#0d3b2a', '#e4eee8'],
    '--color-icon-accent': ['#0d3b2a', '#e4eee8'],
    '--color-text-primary': ['#0d3b2a', '#e4eee8'],
    '--color-text-secondary': ['#476657', '#a6c1b3'],
    '--color-text-disabled': ['#7d9589', '#6f8c7d'],
    '--color-icon-primary': ['#0d3b2a', '#e4eee8'],
    '--color-icon-secondary': ['#476657', '#a6c1b3'],
    '--color-background-body': ['#ffffff', '#0a2219'],
    '--color-background-surface': ['#ffffff', '#0a2219'],
    '--color-background-card': ['#ffffff', '#0a2219'],
    '--color-background-popover': ['#ffffff', '#123c2c'],
    '--color-background-muted': ['#eef3f0', '#113527'],
    '--color-background-inverted': ['#0d3b2a', '#e4eee8'],
    '--color-neutral': ['#e6eeea', '#1a4333'],
    '--color-border': ['#c3d3ca', '#2a5443'],
    '--color-border-emphasized': ['#0d3b2a', '#7da390'],
    '--color-border-control': ['#0d3b2a', '#a6c1b3'],
    '--color-error': ['#a3301c', '#ff9f87'],
    '--color-text-error': ['#a3301c', '#ff9f87'],
    '--color-icon-error': ['#a3301c', '#ff9f87'],
    '--color-border-error': ['#a3301c', '#ff9f87'],
    '--color-track': ['#c3d3ca', '#2a5443'],
    '--radius-none': '0px', '--radius-inner': '0px', '--radius-element': '0px', '--radius-container': '0px', '--radius-page': '0px',
    '--shadow-low': 'none', '--shadow-med': '0 10px 30px rgb(10 38 27 / 0.18)', '--shadow-high': '0 14px 44px rgb(10 38 27 / 0.24)',
    '--text-body-size': '17px', '--text-body-leading': '1.42', '--text-body-weight': '500',
    '--text-label-size': '16px', '--text-label-weight': '500', '--text-label-leading': '1.35',
    '--text-supporting-size': '15px', '--text-supporting-leading': '1.38', '--text-supporting-weight': '500',
    '--text-large-size': '19px', '--text-large-leading': '1.42', '--text-large-weight': '500',
    '--text-heading-1-size': '34px', '--text-heading-1-leading': '1.1', '--text-heading-1-weight': '500',
    '--text-heading-2-size': '21px', '--text-heading-2-leading': '1.25', '--text-heading-2-weight': '600',
    '--text-heading-3-size': '18px', '--text-heading-3-leading': '1.3', '--text-heading-3-weight': '600',
    '--text-display-1-size': '42px', '--text-display-1-leading': '1.06', '--text-display-1-weight': '500',
  },
  localTokens: {
    '--paul-band': ['#0d3b2a', '#13432f'],
    '--paul-on-band': ['#f4f8f5', '#e9f2ed'],
    '--paul-band-rule': ['#44705d', '#3a6b57'],
    '--paul-rule': '3px',
    '--paul-page': '1240px',
    '--paul-time': '92px',
    '--paul-tally': '8px',
  },
  components: {
    button: {base: {borderWidth: '1.5px', borderStyle: 'solid', borderColor: 'currentColor', fontWeight: '500'}, 'variant:secondary': {backgroundColor: 'transparent'}, 'variant:primary': {borderColor: 'var(--color-accent)'}, 'variant:ghost': {borderColor: 'transparent'}, 'variant:destructive': {backgroundColor: 'transparent', color: 'var(--color-error)', borderColor: 'var(--color-error)'}},
    'checkbox-indicator': {base: {borderWidth: '2px', borderRadius: '0px'}},
  },
  adaptations: {
    rules: [
      {when: {pointer: 'coarse'}, value: {tokens: {'--size-element-sm': '40px', '--size-element-md': '44px', '--size-element-lg': '48px'}}},
      {when: {width: {below: 'md'}}, value: {localTokens: {'--paul-time': '78px'}, tokens: {'--text-heading-1-size': '30px', '--text-display-1-size': '34px', '--text-large-size': '18px'}}},
    ],
  },
});
