import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import strings from '../../strings/en-us.json';

import { isTextMatch, searchPage } from './settingsSearch';

vi.mock('lib/globalize', async () => {
    const { default: texts } = await import('../../strings/en-us.json');
    return { default: { translate: (key: string) => (texts as Record<string, string>)[key] ?? key } };
});

const DASHBOARD = 'src/apps/dashboard';
const USER = 'src/apps/legacy/routes/user';
const DRAWER = `${DASHBOARD}/components/drawer/sections`;

/** The files that make up each page. */
/* eslint-disable @typescript-eslint/naming-convention -- these are paths */
const PAGES: Record<string, string[]> = {
    dashboard: [ `${DASHBOARD}/routes/index.tsx`, `${DASHBOARD}/components/widgets` ],
    'dashboard/settings': [ `${DASHBOARD}/routes/settings` ],
    'dashboard/features': [ `${DASHBOARD}/routes/features` ],
    'dashboard/branding': [ `${DASHBOARD}/routes/branding` ],
    'dashboard/libraries': [ `${DASHBOARD}/routes/libraries/index.tsx`, `${DASHBOARD}/features/libraries`, 'src/components/mediaLibraryCreator', 'src/components/mediaLibraryEditor', 'src/components/libraryoptionseditor' ],
    'dashboard/libraries/display': [ `${DASHBOARD}/routes/libraries/display.tsx` ],
    'dashboard/libraries/metadata': [ `${DASHBOARD}/routes/libraries/metadata.tsx` ],
    'dashboard/libraries/nfo': [ `${DASHBOARD}/routes/libraries/nfo.tsx` ],
    'dashboard/playback/transcoding': [ `${DASHBOARD}/routes/playback/transcoding.tsx` ],
    'dashboard/playback/resume': [ `${DASHBOARD}/routes/playback/resume.tsx` ],
    'dashboard/playback/streaming': [ `${DASHBOARD}/routes/playback/streaming.tsx` ],
    'dashboard/playback/trickplay': [ `${DASHBOARD}/routes/playback/trickplay.tsx` ],
    'dashboard/playback/introskipper': [ `${DASHBOARD}/routes/playback/introskipper.tsx`, `${DASHBOARD}/features/introskipper` ],
    'dashboard/livetv': [ `${DASHBOARD}/routes/livetv/index.tsx`, `${DASHBOARD}/features/livetv`, `${DASHBOARD}/controllers` ],
    'dashboard/livetv/recordings': [ `${DASHBOARD}/routes/livetv/recordings.tsx` ],
    'dashboard/users': [ `${DASHBOARD}/routes/users`, `${DASHBOARD}/features/users` ],
    'dashboard/devices': [ `${DASHBOARD}/routes/devices`, `${DASHBOARD}/features/devices` ],
    'dashboard/activity': [ `${DASHBOARD}/routes/activity` ],
    'dashboard/plugins': [ `${DASHBOARD}/routes/plugins`, `${DASHBOARD}/features/plugins` ],
    'dashboard/networking': [ `${DASHBOARD}/routes/networking` ],
    'dashboard/keys': [ `${DASHBOARD}/routes/keys` ],
    'dashboard/backups': [ `${DASHBOARD}/routes/backups`, `${DASHBOARD}/features/backups` ],
    'dashboard/logs': [ `${DASHBOARD}/routes/logs` ],
    'dashboard/tasks': [ `${DASHBOARD}/routes/tasks`, `${DASHBOARD}/features/tasks` ],

    userprofile: [ `${USER}/userprofile.tsx`, 'src/components/dashboard/users/UserPasswordForm.tsx' ],
    mypreferencesdisplay: [ 'src/components/displaySettings' ],
    mypreferenceshome: [ 'src/components/homeScreenSettings' ],
    mypreferencesplayback: [ 'src/components/playbackSettings' ],
    mypreferencessubtitles: [ 'src/components/subtitlesettings' ],
    mypreferencescontrols: [ 'src/apps/legacy/controllers/user/controls' ],
    badges: [ `${USER}/badges` ],
    extras: [ `${USER}/extras` ],
    shortcuts: [ `${USER}/shortcuts` ],
    catchup: [ `${USER}/catchup` ],
    bookmarks: [ `${USER}/bookmarks` ],
    activity: [ `${USER}/activity` ],
    hiddencontent: [ `${USER}/hiddencontent` ],
    privatelibraries: [ `${USER}/privatelibraries` ],
    arr: [ `${USER}/arr` ]
};
/* eslint-enable @typescript-eslint/naming-convention */

