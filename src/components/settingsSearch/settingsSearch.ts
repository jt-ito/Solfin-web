import { createContext } from 'react';

import globalize from 'lib/globalize';

import searchIndex from './searchIndex.json';

interface PageTexts {
    /** The name and description of the page in the menu. */
    menu: string[]
    /** What can be set on the page. */
    settings: string[]
}

export interface PageMatch {
    isMatch: boolean
    /** The settings on the page that were found, for showing under its name. */
    settings: string[]
}

const MIN_QUERY_LENGTH = 2;
const MAX_SETTINGS = 3;
/** Longer texts are descriptions. */
const MAX_LABEL_LENGTH = 60;
const NO_MATCH: PageMatch = { isMatch: false, settings: [] };

/** What is typed in the search field over the menu; empty where there is none. */
export const SettingsSearchContext = createContext('');

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const isSearching = (query: string) => query.trim().length >= MIN_QUERY_LENGTH;

const getWords = (query: string) => (isSearching(query) ? normalize(query).trim().split(/\s+/) : []);

/** Whether a word in the text starts with this one: "pin" is not meant to find "skipping". */
function hasWord(normalized: string, word: string) {
    for (let i = normalized.indexOf(word); i >= 0; i = normalized.indexOf(word, i + 1)) {
        const before = normalized.charAt(i - 1);
        // Only letters of scripts that put spaces between words have an upper case
        if (before === before.toUpperCase()) return true;
    }
    return false;
}

/** Whether every word that was typed is in the text. */
export function isTextMatch(text: string, query: string) {
    const normalized = normalize(text);
    const words = getWords(query);
    return words.length > 0 && words.every(word => hasWord(normalized, word));
}

/** Some texts have markup or room for a value in them. */
const toPlainText = (key: string) => globalize.translate(key)
    .replace(/<[^<>]{0,200}>|\{\d\}/g, ' ')
    .split(/\s/)
    .filter(Boolean)
    .join(' ');

/** Looks for the query in the page at a path ("/dashboard/users", "#/mypreferencesdisplay?userId=1"). */
export function searchPage(path: string, query: string): PageMatch {
    const page = (searchIndex as Record<string, PageTexts>)[path.replace(/^#?\/?/, '').split('?')[0]];
    if (!page || !isSearching(query)) return NO_MATCH;

    // The names of settings are shorter than the descriptions of others that mention them
    const texts = [ ...new Set(page.settings.map(toPlainText)) ].sort((a, b) => a.length - b.length);
    const labels = texts.filter(text => text.length <= MAX_LABEL_LENGTH);
    let settings = labels.filter(text => isTextMatch(text, query));
    if (!settings.length) settings = texts.filter(text => isTextMatch(text, query));
    if (!settings.length) {
        // "skip intro" is a choice "Skip" for the setting "Intro"
        const found = getWords(query).map(word => labels.filter(text => hasWord(normalize(text), word)));
        if (found.every(matches => matches.length)) settings = [ ...new Set(found.map(matches => matches[0])) ];
    }

    return {
        isMatch: settings.length > 0 || page.menu.some(key => isTextMatch(toPlainText(key), query)),
        settings: settings.slice(0, MAX_SETTINGS)
    };
}
