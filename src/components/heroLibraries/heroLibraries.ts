import escapeHtml from 'escape-html';

import dialogHelper from 'components/dialogHelper/dialogHelper';
import globalize from 'lib/globalize';

import './heroLibraries.scss';

export interface HeroLibrary {
    Id: string
    Name: string
}

const t = (key: string) => escapeHtml(globalize.translate(key));

/**
 * Asks which libraries the carousel on the home page may show titles from.
 * Resolves with the ids that were chosen, or undefined when the dialog was closed without saving.
 */
export function chooseHeroLibraries(libraries: HeroLibrary[], selected: string[]): Promise<string[] | undefined> {
    const dlg = dialogHelper.createDialog({
        removeOnClose: true,
        scrollY: false,
        entryAnimationDuration: 140
    });
    dlg.classList.add('heroLibrariesDialog');

    dlg.innerHTML = `
        <h2 class="heroLibrariesTitle">${t('HeroLibrariesTitle')}</h2>
        <p class="fieldDescription">${t('HeroLibrariesHelp')}</p>
        <div class="heroLibrariesList">${libraries.map(library => `
            <div class="checkboxContainer">
                <label>
                    <input is="emby-checkbox" type="checkbox" data-id="${escapeHtml(library.Id)}"${selected.includes(library.Id) ? ' checked' : ''} />
                    <span>${escapeHtml(library.Name)}</span>
                </label>
            </div>`).join('')}
        </div>
        <button is="emby-button" type="button" class="raised button-submit btnSave"><span>${t('Save')}</span></button>
        <button is="emby-button" type="button" class="raised btnCancel"><span>${t('ButtonCancel')}</span></button>`;

    let chosen: string[] | undefined;
    const boxes = () => Array.from(dlg.querySelectorAll<HTMLInputElement>('input[data-id]'));
    const save = dlg.querySelector<HTMLButtonElement>('.btnSave');

    const refresh = () => {
        // A carousel from no library at all would have nothing to show
        if (save) save.disabled = !boxes().some(box => box.checked);
    };
    dlg.addEventListener('change', refresh);
    refresh();

    dlg.addEventListener('click', event => {
        const target = event.target as HTMLElement;
        if (target.closest('.btnSave') && !save?.disabled) {
            chosen = boxes().filter(box => box.checked).map(box => box.dataset.id ?? '');
            dialogHelper.close(dlg);
        } else if (target.closest('.btnCancel')) {
            dialogHelper.close(dlg);
        }
    });

    return dialogHelper.open(dlg).then(() => chosen, () => chosen);
}