const byName = (a: string, b: string) => (a < b ? -1 : 1);
const KEYS = Object.keys(strings);
/** Buttons, messages and words that are on every page and lead nowhere. */
const IGNORED = /^(Button|Message|Error|HeaderConfirm)/;
const IGNORED_WORDS = new Set([
    'Save', 'Settings', 'SettingsSaved', 'Cancel', 'Close', 'Back', 'Delete', 'Edit', 'Add', 'Yes', 'No', 'None', 'Ok', 'Help',
    'LearnMore', 'Unknown', 'Default', 'Auto', 'Never', 'Search', 'Play', 'Retry', 'Remove', 'Reset', 'Name', 'Date', 'Time',
    'Type', 'Value', 'All', 'Any', 'Other', 'Off', 'Up', 'Down', 'Copied', 'Success', 'HeaderError', 'Create', 'Items'
]);

function listFiles(path: string): string[] {
    if (statSync(path).isFile()) return [ path ];
    return readdirSync(path).sort(byName).flatMap(name => listFiles(join(path, name)))
        .filter(file => /\.(tsx?|js|html)$/.test(file) && !file.includes('.test.'));
}

function findKeys(source: string) {
    const code = source.replace(/^import .*$/gm, '');
    const found = new Set<string>();
    // 'LabelSomething' in code, ${LabelSomething} in a template
    for (const [ , quoted, inTemplate ] of code.matchAll(/['"](\w+)['"]|\$\{(\w+)\}/g)) {
        const key = quoted ?? inTemplate;
        if (key in strings) found.add(key);
    }
    // `Feature${name}Help` stands for every text of that form
    for (const [ , start, end ] of code.matchAll(/`([A-Z]\w{3,})\$\{[^}]+\}(\w*)`/g)) {
        for (const key of KEYS) {
            if (key.startsWith(start) && key.endsWith(end)) found.add(key);
        }
    }
    return [ ...found ].filter(key => !IGNORED.test(key) && !IGNORED_WORDS.has(key));
}

const drawer = listFiles(DRAWER).map(file => readFileSync(file, 'utf8')).join('\n');
const menuKeys = Object.fromEntries(
    [ ...drawer.matchAll(/to='\/([^']+)'[\s\S]*?primary=\{globalize\.translate\('(\w+)'\)\} secondary=\{globalize\.translate\('(\w+)'\)\}/g) ]
        .map(([ , path, name, help ]) => [ path, [ name, help ] ])
);

describe('settings search', () => {
    // Fails when a setting was added, renamed or removed: run `npm test -- -u settingsSearch` to update the index
    it('knows every setting', async () => {
        const index = Object.fromEntries(Object.entries(PAGES).map(([ path, files ]) => [ path, {
            menu: menuKeys[path] ?? [],
            settings: [ ...new Set(files.flatMap(listFiles).flatMap(file => findKeys(readFileSync(file, 'utf8')))) ]
                .filter(key => !menuKeys[path]?.includes(key))
                .sort(byName)
        } ]));

        await expect(JSON.stringify(index, null, 4) + '\n').toMatchFileSnapshot('./searchIndex.json');
    });

    it('covers every page of the dashboard menu', () => {
        expect(Object.keys(menuKeys).filter(path => !(path in PAGES))).toEqual([]);
        expect(Object.keys(menuKeys).length).toBeGreaterThan(20);
    });

    it('finds a page by a setting on it', () => {
        const found = searchPage('/dashboard/playback/transcoding', 'hardware accel');
        expect(found.isMatch).toBe(true);
        expect(found.settings[0].toLowerCase()).toContain('hardware accel');
        expect(searchPage('/dashboard/keys', 'hardware accel').isMatch).toBe(false);
    });

    it('takes the link of a settings row', () => {
        expect(searchPage('#/mypreferencesplayback?userId=1', 'audio language').isMatch).toBe(true);
    });

    it('finds a page by its own name without naming a setting', () => {
        expect(searchPage('/dashboard/keys', 'api keys').isMatch).toBe(true);
    });

    it('wants every word, in any order, and does not mind accents or capitals', () => {
        expect(isTextMatch('Preferred audio language', 'LANGUAGE audio')).toBe(true);
        expect(isTextMatch('Preferred audio language', 'audio codec')).toBe(false);
        expect(isTextMatch('Vídeo', 'video')).toBe(true);
    });

    it('matches the start of words only, except where words are not apart', () => {
        expect(isTextMatch('Skipping', 'pin')).toBe(false);
        expect(isTextMatch('Skipping a PIN', 'pin')).toBe(true);
        expect(isTextMatch('字幕の言語', '言語')).toBe(true);
    });

    it('finds a page by words of different settings', () => {
        expect(searchPage('mypreferencessubtitles', 'font size').isMatch).toBe(true);
        expect(searchPage('dashboard/keys', 'font size').isMatch).toBe(false);
    });

    it('finds nothing for an empty search or a single letter', () => {
        expect(searchPage('/dashboard/keys', '').isMatch).toBe(false);
        expect(searchPage('/dashboard/keys', 'a').isMatch).toBe(false);
    });
});
